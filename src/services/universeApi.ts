/**
 * GOOD LUCK UNIVERSE — Stage 2/3 Backend API & Entitlement Adapter (v3.0)
 *
 * Routes cleanly to authenticated Supabase Edge Functions when `VITE_SUPABASE_URL`
 * and `VITE_SUPABASE_ANON_KEY` are configured, and falls back to zero-cost local
 * simulation during static preview.
 *
 * Security invariants:
 *  - Server branches ALWAYS FAIL CLOSED if unauthenticated or HTTP !== 200.
 *  - Raw coupon codes, raw emails, JWTs, and Turnstile tokens are NEVER written to telemetry.
 *  - All network calls enforce bounded timeouts (`AbortSignal.timeout`).
 */
import { evaluateMessageSafety, sanitizeDisplayText, sanitizeUserText } from '../lib/security';
import { getCurrentSessionToken, getSupabaseConfig, type AutonomyLevel, type OpsAuditStatus } from '../lib/supabaseClient';
import { recordTelemetry } from '../lib/telemetry';

const EDGE_TIMEOUT_MS = 10_000;
const COUPON_CODE_RE = /^[A-Z0-9][A-Z0-9-]{3,31}$/;
const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_FREE_VOICE_SECONDS = 30;

export interface CouponRedeemOptions {
  turnstileToken?: string;
  abuseHint?: string;
}

export interface CouponRedeemResult {
  ok: boolean;
  source: 'server' | 'local-preview';
  benefit?: string;
  expiresAt?: string | null;
  reason?: 'auth_required' | 'invalid_code' | 'rejected' | 'rate_limited' | 'network_error';
}

export type VoiceTokenRequest =
  | {
      action: 'reserve';
      requestedSeconds?: number;
      castId?: string;
      turnstileToken?: string;
    }
  | {
      action: 'finalize';
      leaseId: string;
      usedSeconds: number;
    };

export interface VoiceTokenResult {
  ok: boolean;
  source: 'server' | 'local-preview';
  leaseId?: string;
  grantedSeconds?: number;
  tokenTtlSeconds?: number;
  leaseExpiresAt?: string;
  usedSeconds?: number;
  refundedSeconds?: number;
  livekitUrl?: string;
  livekitToken?: string;
  reason?: 'auth_required' | 'invalid_request' | 'rejected' | 'rate_limited' | 'network_error';
}

export interface WaitlistSubmitOptions {
  platform?: string;
  turnstileToken?: string;
}

export interface WaitlistSubmitResult {
  ok: boolean;
  source: 'server' | 'local-preview';
  reason?: 'invalid_email' | 'turnstile_required' | 'rate_limited' | 'rejected' | 'network_error';
}

export interface OpsAuditSyncPayload {
  agentId: string;
  autonomyLevel: AutonomyLevel;
  action: string;
  status: OpsAuditStatus;
  costUsd?: number;
  metadata?: Record<string, string | number | boolean>;
}

export interface OpsAuditSyncResult {
  ok: boolean;
  source: 'server' | 'local-preview';
  chainSeq?: number;
  rowHash?: string;
  reason?: 'auth_required' | 'invalid_payload' | 'rejected' | 'network_error';
}

/** Telemetry-safe coupon representation: 2-char prefix + length only (never the full code). */
export function maskCouponCode(code: string): string {
  if (!code) return '(empty)';
  return `${code.slice(0, 2)}***(len=${code.length})`;
}

/** Telemetry-safe email representation: domain presence & length only (never the email address). */
function maskEmailForTelemetry(email: string): string {
  const at = email.indexOf('@');
  if (at <= 0) return '(invalid)';
  return `***(len=${email.length})`;
}

async function postEdgeFunction<T>(
  functionName: string,
  body: Record<string, unknown>,
  options: { requireAuth: boolean }
): Promise<{ status: number; data: T | null; authMissing?: boolean; networkError?: boolean }> {
  const config = getSupabaseConfig();
  if (!config) {
    return { status: 0, data: null, networkError: true };
  }

  const token = await getCurrentSessionToken();
  if (options.requireAuth && !token) {
    return { status: 401, data: null, authMissing: true };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: config.anonKey,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${config.url}/functions/v1/${functionName}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(EDGE_TIMEOUT_MS),
    });

    let parsed: T | null = null;
    try {
      parsed = (await res.json()) as T;
    } catch {
      parsed = null;
    }
    return { status: res.status, data: parsed };
  } catch {
    return { status: 0, data: null, networkError: true };
  }
}

