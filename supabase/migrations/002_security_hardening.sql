-- =============================================================================
-- GOOD LUCK UNIVERSE — v2.3 Security Hardening Migration
-- docs/08-PRO-3WAY-SECURITY-AUDIT-AND-CYBER-SELF-HEALING-PLAYBOOK.md
--
-- Remediates:
--   CRIT-01  profiles column-level privilege escalation (membership_tier / expires_at / birth_year)
--   CRIT-02  coupons table missing RLS
--   CRIT-03  Denial-of-Wallet: atomic FinOps ledger + voice-seconds lease RPCs
--   HIGH-03  chat_threads / chat_messages / episodic_memories client-side forgery (FOR ALL policies)
--   HIGH-04  redeem_coupon_safe hardening (service_role only, single generic error, real entitlement,
--            re-signup abuse hashes)
--   HIGH-05  auth.users signup trigger + waitlist e-mail normalization
--   MEDIUM-01 ops_audit_logs immutability + SHA-256 hash chain
--   MEDIUM-02 FK / RLS indexes + payment webhook idempotency table
--
-- Properties:
--   * Single transaction, bounded lock/statement timeouts (fails fast instead of queueing behind locks).
--   * Idempotent: safe to re-run (IF [NOT] EXISTS / DROP ... IF EXISTS / CREATE OR REPLACE).
--   * Uses only core PostgreSQL >= 13 built-ins (gen_random_uuid, sha256) — no extension schema coupling.
--   * Assumes the Supabase roles `anon`, `authenticated`, `service_role` and the `auth` schema exist.
-- =============================================================================

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

-- =============================================================================
-- 0. DENY-BY-DEFAULT PRIVILEGES (CRIT-01 / CRIT-02 root cause)
-- =============================================================================
-- Future objects created by this migration role in `public` are NOT auto-granted to client roles.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated;
-- PUBLIC EXECUTE on functions is a *global* built-in default, so it must be revoked globally too.
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Existing objects: strip every client privilege, then re-grant the minimum explicitly (section 9).
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- =============================================================================
-- 1. AUXILIARY TABLES (all RLS-enabled, service_role-only unless a policy says otherwise)
-- =============================================================================

-- 1a. Entitlement ledger — every benefit actually granted (coupon / payment / admin).
CREATE TABLE IF NOT EXISTS public.entitlement_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source TEXT NOT NULL CHECK (source IN ('coupon', 'payment', 'admin')),
  source_ref TEXT NOT NULL CHECK (char_length(source_ref) BETWEEN 1 AND 128),
  benefit_type TEXT NOT NULL CHECK (benefit_type IN ('vip_exclusive_30d', 'discount_50pct', 'voice_letter_1')),
  granted_tier TEXT CHECK (granted_tier IS NULL OR granted_tier IN ('free', 'lite', 'premium', 'vip')),
  starts_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT entitlement_grants_window_chk CHECK (expires_at IS NULL OR expires_at > starts_at),
  CONSTRAINT entitlement_grants_source_uniq UNIQUE (user_id, source, source_ref)
);

-- 1b. Re-signup abuse prevention (HIGH-04): HMAC(salt, verified phone/device) computed by the Edge
--     Function. Deliberately NOT tied to user_id, so account deletion (PIPA cascade) cannot reset it.
CREATE TABLE IF NOT EXISTS public.redemption_abuse_hashes (
  abuse_hash TEXT NOT NULL CHECK (abuse_hash ~ '^[a-f0-9]{64}$'),
  coupon_code TEXT NOT NULL REFERENCES public.coupons(code) ON DELETE CASCADE,
  first_redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (abuse_hash, coupon_code)
);

