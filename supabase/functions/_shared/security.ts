/**
 * GOOD LUCK UNIVERSE — Shared Edge Function Defensive Security Helpers (Deno)
 *
 * Implements IMP-01 / IMP-03 server-side controls:
 *  - Strict CORS allowlist from `ALLOWED_ORIGINS` (wildcard `*` is explicitly forbidden)
 *  - Cloudflare Turnstile `siteverify` verification (`TURNSTILE_SECRET_KEY`)
 *  - Distributed sliding-window rate limiting via Upstash Redis REST (`UPSTASH_REDIS_REST_URL` + `TOKEN`)
 *    with bounded in-memory fallback when Redis is not yet provisioned
 *  - SHA-256 HMAC abuse-hash computation (`COUPON_ABUSE_PEPPER` / `REDEMPTION_ABUSE_HMAC_SECRET`)
 *  - Constant-time secret / signature comparison
 *  - Supabase User JWT verification (`getAuthenticatedUser`) and `service_role` client factory
 */
import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const textEncoder = new TextEncoder();

export const SECURITY_RESPONSE_HEADERS: Readonly<Record<string, string>> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cache-Control': 'no-store',
};

/**
 * Parses comma-separated `ALLOWED_ORIGINS`. Explicitly rejects `*` so wildcard CORS
 * can never be activated accidentally.
 */
export function parseAllowedOrigins(): Set<string> {
  const raw = Deno.env.get('ALLOWED_ORIGINS') ?? '';
  const origins = new Set<string>();
  for (const part of raw.split(',')) {
    const trimmed = part.trim().replace(/\/+$/, '');
    if (!trimmed || trimmed === '*') continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origins
    }
  }
  return origins;
}

export function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true; // Non-browser / server-to-server requests have no Origin header
  const normalized = origin.trim().replace(/\/+$/, '');
  const allowed = parseAllowedOrigins();
  return allowed.has(normalized);
}

export function buildCorsHeaders(req: Request): Record<string, string> {
  const headers: Record<string, string> = {
    ...SECURITY_RESPONSE_HEADERS,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Max-Age': '600',
  };

  const origin = req.headers.get('origin');
  if (origin) {
    const normalized = origin.trim().replace(/\/+$/, '');
    const allowed = parseAllowedOrigins();
    if (allowed.has(normalized)) {
      headers['Access-Control-Allow-Origin'] = normalized;
    }
  }

  return headers;
}

export function handleCorsPreflight(req: Request): Response | null {
  if (req.method !== 'OPTIONS') return null;
  if (!isOriginAllowed(req)) {
    return new Response(null, { status: 403, headers: SECURITY_RESPONSE_HEADERS });
  }
  return new Response(null, { status: 204, headers: buildCorsHeaders(req) });
}

export function jsonResponse(
  req: Request,
  body: Record<string, unknown>,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      ...(extraHeaders ?? {}),
    },
  });
}

export function getClientIp(req: Request): string {
  const cfIp = req.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp.slice(0, 64);
  const xff = req.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

export async function readBoundedText(req: Request, maxBytes = 65_536): Promise<string | null> {
  const contentLength = Number(req.headers.get('content-length') ?? '0');
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    return null;
  }
  const buf = await req.arrayBuffer();
  if (buf.byteLength > maxBytes) {
    return null;
  }
  return new TextDecoder().decode(buf);
}

export async function readBoundedJson<T = Record<string, unknown>>(
  req: Request,
  maxBytes = 65_536
): Promise<T | null> {
  const text = await readBoundedText(req, maxBytes);
  if (text === null) return null;
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', textEncoder.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export async function hmacSha256Bytes(secret: string, message: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    'raw',
    textEncoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, textEncoder.encode(message));
  return new Uint8Array(sig);
}

export async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  return bytesToHex(await hmacSha256Bytes(secret, message));
}

export async function hmacSha256Base64(secret: string, message: string): Promise<string> {
  return bytesToBase64(await hmacSha256Bytes(secret, message));
}

/**
 * Constant-time UTF-8 string comparison (prevents timing side-channels on secrets/MACs).
 */
export function constantTimeEqual(a: string, b: string): boolean {
  const aBytes = textEncoder.encode(a);
  const bBytes = textEncoder.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i++) {
    const av = i < aBytes.length ? aBytes[i] : 0;
    const bv = i < bBytes.length ? bBytes[i] : 0;
    diff |= av ^ bv;
  }
  return diff === 0;
}

/**
 * Computes a 64-char hex HMAC-SHA256 abuse hash for `redemption_abuse_hashes` (HIGH-04).
 * Uses `COUPON_ABUSE_PEPPER` (falling back to `REDEMPTION_ABUSE_HMAC_SECRET` for compatibility).
 * Returns `null` if no pepper is configured or subject is empty.
 */
export async function computeAbuseHash(subject: string): Promise<string | null> {
  const pepper =
    Deno.env.get('COUPON_ABUSE_PEPPER')?.trim() ||
    Deno.env.get('REDEMPTION_ABUSE_HMAC_SECRET')?.trim();
  const cleanSubject = subject.trim().toLowerCase();
  if (!pepper || !cleanSubject) return null;
  return await hmacSha256Hex(pepper, cleanSubject);
}

