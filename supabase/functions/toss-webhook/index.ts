/**
 * GOOD LUCK UNIVERSE — Edge Function: toss-webhook (IMP-01 / MEDIUM-02)
 *
 * Handles Toss Payments webhooks with strict defense-in-depth:
 *  - Constant-time HMAC-SHA256 signature & secret verification against `TOSS_WEBHOOK_SECRET`
 *  - SHA-256 payload digest stored in `payment_webhook_events` (zero raw card/PII persistence)
 *  - Primary-key idempotency `(provider='toss', event_id)` — safely rejects replays without re-granting
 *  - Updates `profiles.membership_tier` + `membership_expires_at` and records `entitlement_grants`
 *  - Appends tamper-evident SHA-256 hash-chained audit record to `ops_audit_logs`
 */
import {
  SECURITY_RESPONSE_HEADERS,
  constantTimeEqual,
  createServiceRoleClient,
  hmacSha256Base64,
  hmacSha256Hex,
  readBoundedText,
  sha256Hex,
} from '../_shared/security.ts';

type MembershipTier = 'free' | 'lite' | 'premium' | 'vip';
type BenefitType = 'vip_exclusive_30d' | 'discount_50pct' | 'voice_letter_1';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface TossWebhookPayload {
  eventType?: unknown;
  eventId?: unknown;
  createdAt?: unknown;
  secret?: unknown;
  data?: {
    paymentKey?: unknown;
    transactionKey?: unknown;
    orderId?: unknown;
    orderName?: unknown;
    status?: unknown;
    totalAmount?: unknown;
    secret?: unknown;
    metadata?: Record<string, unknown>;
  };
}