-- 1c. FinOps atomic daily spend ledger (CRIT-03) — KST calendar day.
CREATE TABLE IF NOT EXISTS public.finops_daily_spend (
  spend_date DATE PRIMARY KEY,
  cap_usd NUMERIC(10, 4) NOT NULL DEFAULT 50 CHECK (cap_usd > 0 AND cap_usd <= 100000),
  reserved_usd NUMERIC(12, 4) NOT NULL DEFAULT 0 CHECK (reserved_usd >= 0),
  spent_usd NUMERIC(12, 4) NOT NULL DEFAULT 0 CHECK (spent_usd >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1d. Payment webhook idempotency (MEDIUM-02) — store a payload digest, never raw card/PII payloads.
CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  provider TEXT NOT NULL CHECK (provider IN ('toss', 'stripe')),
  event_id TEXT NOT NULL CHECK (char_length(event_id) BETWEEN 1 AND 255),
  event_type TEXT NOT NULL CHECK (char_length(event_type) BETWEEN 1 AND 128),
  payload_sha256 TEXT NOT NULL CHECK (payload_sha256 ~ '^[a-f0-9]{64}$'),
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('received', 'processed', 'rejected', 'failed')),
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ,
  PRIMARY KEY (provider, event_id)
);

-- 1e. Voice call leases (CRIT-03) — backs reserve/finalize RPCs; LiveKit JWT TTL = reserved_seconds.
CREATE TABLE IF NOT EXISTS public.voice_call_leases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reserved_seconds INTEGER NOT NULL CHECK (reserved_seconds BETWEEN 1 AND 30),
  used_seconds INTEGER CHECK (used_seconds IS NULL OR used_seconds BETWEEN 0 AND reserved_seconds),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'finalized')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  finalized_at TIMESTAMPTZ
);

ALTER TABLE public.entitlement_grants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.redemption_abuse_hashes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.finops_daily_spend ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_call_leases ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- 2. COUPONS (CRIT-02)
-- =============================================================================
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
-- No client policies on purpose: coupons are readable/mutable by service_role only.

ALTER TABLE public.coupons DROP CONSTRAINT IF EXISTS coupons_code_format_chk;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_code_format_chk
  CHECK (code ~ '^[A-Z0-9][A-Z0-9-]{3,31}$');
ALTER TABLE public.coupons DROP CONSTRAINT IF EXISTS coupons_max_redemptions_bounds_chk;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_max_redemptions_bounds_chk
  CHECK (max_redemptions BETWEEN 1 AND 1000000);
ALTER TABLE public.coupons DROP CONSTRAINT IF EXISTS coupons_redeemed_count_bounds_chk;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_redeemed_count_bounds_chk
  CHECK (redeemed_count >= 0 AND redeemed_count <= max_redemptions);
ALTER TABLE public.coupons DROP CONSTRAINT IF EXISTS coupons_window_chk;
ALTER TABLE public.coupons ADD CONSTRAINT coupons_window_chk
  CHECK (valid_until > valid_from AND valid_until - valid_from <= INTERVAL '400 days');

-- =============================================================================
-- 3. PROFILES (CRIT-01) — column-scoped UPDATE + protected-column guard trigger
-- =============================================================================
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_nickname_clean_chk;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_nickname_clean_chk
  CHECK (char_length(btrim(nickname)) BETWEEN 1 AND 16 AND nickname !~ '[[:cntrl:]]');

DROP POLICY IF EXISTS "profiles_own_read" ON public.profiles;
DROP POLICY IF EXISTS "profiles_own_update" ON public.profiles;
CREATE POLICY "profiles_own_read" ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id);
CREATE POLICY "profiles_own_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

CREATE OR REPLACE FUNCTION public.profiles_guard_protected_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  -- Client roles may only ever change `nickname` (also enforced by column GRANT in section 9).
  -- SECURITY DEFINER RPCs (e.g. redeem_coupon_safe) run as the owner and are allowed through.
  IF current_user IN ('anon', 'authenticated') THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.membership_tier IS DISTINCT FROM OLD.membership_tier
       OR NEW.membership_expires_at IS DISTINCT FROM OLD.membership_expires_at
       OR NEW.birth_year IS DISTINCT FROM OLD.birth_year
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'PROFILE_PROTECTED_COLUMN' USING ERRCODE = '42501';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.profiles_guard_protected_columns() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS profiles_guard_protected_columns ON public.profiles;
CREATE TRIGGER profiles_guard_protected_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_guard_protected_columns();

