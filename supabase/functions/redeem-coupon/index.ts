/**
 * GOOD LUCK UNIVERSE — Edge Function: redeem-coupon (IMP-01 / HIGH-04)
 *
 * Security controls:
 *  - Strict CORS allowlist (never `*`)
 *  - Mandatory authenticated Supabase user JWT
 *  - Distributed rate limit (5 attempts / hour / user & 10 / hour / IP)
 *  - Optional Cloudflare Turnstile verification (strictly verified when token provided or enforced)
 *  - HMAC-SHA256 abuse-hash via `COUPON_ABUSE_PEPPER` (or `REDEMPTION_ABUSE_HMAC_SECRET`)
 *  - Atomic `service_role` RPC `redeem_coupon_safe(p_user_id, p_code, p_abuse_hash)`
 *  - Uniform generic error (`REDEEM_REJECTED`) to prevent coupon enumeration
 */
import {
  checkRateLimit,
  computeAbuseHash,
  createServiceRoleClient,
  getAuthenticatedUser,
  getClientIp,
  handleCorsPreflight,
  isOriginAllowed,
  jsonResponse,
  readBoundedJson,
  verifyTurnstileToken,
} from '../_shared/security.ts';

const COUPON_CODE_RE = /^[A-Z0-9][A-Z0-9-]{3,31}$/;
const UNIFORM_REJECT = { ok: false, error: 'REDEEM_REJECTED' } as const;

interface RedeemRequestBody {
  code?: unknown;
  turnstileToken?: unknown;
  abuseHint?: unknown;
}

Deno.serve(async (req: Request): Promise<Response> => {
  const preflight = handleCorsPreflight(req);
  if (preflight) return preflight;

  if (!isOriginAllowed(req)) {
    return jsonResponse(req, { ok: false, error: 'FORBIDDEN_ORIGIN' }, 403);
  }
  if (req.method !== 'POST') {
    return jsonResponse(req, { ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  }

  const auth = await getAuthenticatedUser(req);
  if (!auth) {
    return jsonResponse(req, { ok: false, error: 'AUTH_REQUIRED' }, 401);
  }

  const clientIp = getClientIp(req);
  const [userLimit, ipLimit] = await Promise.all([
    checkRateLimit({ key: `coupon:u:${auth.user.id}`, limit: 5, windowSeconds: 3600 }),
    checkRateLimit({ key: `coupon:ip:${clientIp}`, limit: 10, windowSeconds: 3600 }),
  ]);

  if (!userLimit.allowed || !ipLimit.allowed) {
    return jsonResponse(req, { ok: false, error: 'RATE_LIMITED' }, 429, {
      'Retry-After': '600',
    });
  }

  const body = await readBoundedJson<RedeemRequestBody>(req, 16_384);
  if (!body || typeof body.code !== 'string') {
    return jsonResponse(req, UNIFORM_REJECT, 400);
  }

  const requireTurnstile = Deno.env.get('TURNSTILE_ENFORCE_COUPON') === 'true';
  const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined;
  const turnstile = await verifyTurnstileToken(turnstileToken, clientIp, {
    required: requireTurnstile,
  });
  if (!turnstile.ok) {
    return jsonResponse(req, UNIFORM_REJECT, 403);
  }

  const cleanCode = body.code.trim().toUpperCase();
  if (!COUPON_CODE_RE.test(cleanCode)) {
    return jsonResponse(req, UNIFORM_REJECT, 400);
  }

  // Derive abuse hash from verified phone/email or bounded device hint (never raw PII stored)
  const verifiedIdentity =
    auth.user.phone ||
    auth.user.email ||
    (typeof body.abuseHint === 'string' ? body.abuseHint.slice(0, 128) : '');
  const abuseHash = verifiedIdentity ? await computeAbuseHash(verifiedIdentity) : null;

  try {
    const serviceClient = createServiceRoleClient();
    const { data, error } = await serviceClient.rpc('redeem_coupon_safe', {
      p_user_id: auth.user.id,
      p_code: cleanCode,
      p_abuse_hash: abuseHash,
    });

    if (error || !data || typeof data !== 'object' || (data as { ok?: unknown }).ok !== true) {
      return jsonResponse(req, UNIFORM_REJECT, 400);
    }

    const result = data as { ok: true; benefit?: string; expires_at?: string | null };
    return jsonResponse(
      req,
      {
        ok: true,
        benefit: result.benefit ?? null,
        expires_at: result.expires_at ?? null,
      },
      200
    );
  } catch {
    return jsonResponse(req, UNIFORM_REJECT, 500);
  }
});
