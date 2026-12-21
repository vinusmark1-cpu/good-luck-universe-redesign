/**
 * GOOD LUCK UNIVERSE — Edge Function: ops-sync (IMP-01 / IMP-02 / MEDIUM-01)
 *
 * Appends operator / autonomous-agent review decisions into the tamper-evident
 * SHA-256 hash-chained `ops_audit_logs` table via `service_role`.
 *
 * Security controls:
 *  - Strict CORS allowlist (never `*`)
 *  - Mandatory authenticated Supabase user JWT
 *  - Optional operator email allowlist (`OPS_ALLOWED_EMAILS`) — fails closed if configured
 *    and the caller's email is not in the allowlist
 *  - Strict field validation matching `002_security_hardening.sql` table constraints
 */
import {
  checkRateLimit,
  createServiceRoleClient,
  getAuthenticatedUser,
  handleCorsPreflight,
  isOriginAllowed,
  jsonResponse,
  readBoundedJson,
} from '../_shared/security.ts';

const VALID_AUTONOMY = new Set(['L1', 'L2', 'L3']);
const VALID_STATUS = new Set(['ok', 'warn', 'blocked', 'pending_approval']);

interface OpsSyncBody {
  agent_id?: unknown;
  autonomy_level?: unknown;
  action?: unknown;
  status?: unknown;
  cost_usd?: unknown;
  metadata?: unknown;
}

function isAuthorizedOperator(email: string | undefined): boolean {
  const allowRaw = Deno.env.get('OPS_ALLOWED_EMAILS')?.trim();
  if (!allowRaw) return true;
  if (!email) return false;
  const allowed = new Set(
    allowRaw
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
  return allowed.has(email.trim().toLowerCase());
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

  if (!isAuthorizedOperator(auth.user.email)) {
    return jsonResponse(req, { ok: false, error: 'OPERATOR_FORBIDDEN' }, 403);
  }

  const rate = await checkRateLimit({
    key: `ops-sync:u:${auth.user.id}`,
    limit: 60,
    windowSeconds: 60,
  });
  if (!rate.allowed) {
    return jsonResponse(req, { ok: false, error: 'RATE_LIMITED' }, 429);
  }

  const body = await readBoundedJson<OpsSyncBody>(req, 16_384);
  if (!body) {
    return jsonResponse(req, { ok: false, error: 'INVALID_BODY' }, 400);
  }

  const agentId = typeof body.agent_id === 'string' ? body.agent_id.trim() : '';
  const autonomyLevel = typeof body.autonomy_level === 'string' ? body.autonomy_level.trim() : '';
  const action = typeof body.action === 'string' ? body.action.trim() : '';
  const status = typeof body.status === 'string' ? body.status.trim() : '';
  const costUsd =
    typeof body.cost_usd === 'number' && Number.isFinite(body.cost_usd) && body.cost_usd >= 0
      ? Number(body.cost_usd.toFixed(4))
      : 0;

  if (
    agentId.length < 1 ||
    agentId.length > 64 ||
    action.length < 1 ||
    action.length > 256 ||
    !VALID_AUTONOMY.has(autonomyLevel) ||
    !VALID_STATUS.has(status)
  ) {
    return jsonResponse(req, { ok: false, error: 'INVALID_AUDIT_ENTRY' }, 400);
  }

  const safeMeta: Record<string, unknown> =
    typeof body.metadata === 'object' && body.metadata !== null && !Array.isArray(body.metadata)
      ? { ...(body.metadata as Record<string, unknown>), actor_uid: auth.user.id }
      : { actor_uid: auth.user.id };

  if (JSON.stringify(safeMeta).length > 6144) {
    return jsonResponse(req, { ok: false, error: 'METADATA_TOO_LARGE' }, 400);
  }

  try {
    const serviceClient = createServiceRoleClient();
    const { data, error } = await serviceClient
      .from('ops_audit_logs')
      .insert({
        agent_id: agentId,
        autonomy_level: autonomyLevel,
        action,
        status,
        cost_usd: costUsd,
        metadata: safeMeta,
      })
      .select('id, chain_seq, row_hash')
      .single();

    if (error || !data) {
      return jsonResponse(req, { ok: false, error: 'AUDIT_INSERT_FAILED' }, 500);
    }

    return jsonResponse(
      req,
      {
        ok: true,
        id: data.id,
        chain_seq: data.chain_seq,
        row_hash: data.row_hash,
      },
      200
    );
  } catch {
    return jsonResponse(req, { ok: false, error: 'AUDIT_INSERT_FAILED' }, 500);
  }
});