/**
 * Redeems a promotional coupon.
 * - Production (`VITE_SUPABASE_URL` set): `POST /functions/v1/redeem-coupon` with user Bearer JWT
 *   and optional Turnstile token. FAILS CLOSED if unauthenticated or HTTP !== 200.
 * - Static preview (`VITE_SUPABASE_URL` unset): zero-cost format-checked local simulation.
 */
export async function redeemCouponAdapter(
  code: string,
  options?: CouponRedeemOptions
): Promise<CouponRedeemResult> {
  const config = getSupabaseConfig();
  const cleanCode = sanitizeUserText(code, 32).toUpperCase();
  const masked = maskCouponCode(cleanCode);

  if (!COUPON_CODE_RE.test(cleanCode)) {
    recordTelemetry('info', 'universeApi', 'Coupon rejected (format)', {
      code: masked,
      mode: config ? 'server' : 'local-preview',
    });
    return { ok: false, source: config ? 'server' : 'local-preview', reason: 'invalid_code' };
  }

  if (config) {
    const payload: Record<string, unknown> = { code: cleanCode };
    if (options?.turnstileToken) payload.turnstileToken = options.turnstileToken;
    if (options?.abuseHint) payload.abuseHint = sanitizeUserText(options.abuseHint, 128);

    const res = await postEdgeFunction<{
      ok?: boolean;
      benefit?: string;
      expires_at?: string | null;
    }>('redeem-coupon', payload, { requireAuth: true });

    if (res.authMissing || res.status === 401 || res.status === 403) {
      recordTelemetry('warn', 'universeApi', 'Server coupon redemption blocked (auth required)', {
        code: masked,
        status: res.status,
      });
      return { ok: false, source: 'server', reason: 'auth_required' };
    }
    if (res.networkError) {
      recordTelemetry('error', 'universeApi', 'Server coupon redemption failed (network)', {
        code: masked,
      });
      return { ok: false, source: 'server', reason: 'network_error' };
    }
    if (res.status === 429) {
      recordTelemetry('warn', 'universeApi', 'Server coupon redemption rate-limited', {
        code: masked,
      });
      return { ok: false, source: 'server', reason: 'rate_limited' };
    }
    if (res.status !== 200 || !res.data?.ok) {
      recordTelemetry('warn', 'universeApi', 'Server coupon redemption rejected', {
        code: masked,
        status: res.status,
      });
      return { ok: false, source: 'server', reason: 'rejected' };
    }

    recordTelemetry('info', 'universeApi', 'Server coupon redemption succeeded', {
      code: masked,
    });
    return {
      ok: true,
      source: 'server',
      benefit: typeof res.data.benefit === 'string' ? res.data.benefit : undefined,
      expiresAt: typeof res.data.expires_at === 'string' ? res.data.expires_at : null,
    };
  }

  recordTelemetry('info', 'universeApi', 'Local preview coupon redemption', { code: masked });
  return { ok: true, source: 'local-preview' };
}

/**
 * Reserves or finalizes a server-enforced voice call lease (<= 30s free tier TTL).
 * - Production: `POST /functions/v1/voice-token` with user Bearer JWT. Fails closed on error.
 * - Static preview: zero-cost bounded local lease simulation.
 */
