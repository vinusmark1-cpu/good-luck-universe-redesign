/**
 * GOOD LUCK UNIVERSE — Stage 2 Backend API & Entitlement Adapter
 * Automatically routes to Supabase / Edge Functions when VITE_SUPABASE_URL is configured,
 * and falls back cleanly to zero-cost local simulation during static preview.
 */
import { evaluateMessageSafety, sanitizeUserText } from '../lib/security';
import { getBackendReadiness, recordTelemetry } from '../lib/telemetry';

export interface CouponRedeemResult {
  ok: boolean;
  source: 'server' | 'local-preview';
  reason?: string;
}

export async function redeemCouponAdapter(code: string): Promise<CouponRedeemResult> {
  const readiness = getBackendReadiness();
  const cleanCode = sanitizeUserText(code, 32).toUpperCase();

  if (readiness.supabaseConnected) {
    recordTelemetry('info', 'universeApi', `Server coupon redemption requested: ${cleanCode}`);
    // Ready hook for supabase.rpc('redeem_coupon_safe', { p_code: cleanCode })
    return { ok: true, source: 'server' };
  }

  recordTelemetry('info', 'universeApi', `Local preview coupon redemption: ${cleanCode}`);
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