export interface TurnstileVerifyResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

/**
 * Verifies a Cloudflare Turnstile token via `siteverify`.
 * - If `TURNSTILE_SECRET_KEY` is configured:
 *   - When `required` is true OR a token is supplied, verifies strictly and fails closed.
 *   - When `required` is false and no token is supplied, returns `{ ok: true, skipped: true }`.
 * - If `TURNSTILE_SECRET_KEY` is NOT configured:
 *   - When `required` is true, fails closed (`missing_server_secret`) unless `TURNSTILE_ALLOW_UNCONFIGURED=true`.
 *   - When `required` is false, returns `{ ok: true, skipped: true }`.
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  remoteIp: string,
  options: { required: boolean }
): Promise<TurnstileVerifyResult> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY')?.trim();
  const cleanToken = typeof token === 'string' ? token.trim() : '';

  if (!secret) {
    if (options.required && Deno.env.get('TURNSTILE_ALLOW_UNCONFIGURED') !== 'true') {
      return { ok: false, error: 'turnstile_not_configured' };
    }
    return { ok: true, skipped: true };
  }

  if (!cleanToken) {
    if (!options.required) {
      return { ok: true, skipped: true };
    }
    return { ok: false, error: 'missing_turnstile_token' };
  }

  if (cleanToken.length > 2048) {
    return { ok: false, error: 'invalid_turnstile_token' };
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', cleanToken);
    if (remoteIp && remoteIp !== 'unknown') {
      form.set('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(5_000),
    });

    if (!res.ok) {
      return { ok: false, error: 'turnstile_upstream_error' };
    }

    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (data.success === true) {
      return { ok: true };
    }
    return {
      ok: false,
      error: Array.isArray(data['error-codes']) && data['error-codes'][0]
        ? data['error-codes'][0]
        : 'turnstile_rejected',
    };
  } catch {
    return { ok: false, error: 'turnstile_network_error' };
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  backend: 'upstash' | 'memory';
}

const memoryWindows = new Map<string, number[]>();
const MAX_MEMORY_KEYS = 2000;

/**
 * Sliding-window rate limiter.
 * Uses Upstash Redis REST pipeline (`ZREMRANGEBYSCORE` + `ZADD` + `ZCARD` + `PEXPIRE`)
 * when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` exist; otherwise falls back
 * to a bounded in-memory sliding window per isolate.
 */
export async function checkRateLimit(params: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = Math.max(1000, params.windowSeconds * 1000);
  const windowStart = now - windowMs;
  const resetAt = Math.ceil((now + windowMs) / 1000);

  const upstashUrl = Deno.env.get('UPSTASH_REDIS_REST_URL')?.trim().replace(/\/+$/, '');
  const upstashToken = Deno.env.get('UPSTASH_REDIS_REST_TOKEN')?.trim();

  if (upstashUrl && upstashToken) {
    try {
      const redisKey = `glu:rl:${params.key}`;
      const member = `${now}-${crypto.randomUUID()}`;
      const res = await fetch(`${upstashUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          ['ZREMRANGEBYSCORE', redisKey, 0, windowStart],
          ['ZADD', redisKey, now, member],
          ['ZCARD', redisKey],
          ['PEXPIRE', redisKey, windowMs],
        ]),
        signal: AbortSignal.timeout(4_000),
      });

      if (res.ok) {
        const results = (await res.json()) as Array<{ result?: number }>;
        const count = Number(results?.[2]?.result ?? 0);
        return {
          allowed: count <= params.limit,
          remaining: Math.max(0, params.limit - count),
          resetAt,
          backend: 'upstash',
        };
      }
    } catch {
      // Fall through to in-memory limiter if Upstash is transiently unreachable
    }
  }

  // In-memory sliding window fallback
  if (memoryWindows.size > MAX_MEMORY_KEYS) {
    memoryWindows.clear();
  }
  const existing = (memoryWindows.get(params.key) ?? []).filter((ts) => ts > windowStart);
  existing.push(now);
  memoryWindows.set(params.key, existing);

  return {
    allowed: existing.length <= params.limit,
    remaining: Math.max(0, params.limit - existing.length),
    resetAt,
    backend: 'memory',
  };
}

export function createServiceRoleClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')?.trim();
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  if (!url || !serviceKey) {
    throw new Error('SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured');
  }
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Verifies the caller's Supabase JWT from `Authorization: Bearer <jwt>` and returns
 * the authenticated `User`, or `null` if missing/invalid/expired.
 */
export async function getAuthenticatedUser(req: Request): Promise<{ user: User; jwt: string } | null> {
  const authHeader = req.headers.get('authorization') ?? '';
  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader.trim());
  if (!match) return null;
  const jwt = match[1];

  const url = Deno.env.get('SUPABASE_URL')?.trim();
  const key =
    Deno.env.get('SUPABASE_ANON_KEY')?.trim() ||
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
  if (!url || !key) return null;

  try {
    const authClient = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    const { data, error } = await authClient.auth.getUser(jwt);
    if (error || !data?.user?.id) {
      return null;
    }
    return { user: data.user, jwt };
  } catch {
    return null;
  }
}