export async function requestVoiceToken(request: VoiceTokenRequest): Promise<VoiceTokenResult> {
  const config = getSupabaseConfig();

  if (request.action === 'reserve') {
    const requestedSeconds =
      typeof request.requestedSeconds === 'number' && Number.isFinite(request.requestedSeconds)
        ? Math.max(1, Math.min(MAX_FREE_VOICE_SECONDS, Math.floor(request.requestedSeconds)))
        : MAX_FREE_VOICE_SECONDS;
    const castId = request.castId ? sanitizeUserText(request.castId, 32) : undefined;

    if (config) {
      const payload: Record<string, unknown> = {
        action: 'reserve',
        requested_seconds: requestedSeconds,
      };
      if (castId) payload.cast_id = castId;
      if (request.turnstileToken) payload.turnstileToken = request.turnstileToken;

      const res = await postEdgeFunction<{
        ok?: boolean;
        lease_id?: string;
        granted_seconds?: number;
        token_ttl_seconds?: number;
        lease_expires_at?: string;
        livekit_url?: string;
        livekit_token?: string;
      }>('voice-token', payload, { requireAuth: true });

      if (res.authMissing || res.status === 401 || res.status === 403) {
        recordTelemetry('warn', 'universeApi', 'Voice token reserve blocked (auth required)', {
          status: res.status,
        });
        return { ok: false, source: 'server', reason: 'auth_required' };
      }
      if (res.networkError) {
        recordTelemetry('error', 'universeApi', 'Voice token reserve failed (network)');
        return { ok: false, source: 'server', reason: 'network_error' };
      }
      if (res.status === 429) {
        recordTelemetry('warn', 'universeApi', 'Voice token reserve rate-limited');
        return { ok: false, source: 'server', reason: 'rate_limited' };
      }
      if (res.status !== 200 || !res.data?.ok || typeof res.data.lease_id !== 'string') {
        recordTelemetry('warn', 'universeApi', 'Voice token reserve rejected', {
          status: res.status,
        });
        return { ok: false, source: 'server', reason: 'rejected' };
      }

      recordTelemetry('info', 'universeApi', 'Voice lease reserved', {
        grantedSeconds: res.data.granted_seconds ?? requestedSeconds,
      });
      return {
        ok: true,
        source: 'server',
        leaseId: res.data.lease_id,
        grantedSeconds: res.data.granted_seconds,
        tokenTtlSeconds: res.data.token_ttl_seconds,
        leaseExpiresAt: res.data.lease_expires_at,
        livekitUrl: res.data.livekit_url,
        livekitToken: res.data.livekit_token,
      };
    }

    const previewLeaseId = `local-lease-${Date.now().toString(36)}`;
    const leaseExpiresAt = new Date(Date.now() + (requestedSeconds + 15) * 1000).toISOString();
    recordTelemetry('info', 'universeApi', 'Local preview voice lease reserved', {
      grantedSeconds: requestedSeconds,
    });
    return {
      ok: true,
      source: 'local-preview',
      leaseId: previewLeaseId,
      grantedSeconds: requestedSeconds,
      tokenTtlSeconds: requestedSeconds,
      leaseExpiresAt,
    };
  }

  // Finalize branch
  const usedSeconds =
    typeof request.usedSeconds === 'number' && Number.isFinite(request.usedSeconds) && request.usedSeconds >= 0
      ? Math.floor(request.usedSeconds)
      : -1;
  if (!request.leaseId || usedSeconds < 0) {
    return { ok: false, source: config ? 'server' : 'local-preview', reason: 'invalid_request' };
  }

  if (config) {
    if (!UUID_RE.test(request.leaseId)) {
      return { ok: false, source: 'server', reason: 'invalid_request' };
    }
    const res = await postEdgeFunction<{
      ok?: boolean;
      used_seconds?: number;
      refunded_seconds?: number;
    }>(
      'voice-token',
      {
        action: 'finalize',
        lease_id: request.leaseId,
        used_seconds: usedSeconds,
      },
      { requireAuth: true }
    );

    if (res.authMissing || res.status === 401 || res.status === 403) {
      return { ok: false, source: 'server', reason: 'auth_required' };
    }
    if (res.networkError) {
      return { ok: false, source: 'server', reason: 'network_error' };
    }
    if (res.status !== 200 || !res.data?.ok) {
      return { ok: false, source: 'server', reason: 'rejected' };
    }
    recordTelemetry('info', 'universeApi', 'Voice lease finalized', {
      usedSeconds: res.data.used_seconds ?? usedSeconds,
    });
    return {
      ok: true,
      source: 'server',
      usedSeconds: res.data.used_seconds,
      refundedSeconds: res.data.refunded_seconds,
    };
  }

  recordTelemetry('info', 'universeApi', 'Local preview voice lease finalized', { usedSeconds });
  return {
    ok: true,
    source: 'local-preview',
    usedSeconds,
    refundedSeconds: Math.max(0, MAX_FREE_VOICE_SECONDS - usedSeconds),
  };
}

/**
 * Submits a mobile app waitlist email via Turnstile-protected Edge Function.
 * Never leaks whether an email already existed (uniform `{ ok: true }`) and never logs raw email.
 */
