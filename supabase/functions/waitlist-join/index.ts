/**
 * GOOD LUCK UNIVERSE — Edge Function: waitlist-join (IMP-01 / IMP-03 / HIGH-05)
 *
 * Security controls:
 *  - Strict CORS allowlist (never `*`)
 *  - IP rate limit (10 requests / 10 minutes via Upstash Redis or memory fallback)
 *  - Mandatory Cloudflare Turnstile verification (`TURNSTILE_SECRET_KEY`)
 *  - Normalized lowercase/trimmed email validation matching Postgres constraints
 *  - `INSERT ... ON CONFLICT (email) DO NOTHING` (upsert with `ignoreDuplicates: true`)
 *  - Uniform `200 { ok: true }` response on new and duplicate emails (zero email enumeration oracle)
 */
import {
  checkRateLimit,
  createServiceRoleClient,
  getClientIp,
  handleCorsPreflight,
  isOriginAllowed,
  jsonResponse,
  readBoundedJson,
  verifyTurnstileToken,
} from '../_shared/security.ts';

const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PLATFORM_RE = /^[a-z0-9_-]{1,32}$/i;

interface WaitlistBody {
  email?: unknown;
  platform?: unknown;
  turnstileToken?: unknown;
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

  const clientIp = getClientIp(req);
  const rate = await checkRateLimit({
    key: `waitlist:ip:${clientIp}`,
    limit: 10,
    windowSeconds: 600,
  });
  if (!rate.allowed) {
    return jsonResponse(req, { ok: false, error: 'RATE_LIMITED' }, 429, {
      'Retry-After': '300',
    });
  }

  const body = await readBoundedJson<WaitlistBody>(req, 8_192);
  if (!body || typeof body.email !== 'string') {
    return jsonResponse(req, { ok: false, error: 'INVALID_REQUEST' }, 400);
  }

  const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined;
  const turnstile = await verifyTurnstileToken(turnstileToken, clientIp, { required: true });
  if (!turnstile.ok) {
    return jsonResponse(req, { ok: false, error: 'CHALLENGE_FAILED' }, 403);
  }

  const normalizedEmail = body.email.trim().toLowerCase();
  if (
    normalizedEmail.length < 3 ||
    normalizedEmail.length > 254 ||
    !BASIC_EMAIL_RE.test(normalizedEmail)
  ) {
    return jsonResponse(req, { ok: false, error: 'INVALID_EMAIL' }, 400);
  }

  const rawPlatform = typeof body.platform === 'string' ? body.platform.trim() : 'mobile_app';
  const platform = PLATFORM_RE.test(rawPlatform) ? rawPlatform : 'mobile_app';

  try {
    const serviceClient = createServiceRoleClient();
    const { error } = await serviceClient
      .from('waitlist_leads')
      .upsert(
        { email: normalizedEmail, platform },
        { onConflict: 'email', ignoreDuplicates: true }
      );

    if (error) {
      return jsonResponse(req, { ok: false, error: 'WAITLIST_UNAVAILABLE' }, 500);
    }

    // Uniform 200 response regardless of whether the email already existed (zero enumeration)
    return jsonResponse(req, { ok: true }, 200);
  } catch {
    return jsonResponse(req, { ok: false, error: 'WAITLIST_UNAVAILABLE' }, 500);
  }
});