function webhookJson(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...SECURITY_RESPONSE_HEADERS,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

async function verifyTossSignature(
  req: Request,
  rawBody: string,
  parsed: TossWebhookPayload,
  webhookSecret: string
): Promise<boolean> {
  // 1. Toss Payments v2 HMAC signature header (`TossPayments-Signature` or `x-toss-webhook-signature`)
  const sigHeader =
    req.headers.get('tosspayments-signature')?.trim() ||
    req.headers.get('x-toss-webhook-signature')?.trim();

  if (sigHeader) {
    const transmissionTime = req.headers.get('tosspayments-webhook-transmission-time')?.trim();
    const candidatesToSign = transmissionTime
      ? [`${rawBody}:${transmissionTime}`, rawBody]
      : [rawBody];

    const providedSigs = sigHeader
      .split(/[\s,]+/)
      .map((tok) => tok.trim().replace(/^v1[:=]/i, '').replace(/^sha256=/i, ''))
      .filter(Boolean);

    for (const message of candidatesToSign) {
      const [expectedBase64, expectedHex] = await Promise.all([
        hmacSha256Base64(webhookSecret, message),
        hmacSha256Hex(webhookSecret, message),
      ]);
      for (const provided of providedSigs) {
        if (constantTimeEqual(provided, expectedBase64) || constantTimeEqual(provided, expectedHex)) {
          return true;
        }
      }
    }
    return false;
  }

  // 2. Direct shared webhook secret header (`x-toss-webhook-secret`)
  const headerSecret = req.headers.get('x-toss-webhook-secret')?.trim();
  if (headerSecret) {
    return constantTimeEqual(headerSecret, webhookSecret);
  }

  // 3. Toss PAYMENT_STATUS_CHANGED payload `data.secret` / `secret` fallback
  const payloadSecret =
    typeof parsed.data?.secret === 'string'
      ? parsed.data.secret.trim()
      : typeof parsed.secret === 'string'
        ? parsed.secret.trim()
        : '';

  if (payloadSecret) {
    return constantTimeEqual(payloadSecret, webhookSecret);
  }

  return false;
}

function resolveGrantFromOrder(data: TossWebhookPayload['data']): {
  tier: MembershipTier;
  benefitType: BenefitType;
  durationDays: number;
} {
  const metaTier = typeof data?.metadata?.membership_tier === 'string'
    ? data.metadata.membership_tier.toLowerCase()
    : '';
  const orderId = typeof data?.orderId === 'string' ? data.orderId.toLowerCase() : '';
  const totalAmount = typeof data?.totalAmount === 'number' && Number.isFinite(data.totalAmount)
    ? data.totalAmount
    : 0;
  const isYearly =
    data?.metadata?.billing_cycle === 'yearly' || orderId.includes('yearly') || totalAmount >= 50_000;
  const durationDays = isYearly ? 365 : 30;

  if (metaTier === 'vip' || orderId.includes('vip')) {
    return { tier: 'vip', benefitType: 'vip_exclusive_30d', durationDays };
  }
  if (metaTier === 'premium' || orderId.includes('premium')) {
    return { tier: 'premium', benefitType: 'vip_exclusive_30d', durationDays };
  }
  if (metaTier === 'lite' || orderId.includes('lite')) {
    return { tier: 'lite', benefitType: 'discount_50pct', durationDays };
  }
  if (orderId.includes('voice')) {
    return { tier: 'lite', benefitType: 'voice_letter_1', durationDays: 30 };
  }
  return { tier: 'premium', benefitType: 'vip_exclusive_30d', durationDays };
}

function extractUserId(data: TossWebhookPayload['data']): string | null {
  const fromMeta = data?.metadata?.user_id;
  if (typeof fromMeta === 'string' && UUID_RE.test(fromMeta.trim())) {
    return fromMeta.trim();
  }
  // Optional convention: orderId formatted as `glu_<tier>_<uuid>_<ts>`
  if (typeof data?.orderId === 'string') {
    const match = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i.exec(data.orderId);
    if (match) return match[0];
  }
  return null;
}

Deno.serve(async (req: Request): Promise<Response> => {
  if (req.method !== 'POST') {
    return webhookJson({ ok: false, error: 'METHOD_NOT_ALLOWED' }, 405);
  }

  const webhookSecret = Deno.env.get('TOSS_WEBHOOK_SECRET')?.trim();
  if (!webhookSecret) {
    // Fail closed when webhook secret is not configured
    return webhookJson({ ok: false, error: 'WEBHOOK_NOT_CONFIGURED' }, 503);
  }

  const rawBody = await readBoundedText(req, 131_072);
  if (rawBody === null || rawBody.length === 0) {
    return webhookJson({ ok: false, error: 'INVALID_BODY' }, 400);
  }

  let payload: TossWebhookPayload;
  try {
    const parsed = JSON.parse(rawBody);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return webhookJson({ ok: false, error: 'INVALID_JSON' }, 400);
    }
    payload = parsed as TossWebhookPayload;
  } catch {
    return webhookJson({ ok: false, error: 'INVALID_JSON' }, 400);
  }

  const verified = await verifyTossSignature(req, rawBody, payload, webhookSecret);
  if (!verified) {
    return webhookJson({ ok: false, error: 'INVALID_SIGNATURE' }, 401);
  }

  const payloadSha256 = await sha256Hex(rawBody);
  const eventType =
    typeof payload.eventType === 'string' && payload.eventType.trim().length > 0
      ? payload.eventType.trim().slice(0, 128)
      : 'PAYMENT_STATUS_CHANGED';

  const rawEventId =
    req.headers.get('tosspayments-webhook-transmission-id')?.trim() ||
    (typeof payload.eventId === 'string' && payload.eventId.trim()) ||
    (typeof payload.data?.transactionKey === 'string' && payload.data.transactionKey.trim()) ||
    `${eventType}:${typeof payload.data?.orderId === 'string' ? payload.data.orderId : 'ord'}:${payloadSha256.slice(0, 16)}`;
  const eventId = rawEventId.slice(0, 255);

  const serviceClient = createServiceRoleClient();

  // 1. Atomic Idempotency Insert — rejects replays safely on composite PK (provider, event_id)
  const { error: idempErr } = await serviceClient.from('payment_webhook_events').insert({
    provider: 'toss',
    event_id: eventId,
    event_type: eventType,
    payload_sha256: payloadSha256,
    status: 'received',
  });

  if (idempErr) {
    if (idempErr.code === '23505') {
      return webhookJson({ ok: true, idempotent_replay: true }, 200);
    }
    return webhookJson({ ok: false, error: 'IDEMPOTENCY_RECORD_FAILED' }, 500);
  }

  const paymentStatus = typeof payload.data?.status === 'string' ? payload.data.status.toUpperCase() : '';
  const userId = extractUserId(payload.data);
  const orderId = typeof payload.data?.orderId === 'string' ? payload.data.orderId.slice(0, 64) : 'unknown';

  try {
    let finalEventStatus: 'processed' | 'rejected' = 'processed';
    let auditAction = `toss_webhook_${eventType.toLowerCase()}`;
    let auditStatus: 'ok' | 'warn' = 'ok';
    let grantedTier: MembershipTier | null = null;

    if (paymentStatus === 'DONE' && userId) {
      const grant = resolveGrantFromOrder(payload.data);
      grantedTier = grant.tier;

      // Read current profile to extend existing membership cleanly if still active
      const { data: profile, error: profErr } = await serviceClient
        .from('profiles')
        .select('id, membership_tier, membership_expires_at')
        .eq('id', userId)
        .maybeSingle();

      if (profErr || !profile) {
        finalEventStatus = 'rejected';
        auditStatus = 'warn';
        auditAction = 'toss_payment_user_not_found';
      } else {
        const now = new Date();
        const existingExpiry = profile.membership_expires_at
          ? new Date(profile.membership_expires_at)
          : now;
        const baseTime = existingExpiry.getTime() > now.getTime() ? existingExpiry : now;
        const newExpiresAt = new Date(baseTime.getTime() + grant.durationDays * 86_400_000).toISOString();

        const { error: updateErr } = await serviceClient
          .from('profiles')
          .update({
            membership_tier: grant.tier,
            membership_expires_at: newExpiresAt,
          })
          .eq('id', userId);
        if (updateErr) throw updateErr;

        const { error: grantErr } = await serviceClient.from('entitlement_grants').upsert(
          {
            user_id: userId,
            source: 'payment',
            source_ref: eventId.slice(0, 128),
            benefit_type: grant.benefitType,
            granted_tier: grant.tier,
            starts_at: now.toISOString(),
            expires_at: newExpiresAt,
          },
          { onConflict: 'user_id,source,source_ref', ignoreDuplicates: true }
        );
        if (grantErr) throw grantErr;

        auditAction = `toss_payment_granted_${grant.tier}`;
      }
    } else if (paymentStatus === 'CANCELED' && userId) {
      const { error: downgradeErr } = await serviceClient
        .from('profiles')
        .update({
          membership_tier: 'free',
          membership_expires_at: null,
        })
        .eq('id', userId);
      if (downgradeErr) throw downgradeErr;

      auditAction = 'toss_payment_canceled_downgrade';
      auditStatus = 'warn';
    } else {
      auditAction = `toss_webhook_observed_${paymentStatus || 'unknown'}`;
    }

    await serviceClient
      .from('payment_webhook_events')
      .update({ status: finalEventStatus, processed_at: new Date().toISOString() })
      .eq('provider', 'toss')
      .eq('event_id', eventId);

    // Append immutable hash-chained audit record (zero card/PII fields)
    await serviceClient.from('ops_audit_logs').insert({
      agent_id: 'toss-webhook',
      autonomy_level: 'L1',
      action: auditAction.slice(0, 256),
      status: auditStatus,
      cost_usd: 0,
      metadata: {
        provider: 'toss',
        event_id: eventId.slice(0, 128),
        event_type: eventType,
        payment_status: paymentStatus || 'unknown',
        order_ref: orderId,
        granted_tier: grantedTier,
        payload_sha256: payloadSha256,
      },
    });

    return webhookJson({ ok: true, status: finalEventStatus }, 200);
  } catch {
    await serviceClient
      .from('payment_webhook_events')
      .update({ status: 'failed', processed_at: new Date().toISOString() })
      .eq('provider', 'toss')
      .eq('event_id', eventId);

    return webhookJson({ ok: false, error: 'WEBHOOK_PROCESSING_FAILED' }, 500);
  }
});
