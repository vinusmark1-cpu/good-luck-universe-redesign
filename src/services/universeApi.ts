/**
 * GOOD LUCK UNIVERSE — Stage 2 Backend API & Entitlement Adapter
 * Automatically routes to Supabase / Edge Functions when VITE_SUPABASE_URL is configured,
 * and falls back cleanly to zero-cost local simulation during static preview.
 *
 * v2.3 (F-06): the unimplemented server branch FAILS CLOSED, and raw coupon codes are never
 * written to telemetry (masked only).
 */
import { evaluateMessageSafety, sanitizeUserText } from '../lib/security';
import { getBackendReadiness, recordTelemetry } from '../lib/telemetry';

export interface CouponRedeemResult {
  ok: boolean;
  source: 'server' | 'local-preview';
  reason?: 'not_implemented' | 'invalid_code';
}

const COUPON_CODE_RE = /^[A-Z0-9][A-Z0-9-]{3,31}$/;

/** Telemetry-safe coupon representation: 2-char prefix + length only (never the full code). */
export function maskCouponCode(code: string): string {
  if (!code) return '(empty)';
  return `${code.slice(0, 2)}***(len=${code.length})`;
}

export async function redeemCouponAdapter(code: string): Promise<CouponRedeemResult> {
  const readiness = getBackendReadiness();
  const cleanCode = sanitizeUserText(code, 32).toUpperCase();
  const masked = maskCouponCode(cleanCode);

  if (readiness.supabaseConnected) {
    // Server path must go through an Edge Function calling the service_role-only
    // `redeem_coupon_safe(p_user_id, p_code, p_abuse_hash)` RPC. Until that exists, FAIL CLOSED.
    recordTelemetry('warn', 'universeApi', 'Server coupon redemption not implemented — failing closed', {
      code: masked,
    });
    return { ok: false, source: 'server', reason: 'not_implemented' };
  }

  if (!COUPON_CODE_RE.test(cleanCode)) {
    recordTelemetry('info', 'universeApi', 'Local preview coupon rejected (format)', { code: masked });
    return { ok: false, source: 'local-preview', reason: 'invalid_code' };
  }

  recordTelemetry('info', 'universeApi', 'Local preview coupon redemption', { code: masked });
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
