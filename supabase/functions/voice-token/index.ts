/**
 * GOOD LUCK UNIVERSE — Edge Function: voice-token (IMP-01 / CRIT-03)
 *
 * Enforces atomic server-side voice call leases and hard TTL caps (`<= 30s` free tier):
 *  - `action: 'reserve'`: calls `reserve_voice_seconds_safe(p_user_id, p_requested_seconds)`
 *    and mints an HS256 LiveKit JWT whose `exp` TTL strictly matches `granted_seconds` (<= 30s)
 *    whenever `LIVEKIT_URL`, `LIVEKIT_API_KEY`, and `LIVEKIT_API_SECRET` are configured.
 *  - `action: 'finalize'`: calls `finalize_voice_call_safe(p_user_id, p_lease_id, p_used_seconds)`
 *    to reconcile actual usage and refund unused seconds within lease validity.
 */
import {
  bytesToBase64Url,
  checkRateLimit,
  createServiceRoleClient,
  getAuthenticatedUser,
  getClientIp,
  handleCorsPreflight,
  hmacSha256Bytes,
  isOriginAllowed,
  jsonResponse,
  readBoundedJson,
  verifyTurnstileToken,
} from '../_shared/security.ts';

const MAX_FREE_TTL_SECONDS = 30;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CAST_ID_RE = /^[a-z0-9_-]{1,32}$/;

interface VoiceTokenBody {
  action?: unknown;
  requested_seconds?: unknown;
  cast_id?: unknown;
  lease_id?: unknown;
  used_seconds?: unknown;
  turnstileToken?: unknown;
}

const textEncoder = new TextEncoder();

async function mintLiveKitJwt(params: {
  apiKey: string;
  apiSecret: string;
  identity: string;
  roomName: string;
  ttlSeconds: number;
}): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  const clampedTtl = Math.max(1, Math.min(MAX_FREE_TTL_SECONDS, Math.floor(params.ttlSeconds)));

  const header = bytesToBase64Url(textEncoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const payload = bytesToBase64Url(
    textEncoder.encode(
      JSON.stringify({
        iss: params.apiKey,
        sub: params.identity,
        nbf: nowSec,
        exp: nowSec + clampedTtl,
        jti: crypto.randomUUID(),
        video: {
          roomJoin: true,
          room: params.roomName,
          canPublish: true,
          canSubscribe: true,
          canPublishData: false,
        },
      })
    )
  );

  const signingInput = `${header}.${payload}`;
  const sig = await hmacSha256Bytes(params.apiSecret, signingInput);
  return `${signingInput}.${bytesToBase64Url(sig)}`;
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
  const rate = await checkRateLimit({
    key: `voice:u:${auth.user.id}`,
    limit: 20,
    windowSeconds: 600,
  });
  if (!rate.allowed) {
    return jsonResponse(req, { ok: false, error: 'RATE_LIMITED' }, 429, {
      'Retry-After': '60',
    });
  }

  const body = await readBoundedJson<VoiceTokenBody>(req, 16_384);
  if (!body || (body.action !== 'reserve' && body.action !== 'finalize')) {
    return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 400);
  }

  const serviceClient = createServiceRoleClient();

  if (body.action === 'reserve') {
    const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined;
    const turnstile = await verifyTurnstileToken(turnstileToken, clientIp, {
      required: Deno.env.get('TURNSTILE_ENFORCE_VOICE') === 'true',
    });
    if (!turnstile.ok) {
      return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 403);
    }

    // Hard server-enforced ceiling (<= 30s free tier, matching voice_call_leases CHECK constraint)
    const rawRequested =
      typeof body.requested_seconds === 'number' && Number.isFinite(body.requested_seconds)
        ? Math.floor(body.requested_seconds)
        : MAX_FREE_TTL_SECONDS;
    const clampedSeconds = Math.max(1, Math.min(MAX_FREE_TTL_SECONDS, rawRequested));

    const castId =
      typeof body.cast_id === 'string' && CAST_ID_RE.test(body.cast_id)
        ? body.cast_id
        : 'default';

    try {
      const { data, error } = await serviceClient.rpc('reserve_voice_seconds_safe', {
        p_user_id: auth.user.id,
        p_requested_seconds: clampedSeconds,
      });

      if (error || !data || typeof data !== 'object' || (data as { ok?: unknown }).ok !== true) {
        return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 400);
      }

      const lease = data as {
        ok: true;
        lease_id: string;
        granted_seconds: number;
        token_ttl_seconds: number;
        lease_expires_at: string;
      };

      // Server-side hard TTL guard (defense-in-depth <= 30s)
      const hardTtl = Math.max(1, Math.min(MAX_FREE_TTL_SECONDS, Math.floor(lease.token_ttl_seconds)));

      const livekitUrl = Deno.env.get('LIVEKIT_URL')?.trim();
      const livekitKey = Deno.env.get('LIVEKIT_API_KEY')?.trim();
      const livekitSecret = Deno.env.get('LIVEKIT_API_SECRET')?.trim();

      let livekitToken: string | undefined;
      if (livekitUrl && livekitKey && livekitSecret) {
        livekitToken = await mintLiveKitJwt({
          apiKey: livekitKey,
          apiSecret: livekitSecret,
          identity: auth.user.id,
          roomName: `glu-${castId}-${lease.lease_id.slice(0, 8)}`,
          ttlSeconds: hardTtl,
        });
      }

      return jsonResponse(
        req,
        {
          ok: true,
          lease_id: lease.lease_id,
          granted_seconds: Math.min(MAX_FREE_TTL_SECONDS, lease.granted_seconds),
          token_ttl_seconds: hardTtl,
          lease_expires_at: lease.lease_expires_at,
          livekit_configured: Boolean(livekitToken),
          ...(livekitToken ? { livekit_url: livekitUrl, livekit_token: livekitToken } : {}),
        },
        200
      );
    } catch {
      return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 500);
    }
  }

  // action === 'finalize'
  if (
    typeof body.lease_id !== 'string' ||
    !UUID_RE.test(body.lease_id) ||
    typeof body.used_seconds !== 'number' ||
    !Number.isFinite(body.used_seconds) ||
    body.used_seconds < 0
  ) {
    return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 400);
  }

  const usedSeconds = Math.floor(body.used_seconds);

  try {
    const { data, error } = await serviceClient.rpc('finalize_voice_call_safe', {
      p_user_id: auth.user.id,
      p_lease_id: body.lease_id,
      p_used_seconds: usedSeconds,
    });

    if (error || !data || typeof data !== 'object' || (data as { ok?: unknown }).ok !== true) {
      return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 400);
    }

    const finalized = data as { ok: true; used_seconds: number; refunded_seconds: number };
    return jsonResponse(
      req,
      {
        ok: true,
        used_seconds: finalized.used_seconds,
        refunded_seconds: finalized.refunded_seconds,
      },
      200
    );
  } catch {
    return jsonResponse(req, { ok: false, error: 'VOICE_REJECTED' }, 500);
  }
});