-- =============================================================================
-- 4. CHAT THREADS / MESSAGES / EPISODIC MEMORIES (HIGH-03)
--    Clients: SELECT + DELETE only (own rows). All writes go through server Edge Functions.
--    NOTE: PostgreSQL only accepts WITH CHECK on INSERT/UPDATE/ALL policies; for SELECT/DELETE the
--    USING clause is the complete predicate, and INSERT/UPDATE are denied by privilege (no GRANT)
--    AND by the absence of any permissive policy.
-- =============================================================================
DROP POLICY IF EXISTS "threads_own_all" ON public.chat_threads;
DROP POLICY IF EXISTS "messages_own_all" ON public.chat_messages;
DROP POLICY IF EXISTS "memories_own_all" ON public.episodic_memories;

DROP POLICY IF EXISTS "threads_own_select" ON public.chat_threads;
DROP POLICY IF EXISTS "threads_own_delete" ON public.chat_threads;
DROP POLICY IF EXISTS "messages_own_select" ON public.chat_messages;
DROP POLICY IF EXISTS "messages_own_delete" ON public.chat_messages;
DROP POLICY IF EXISTS "memories_own_select" ON public.episodic_memories;
DROP POLICY IF EXISTS "memories_own_delete" ON public.episodic_memories;

CREATE POLICY "threads_own_select" ON public.chat_threads
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "threads_own_delete" ON public.chat_threads
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "messages_own_select" ON public.chat_messages
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "messages_own_delete" ON public.chat_messages
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "memories_own_select" ON public.episodic_memories
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "memories_own_delete" ON public.episodic_memories
  FOR DELETE TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Composite ownership FK: a message can only reference a thread owned by the same user.
ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_thread_owner_fkey;
ALTER TABLE public.chat_threads DROP CONSTRAINT IF EXISTS chat_threads_id_user_uniq;
ALTER TABLE public.chat_threads ADD CONSTRAINT chat_threads_id_user_uniq UNIQUE (id, user_id);
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_thread_owner_fkey
  FOREIGN KEY (thread_id, user_id) REFERENCES public.chat_threads (id, user_id) ON DELETE CASCADE;

ALTER TABLE public.chat_threads DROP CONSTRAINT IF EXISTS chat_threads_cast_id_format_chk;
ALTER TABLE public.chat_threads ADD CONSTRAINT chat_threads_cast_id_format_chk
  CHECK (cast_id ~ '^[a-z0-9_-]{1,32}$');
ALTER TABLE public.chat_threads DROP CONSTRAINT IF EXISTS chat_threads_bond_score_bounds_chk;
ALTER TABLE public.chat_threads ADD CONSTRAINT chat_threads_bond_score_bounds_chk
  CHECK (bond_score BETWEEN 0 AND 10000);

-- Server-side length parity with the client 500-char cap (was 2,000).
ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_content_check;
ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_content_len_chk;
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_content_len_chk
  CHECK (char_length(content) BETWEEN 1 AND 500 AND char_length(btrim(content)) >= 1);
ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_messages_badge_enum_chk;
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_badge_enum_chk
  CHECK (badge IS NULL OR badge IN ('only-to-me', 'special-voice', 'memory'));

ALTER TABLE public.episodic_memories DROP CONSTRAINT IF EXISTS episodic_memories_cast_id_format_chk;
ALTER TABLE public.episodic_memories ADD CONSTRAINT episodic_memories_cast_id_format_chk
  CHECK (cast_id ~ '^[a-z0-9_-]{1,32}$');
ALTER TABLE public.episodic_memories DROP CONSTRAINT IF EXISTS episodic_memories_nonblank_chk;
ALTER TABLE public.episodic_memories ADD CONSTRAINT episodic_memories_nonblank_chk
  CHECK (char_length(btrim(topic_label)) >= 1 AND char_length(btrim(sanitized_summary)) >= 1);

-- Other client-readable tables: pin policies to the authenticated role explicitly.
DROP POLICY IF EXISTS "redemptions_own_read" ON public.coupon_redemptions;
CREATE POLICY "redemptions_own_read" ON public.coupon_redemptions
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "voice_quota_own_read" ON public.voice_call_quotas;
CREATE POLICY "voice_quota_own_read" ON public.voice_call_quotas
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "entitlements_own_read" ON public.entitlement_grants;
CREATE POLICY "entitlements_own_read" ON public.entitlement_grants
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);

-- Voice quota sanity bounds.
ALTER TABLE public.voice_call_quotas DROP CONSTRAINT IF EXISTS voice_call_quotas_limit_bounds_chk;
ALTER TABLE public.voice_call_quotas ADD CONSTRAINT voice_call_quotas_limit_bounds_chk
  CHECK (free_seconds_limit BETWEEN 0 AND 600 AND free_seconds_used <= free_seconds_limit);