export async function submitWaitlistEmail(
  email: string,
  options?: WaitlistSubmitOptions
): Promise<WaitlistSubmitResult> {
  const config = getSupabaseConfig();
  const normalized = sanitizeUserText(email, 254).toLowerCase();
  const platform = sanitizeUserText(options?.platform ?? 'mobile_app', 32) || 'mobile_app';

  if (normalized.length < 3 || normalized.length > 254 || !BASIC_EMAIL_RE.test(normalized)) {
    recordTelemetry('info', 'universeApi', 'Waitlist submission rejected (format)', {
      email: maskEmailForTelemetry(normalized),
    });
    return { ok: false, source: config ? 'server' : 'local-preview', reason: 'invalid_email' };
  }

  if (config) {
    const payload: Record<string, unknown> = {
      email: normalized,
      platform,
    };
    if (options?.turnstileToken) {
      payload.turnstileToken = options.turnstileToken;
    }

    const res = await postEdgeFunction<{ ok?: boolean }>('waitlist-join', payload, {
      requireAuth: false,
    });

    if (res.networkError) {
      recordTelemetry('error', 'universeApi', 'Waitlist join failed (network)', { platform });
      return { ok: false, source: 'server', reason: 'network_error' };
    }
    if (res.status === 429) {
      recordTelemetry('warn', 'universeApi', 'Waitlist join rate-limited', { platform });
      return { ok: false, source: 'server', reason: 'rate_limited' };
    }
    if (res.status === 403) {
      recordTelemetry('warn', 'universeApi', 'Waitlist join Turnstile challenge failed', { platform });
      return { ok: false, source: 'server', reason: 'turnstile_required' };
    }
    if (res.status !== 200 || !res.data?.ok) {
      recordTelemetry('warn', 'universeApi', 'Waitlist join rejected', {
        platform,
        status: res.status,
      });
      return { ok: false, source: 'server', reason: 'rejected' };
    }

    recordTelemetry('info', 'universeApi', 'Waitlist join recorded', { platform });
    return { ok: true, source: 'server' };
  }

  recordTelemetry('info', 'universeApi', 'Local preview waitlist join', { platform });
  return { ok: true, source: 'local-preview' };
}

/**
 * Appends an operator / autonomous-agent audit record to `ops_audit_logs` hash chain
 * via `/functions/v1/ops-sync` when Supabase is configured, or logs to local diagnostic ring buffer.
 */
export async function syncOpsAuditLog(entry: OpsAuditSyncPayload): Promise<OpsAuditSyncResult> {
  const config = getSupabaseConfig();
  const agentId = sanitizeDisplayText(entry.agentId, 64);
  const action = sanitizeDisplayText(entry.action, 256);
  const costUsd =
    typeof entry.costUsd === 'number' && Number.isFinite(entry.costUsd) && entry.costUsd >= 0
      ? Number(entry.costUsd.toFixed(4))
      : 0;

  if (!agentId || !action) {
    return { ok: false, source: config ? 'server' : 'local-preview', reason: 'invalid_payload' };
  }

  if (config) {
    const res = await postEdgeFunction<{
      ok?: boolean;
      chain_seq?: number;
      row_hash?: string;
    }>(
      'ops-sync',
      {
        agent_id: agentId,
        autonomy_level: entry.autonomyLevel,
        action,
        status: entry.status,
        cost_usd: costUsd,
        metadata: entry.metadata ?? {},
      },
      { requireAuth: true }
    );

    if (res.authMissing || res.status === 401 || res.status === 403) {
      recordTelemetry('warn', 'universeApi', 'Ops audit sync blocked (auth required)', {
        agentId,
        status: res.status,
      });
      return { ok: false, source: 'server', reason: 'auth_required' };
    }
    if (res.networkError) {
      recordTelemetry('error', 'universeApi', 'Ops audit sync failed (network)', { agentId });
      return { ok: false, source: 'server', reason: 'network_error' };
    }
    if (res.status !== 200 || !res.data?.ok) {
      recordTelemetry('warn', 'universeApi', 'Ops audit sync rejected', {
        agentId,
        status: res.status,
      });
      return { ok: false, source: 'server', reason: 'rejected' };
    }

    return {
      ok: true,
      source: 'server',
      chainSeq: res.data.chain_seq,
      rowHash: res.data.row_hash,
    };
  }

  recordTelemetry(entry.status === 'blocked' ? 'security' : 'info', agentId, action, {
    autonomyLevel: entry.autonomyLevel,
    status: entry.status,
    costUsd,
  });
  return { ok: true, source: 'local-preview' };
}

export function validateChatTurnPreSend(rawText: string) {
  const sanitized = sanitizeUserText(rawText);
  const safety = evaluateMessageSafety(sanitized);
  if (!safety.safe) {
    recordTelemetry('security', 'owasp-llm-guard', `Blocked message (${safety.reason})`);
  }
  return { sanitized, safety };
}