-- Waitlist (HIGH-05): normalized e-mail so the UNIQUE index cannot be bypassed by case/whitespace.
-- Inserts must go through a Turnstile + rate-limited Edge Function using
-- `INSERT ... ON CONFLICT (email) DO NOTHING` with a single generic response (no enumeration oracle).
ALTER TABLE public.waitlist_leads DROP CONSTRAINT IF EXISTS waitlist_leads_email_normalized_chk;
ALTER TABLE public.waitlist_leads ADD CONSTRAINT waitlist_leads_email_normalized_chk
  CHECK (email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254);
ALTER TABLE public.waitlist_leads DROP CONSTRAINT IF EXISTS waitlist_leads_platform_chk;
ALTER TABLE public.waitlist_leads ADD CONSTRAINT waitlist_leads_platform_chk
  CHECK (char_length(platform) BETWEEN 1 AND 32);

-- =============================================================================
-- 5. AUTH SIGNUP TRIGGER (HIGH-05)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Never trust raw_user_meta_data (client-controlled): profile starts with safe server defaults.
  INSERT INTO public.profiles (id) VALUES (NEW.id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.voice_call_quotas (user_id) VALUES (NEW.id) ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Backfill users created before this trigger existed.
INSERT INTO public.profiles (id) SELECT u.id FROM auth.users u ON CONFLICT (id) DO NOTHING;
INSERT INTO public.voice_call_quotas (user_id) SELECT p.id FROM public.profiles p ON CONFLICT (user_id) DO NOTHING;

-- =============================================================================
-- 6. HARDENED service_role-ONLY RPCs (HIGH-04, CRIT-03)
-- =============================================================================

-- Legacy signature trusted auth.uid() from any caller and leaked distinct error codes — remove it.
DROP FUNCTION IF EXISTS public.redeem_coupon_safe(TEXT);

CREATE OR REPLACE FUNCTION public.redeem_coupon_safe(
  p_user_id UUID,
  p_code TEXT,
  p_abuse_hash TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reject CONSTANT JSONB := jsonb_build_object('ok', false, 'error', 'REDEEM_REJECTED');
  v_now TIMESTAMPTZ := now();
  v_code TEXT;
  v_coupon public.coupons%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_tier TEXT := NULL;
  v_expires TIMESTAMPTZ := NULL;
BEGIN
  -- Single generic error for every failure mode: no coupon-enumeration oracle.
  IF p_user_id IS NULL OR p_code IS NULL OR char_length(p_code) > 64 THEN
    RETURN v_reject;
  END IF;
  v_code := upper(btrim(p_code));
  IF v_code !~ '^[A-Z0-9][A-Z0-9-]{3,31}$' THEN
    RETURN v_reject;
  END IF;
  IF p_abuse_hash IS NOT NULL AND p_abuse_hash !~ '^[a-f0-9]{64}$' THEN
    RETURN v_reject;
  END IF;

  -- Lock order: profile → coupon (consistent ordering prevents deadlocks).
  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN v_reject;
  END IF;

  SELECT * INTO v_coupon FROM public.coupons WHERE code = v_code FOR UPDATE;
  IF NOT FOUND
     OR NOT v_coupon.active
     OR v_now < v_coupon.valid_from
     OR v_now > v_coupon.valid_until
     OR v_coupon.redeemed_count >= v_coupon.max_redemptions THEN
    RETURN v_reject;
  END IF;

  BEGIN  -- implicit savepoint: any unique_violation rolls back every write below
    INSERT INTO public.coupon_redemptions (user_id, coupon_code) VALUES (p_user_id, v_code);

    IF p_abuse_hash IS NOT NULL THEN
      INSERT INTO public.redemption_abuse_hashes (abuse_hash, coupon_code) VALUES (p_abuse_hash, v_code);
    END IF;

    UPDATE public.coupons SET redeemed_count = redeemed_count + 1 WHERE code = v_code;

    IF v_coupon.benefit_type = 'vip_exclusive_30d' THEN
      v_tier := 'vip';
      v_expires := GREATEST(
        v_now,
        CASE
          WHEN v_profile.membership_tier = 'vip' AND v_profile.membership_expires_at IS NOT NULL
            THEN v_profile.membership_expires_at
          ELSE v_now
        END
      ) + INTERVAL '30 days';
      UPDATE public.profiles
         SET membership_tier = v_tier,
             membership_expires_at = v_expires
       WHERE id = p_user_id;
    END IF;

    INSERT INTO public.entitlement_grants (user_id, source, source_ref, benefit_type, granted_tier, starts_at, expires_at)
    VALUES (p_user_id, 'coupon', v_code, v_coupon.benefit_type, v_tier, v_now, v_expires);
  EXCEPTION WHEN unique_violation THEN
    RETURN v_reject;
  END;

  RETURN jsonb_build_object('ok', true, 'benefit', v_coupon.benefit_type, 'expires_at', v_expires);
END;
$$;
REVOKE ALL ON FUNCTION public.redeem_coupon_safe(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_coupon_safe(UUID, TEXT, TEXT) TO service_role;

-- Atomic free-trial voice lease: grants min(requested, remaining) seconds and records a lease.
-- The Edge Function must mint the LiveKit JWT with TTL = granted_seconds.
CREATE OR REPLACE FUNCTION public.reserve_voice_seconds_safe(
  p_user_id UUID,
  p_requested_seconds INTEGER DEFAULT 30
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reject CONSTANT JSONB := jsonb_build_object('ok', false, 'error', 'VOICE_REJECTED');
  v_quota public.voice_call_quotas%ROWTYPE;
  v_granted INTEGER;
  v_lease_id UUID;
  v_expires TIMESTAMPTZ;
BEGIN
  IF p_user_id IS NULL OR p_requested_seconds IS NULL OR p_requested_seconds < 1 OR p_requested_seconds > 30 THEN
    RETURN v_reject;
  END IF;

  PERFORM 1 FROM public.profiles WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN v_reject;
  END IF;
  INSERT INTO public.voice_call_quotas (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_quota FROM public.voice_call_quotas WHERE user_id = p_user_id FOR UPDATE;
  v_granted := LEAST(p_requested_seconds, v_quota.free_seconds_limit - v_quota.free_seconds_used);
  IF v_granted IS NULL OR v_granted < 1 THEN
    RETURN v_reject;
  END IF;

  UPDATE public.voice_call_quotas
     SET free_seconds_used = free_seconds_used + v_granted,
         last_call_at = now()
   WHERE user_id = p_user_id;

  v_expires := now() + make_interval(secs => v_granted + 15);
  INSERT INTO public.voice_call_leases (user_id, reserved_seconds, expires_at)
  VALUES (p_user_id, v_granted, v_expires)
  RETURNING id INTO v_lease_id;

  RETURN jsonb_build_object(
    'ok', true,
    'lease_id', v_lease_id,
    'granted_seconds', v_granted,
    'token_ttl_seconds', v_granted,
    'lease_expires_at', v_expires
  );
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_voice_seconds_safe(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_voice_seconds_safe(UUID, INTEGER) TO service_role;

-- Finalize a lease exactly once; refunds unused seconds only while the lease is still valid.
CREATE OR REPLACE FUNCTION public.finalize_voice_call_safe(
  p_user_id UUID,
  p_lease_id UUID,
  p_used_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reject CONSTANT JSONB := jsonb_build_object('ok', false, 'error', 'VOICE_REJECTED');
  v_lease public.voice_call_leases%ROWTYPE;
  v_used INTEGER;
  v_refund INTEGER;
BEGIN
  IF p_user_id IS NULL OR p_lease_id IS NULL OR p_used_seconds IS NULL OR p_used_seconds < 0 THEN
    RETURN v_reject;
  END IF;

  SELECT * INTO v_lease
    FROM public.voice_call_leases
   WHERE id = p_lease_id AND user_id = p_user_id AND status = 'active'
   FOR UPDATE;
  IF NOT FOUND THEN
    RETURN v_reject;
  END IF;

  IF now() > v_lease.expires_at THEN
    v_used := v_lease.reserved_seconds;  -- late finalize: no refund
  ELSE
    v_used := LEAST(p_used_seconds, v_lease.reserved_seconds);
  END IF;
  v_refund := v_lease.reserved_seconds - v_used;

  UPDATE public.voice_call_leases
     SET status = 'finalized', used_seconds = v_used, finalized_at = now()
   WHERE id = v_lease.id;

  IF v_refund > 0 THEN
    UPDATE public.voice_call_quotas
       SET free_seconds_used = GREATEST(free_seconds_used - v_refund, 0)
     WHERE user_id = p_user_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'used_seconds', v_used, 'refunded_seconds', v_refund);
END;
$$;
REVOKE ALL ON FUNCTION public.finalize_voice_call_safe(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finalize_voice_call_safe(UUID, UUID, INTEGER) TO service_role;

-- Atomic FinOps pre-deduction (CRIT-03): reserve BEFORE calling an LLM/TTS provider.
-- Fails closed (paid_only_lock) when the reservation would exceed the daily cap or input is invalid.
CREATE OR REPLACE FUNCTION public.reserve_finops_spend_safe(
  p_amount_usd NUMERIC,
  p_cap_usd NUMERIC DEFAULT 50
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_lock CONSTANT JSONB := jsonb_build_object('ok', false, 'tier', 'paid_only_lock');
  v_day DATE := (now() AT TIME ZONE 'Asia/Seoul')::date;
  v_row public.finops_daily_spend%ROWTYPE;
  v_ratio NUMERIC;
BEGIN
  -- NaN / Infinity compare greater than every finite numeric, so they fail these bounds.
  IF p_amount_usd IS NULL OR NOT (p_amount_usd > 0 AND p_amount_usd <= 100)
     OR p_cap_usd IS NULL OR NOT (p_cap_usd > 0 AND p_cap_usd <= 100000) THEN
    RETURN v_lock;
  END IF;

  INSERT INTO public.finops_daily_spend (spend_date, cap_usd) VALUES (v_day, p_cap_usd)
  ON CONFLICT (spend_date) DO NOTHING;

  UPDATE public.finops_daily_spend
     SET reserved_usd = reserved_usd + p_amount_usd,
         updated_at = now()
   WHERE spend_date = v_day
     AND reserved_usd + spent_usd + p_amount_usd <= cap_usd
  RETURNING * INTO v_row;
  IF NOT FOUND THEN
    RETURN v_lock;
  END IF;

  v_ratio := round(((v_row.reserved_usd + v_row.spent_usd) / v_row.cap_usd) * 100, 2);
  RETURN jsonb_build_object(
    'ok', true,
    'usage_pct', v_ratio,
    'tier', CASE WHEN v_ratio >= 85 THEN 'downshift_flash' WHEN v_ratio >= 70 THEN 'warn' ELSE 'normal' END
  );
END;
$$;
REVOKE ALL ON FUNCTION public.reserve_finops_spend_safe(NUMERIC, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_finops_spend_safe(NUMERIC, NUMERIC) TO service_role;

-- =============================================================================
-- 7. OPS AUDIT LOG IMMUTABILITY + SHA-256 HASH CHAIN (MEDIUM-01)
-- =============================================================================
ALTER TABLE public.ops_audit_logs ADD COLUMN IF NOT EXISTS chain_seq BIGINT;
ALTER TABLE public.ops_audit_logs ADD COLUMN IF NOT EXISTS prev_hash TEXT;
ALTER TABLE public.ops_audit_logs ADD COLUMN IF NOT EXISTS row_hash TEXT;

ALTER TABLE public.ops_audit_logs DROP CONSTRAINT IF EXISTS ops_audit_logs_cost_nonneg_chk;
ALTER TABLE public.ops_audit_logs ADD CONSTRAINT ops_audit_logs_cost_nonneg_chk CHECK (cost_usd >= 0);
ALTER TABLE public.ops_audit_logs DROP CONSTRAINT IF EXISTS ops_audit_logs_metadata_size_chk;
ALTER TABLE public.ops_audit_logs ADD CONSTRAINT ops_audit_logs_metadata_size_chk
  CHECK (pg_column_size(metadata) <= 8192);
ALTER TABLE public.ops_audit_logs DROP CONSTRAINT IF EXISTS ops_audit_logs_text_bounds_chk;
ALTER TABLE public.ops_audit_logs ADD CONSTRAINT ops_audit_logs_text_bounds_chk
  CHECK (char_length(agent_id) BETWEEN 1 AND 64 AND char_length(action) BETWEEN 1 AND 256);

CREATE OR REPLACE FUNCTION public.ops_audit_logs_compute_hash(
  p_prev_hash TEXT, p_id UUID, p_agent_id TEXT, p_autonomy TEXT, p_action TEXT,
  p_status TEXT, p_cost NUMERIC, p_metadata JSONB, p_created_at TIMESTAMPTZ, p_seq BIGINT
)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT encode(
    sha256(convert_to(
      concat_ws('|',
        p_seq::text, p_prev_hash, p_id::text, p_agent_id, p_autonomy, p_action, p_status,
        p_cost::text, p_metadata::text,
        to_char(p_created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
      ),
      'UTF8'
    )),
    'hex'
  );
$$;
REVOKE ALL ON FUNCTION public.ops_audit_logs_compute_hash(TEXT, UUID, TEXT, TEXT, TEXT, TEXT, NUMERIC, JSONB, TIMESTAMPTZ, BIGINT)
  FROM PUBLIC, anon, authenticated;

-- Backfill any pre-existing rows into the chain (runs before immutability triggers are attached).
DO $$
DECLARE
  r RECORD;
  v_prev TEXT := repeat('0', 64);
  v_seq BIGINT := 0;
BEGIN
  IF EXISTS (SELECT 1 FROM public.ops_audit_logs WHERE row_hash IS NULL) THEN
    SELECT COALESCE(max(chain_seq), 0) INTO v_seq FROM public.ops_audit_logs WHERE row_hash IS NOT NULL;
    SELECT COALESCE(
      (SELECT row_hash FROM public.ops_audit_logs WHERE row_hash IS NOT NULL ORDER BY chain_seq DESC LIMIT 1),
      repeat('0', 64)
    ) INTO v_prev;
    FOR r IN SELECT * FROM public.ops_audit_logs WHERE row_hash IS NULL ORDER BY created_at, id LOOP
      v_seq := v_seq + 1;
      UPDATE public.ops_audit_logs
         SET chain_seq = v_seq,
             prev_hash = v_prev,
             row_hash = public.ops_audit_logs_compute_hash(
               v_prev, r.id, r.agent_id, r.autonomy_level, r.action, r.status,
               r.cost_usd, r.metadata, r.created_at, v_seq)
       WHERE id = r.id
      RETURNING row_hash INTO v_prev;
    END LOOP;
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS ops_audit_logs_chain_seq_uniq ON public.ops_audit_logs (chain_seq);
ALTER TABLE public.ops_audit_logs ALTER COLUMN chain_seq SET NOT NULL;
ALTER TABLE public.ops_audit_logs ALTER COLUMN prev_hash SET NOT NULL;
ALTER TABLE public.ops_audit_logs ALTER COLUMN row_hash SET NOT NULL;

CREATE OR REPLACE FUNCTION public.ops_audit_logs_chain_hash()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_prev_hash TEXT;
  v_prev_seq BIGINT;
BEGIN
  -- Serialize appends so every row links to exactly one predecessor.
  PERFORM pg_advisory_xact_lock(hashtext('public.ops_audit_logs.chain'));
  SELECT chain_seq, row_hash INTO v_prev_seq, v_prev_hash
    FROM public.ops_audit_logs ORDER BY chain_seq DESC LIMIT 1;

  -- Caller-supplied chain fields / timestamps are ignored.
  NEW.created_at := now();
  NEW.chain_seq := COALESCE(v_prev_seq, 0) + 1;
  NEW.prev_hash := COALESCE(v_prev_hash, repeat('0', 64));
  NEW.row_hash := public.ops_audit_logs_compute_hash(
    NEW.prev_hash, NEW.id, NEW.agent_id, NEW.autonomy_level, NEW.action, NEW.status,
    NEW.cost_usd, NEW.metadata, NEW.created_at, NEW.chain_seq);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.ops_audit_logs_chain_hash() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.ops_audit_logs_block_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'OPS_AUDIT_LOG_IMMUTABLE: % is not permitted on append-only audit log', TG_OP
    USING ERRCODE = '42501';
END;
$$;
REVOKE ALL ON FUNCTION public.ops_audit_logs_block_mutation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS ops_audit_logs_chain_hash ON public.ops_audit_logs;
CREATE TRIGGER ops_audit_logs_chain_hash
  BEFORE INSERT ON public.ops_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.ops_audit_logs_chain_hash();

DROP TRIGGER IF EXISTS ops_audit_logs_immutable_row ON public.ops_audit_logs;
CREATE TRIGGER ops_audit_logs_immutable_row
  BEFORE UPDATE OR DELETE ON public.ops_audit_logs
  FOR EACH ROW EXECUTE FUNCTION public.ops_audit_logs_block_mutation();

DROP TRIGGER IF EXISTS ops_audit_logs_immutable_truncate ON public.ops_audit_logs;
CREATE TRIGGER ops_audit_logs_immutable_truncate
  BEFORE TRUNCATE ON public.ops_audit_logs
  FOR EACH STATEMENT EXECUTE FUNCTION public.ops_audit_logs_block_mutation();

-- =============================================================================
-- 8. PERFORMANCE / ANTI-DoS INDEXES ON FK & RLS COLUMNS (MEDIUM-02)
-- =============================================================================
CREATE INDEX IF NOT EXISTS chat_threads_user_last_idx ON public.chat_threads (user_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS chat_messages_thread_created_idx ON public.chat_messages (thread_id, created_at);
CREATE INDEX IF NOT EXISTS chat_messages_user_created_idx ON public.chat_messages (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS chat_messages_thread_user_idx ON public.chat_messages (thread_id, user_id);
CREATE INDEX IF NOT EXISTS episodic_memories_user_cast_idx ON public.episodic_memories (user_id, cast_id, created_at DESC);
CREATE INDEX IF NOT EXISTS coupon_redemptions_coupon_idx ON public.coupon_redemptions (coupon_code);
CREATE INDEX IF NOT EXISTS entitlement_grants_user_expires_idx ON public.entitlement_grants (user_id, expires_at);
CREATE INDEX IF NOT EXISTS redemption_abuse_hashes_coupon_idx ON public.redemption_abuse_hashes (coupon_code);
CREATE INDEX IF NOT EXISTS voice_call_leases_user_status_idx ON public.voice_call_leases (user_id, status);
CREATE INDEX IF NOT EXISTS voice_call_leases_active_expiry_idx ON public.voice_call_leases (expires_at) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS payment_webhook_events_received_idx ON public.payment_webhook_events (received_at);
CREATE INDEX IF NOT EXISTS ops_audit_logs_created_idx ON public.ops_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS ops_audit_logs_agent_created_idx ON public.ops_audit_logs (agent_id, created_at DESC);
CREATE INDEX IF NOT EXISTS profiles_paid_expiry_idx ON public.profiles (membership_expires_at) WHERE membership_tier <> 'free';
CREATE INDEX IF NOT EXISTS waitlist_leads_created_idx ON public.waitlist_leads (created_at);

-- =============================================================================
-- 9. MINIMAL EXPLICIT GRANTS (everything else stays revoked from anon / authenticated)
-- =============================================================================
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE (nickname) ON public.profiles TO authenticated;
GRANT SELECT, DELETE ON public.chat_threads TO authenticated;
GRANT SELECT, DELETE ON public.chat_messages TO authenticated;
GRANT SELECT, DELETE ON public.episodic_memories TO authenticated;
GRANT SELECT ON public.coupon_redemptions TO authenticated;
GRANT SELECT ON public.voice_call_quotas TO authenticated;
GRANT SELECT ON public.entitlement_grants TO authenticated;
-- anon: no table privileges at all. coupons / waitlist_leads / ops_audit_logs / finops_daily_spend /
-- payment_webhook_events / redemption_abuse_hashes / voice_call_leases: service_role only.

-- service_role (server Edge Functions): explicit grants for tables created here.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.entitlement_grants TO service_role;
GRANT SELECT, INSERT, DELETE ON public.redemption_abuse_hashes TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.finops_daily_spend TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.payment_webhook_events TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.voice_call_leases TO service_role;
-- Audit log is append-only even for service_role.
REVOKE UPDATE, DELETE, TRUNCATE ON public.ops_audit_logs FROM service_role;
GRANT SELECT, INSERT ON public.ops_audit_logs TO service_role;

COMMIT;
