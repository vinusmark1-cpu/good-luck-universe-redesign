-- =============================================================================
-- GOOD LUCK UNIVERSE — Stage 2 Production PostgreSQL / Supabase Schema + RLS
-- Addresses SEC-02 (Server-Enforced Entitlements, Coupons, 30s Voice Quota)
-- and SEC-03 (Strict Tenant-Scoped Episodic Memory & Cascade Delete for PIPA)
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
-- Enable pgvector when deploying on Supabase / Postgres with vector extension:
-- CREATE EXTENSION IF NOT EXISTS "vector";

-- 1. User Profiles & Entitlement Tier
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nickname TEXT NOT NULL DEFAULT '여행자' CHECK (char_length(nickname) BETWEEN 1 AND 16),
  membership_tier TEXT NOT NULL DEFAULT 'free' CHECK (membership_tier IN ('free', 'lite', 'premium', 'vip')),
  membership_expires_at TIMESTAMPTZ,
  birth_year SMALLINT CHECK (birth_year IS NULL OR birth_year BETWEEN 1920 AND 2020),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Chat Threads & Messages (Strict User Isolation)
CREATE TABLE IF NOT EXISTS public.chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cast_id TEXT NOT NULL,
  role_idx SMALLINT NOT NULL DEFAULT 0 CHECK (role_idx BETWEEN 0 AND 7),
  bond_score INTEGER NOT NULL DEFAULT 0 CHECK (bond_score >= 0),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, cast_id, role_idx)
);

CREATE TABLE IF NOT EXISTS public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'ai', 'scene-bridge')),
  content TEXT NOT NULL CHECK (char_length(content) <= 2000),
  badge TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Episodic Memories (SEC-03: Strict user_id tenant scoping + structured fact storage)
CREATE TABLE IF NOT EXISTS public.episodic_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  cast_id TEXT NOT NULL,
  topic_label TEXT NOT NULL CHECK (char_length(topic_label) <= 48),
  sanitized_summary TEXT NOT NULL CHECK (char_length(sanitized_summary) <= 200),
  followed_up BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Server-Enforced Coupons & Redemptions (SEC-02: Zero client trust)
CREATE TABLE IF NOT EXISTS public.coupons (
  code TEXT PRIMARY KEY,
  benefit_type TEXT NOT NULL CHECK (benefit_type IN ('vip_exclusive_30d', 'discount_50pct', 'voice_letter_1')),
  valid_from TIMESTAMPTZ NOT NULL,
  valid_until TIMESTAMPTZ NOT NULL,
  max_redemptions INTEGER NOT NULL DEFAULT 10000,
  redeemed_count INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  coupon_code TEXT NOT NULL REFERENCES public.coupons(code),
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, coupon_code)
);

-- 5. Server-Enforced 30-Second Voice Call Free Trial Quota (SEC-02 & SEC-03)
CREATE TABLE IF NOT EXISTS public.voice_call_quotas (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  free_seconds_used INTEGER NOT NULL DEFAULT 0 CHECK (free_seconds_used >= 0),
  free_seconds_limit INTEGER NOT NULL DEFAULT 30,
  last_call_at TIMESTAMPTZ
);

-- 6. Waitlist Leads (Persists mobile app pre-registration emails cleanly)
CREATE TABLE IF NOT EXISTS public.waitlist_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE CHECK (position('@' in email) > 1),
  platform TEXT NOT NULL DEFAULT 'mobile_app',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Autonomous 24x7 Ops Audit & FinOps Usage Log (Stage 4)
CREATE TABLE IF NOT EXISTS public.ops_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  autonomy_level TEXT NOT NULL CHECK (autonomy_level IN ('L1', 'L2', 'L3')),
  action TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('ok', 'warn', 'blocked', 'pending_approval')),
  cost_usd NUMERIC(10, 4) NOT NULL DEFAULT 0,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES — Deny-by-Default Tenant Isolation
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.episodic_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_call_quotas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ops_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_own_read" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_own_update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "threads_own_all" ON public.chat_threads FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "messages_own_all" ON public.chat_messages FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "memories_own_all" ON public.episodic_memories FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "redemptions_own_read" ON public.coupon_redemptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "voice_quota_own_read" ON public.voice_call_quotas FOR SELECT USING (auth.uid() = user_id);

-- Coupons & ops_audit_logs are service-role-only for mutation (no anon/user write policies)

-- =============================================================================
-- SERVER-SIDE RPCs (Atomic Redemption & Voice Quota Enforcement)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.redeem_coupon_safe(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_coupon public.coupons%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'AUTH_REQUIRED');
  END IF;

  SELECT * INTO v_coupon FROM public.coupons WHERE code = p_code FOR UPDATE;
  IF NOT FOUND OR NOT v_coupon.active THEN
    RETURN jsonb_build_object('ok', false, 'error', 'INVALID_COUPON');
  END IF;

  IF now() < v_coupon.valid_from OR now() > v_coupon.valid_until THEN
    RETURN jsonb_build_object('ok', false, 'error', 'COUPON_EXPIRED');
  END IF;

  IF v_coupon.redeemed_count >= v_coupon.max_redemptions THEN
    RETURN jsonb_build_object('ok', false, 'error', 'COUPON_EXHAUSTED');
  END IF;

  INSERT INTO public.coupon_redemptions(user_id, coupon_code) VALUES (v_uid, p_code);
  UPDATE public.coupons SET redeemed_count = redeemed_count + 1 WHERE code = p_code;

  RETURN jsonb_build_object('ok', true, 'benefit', v_coupon.benefit_type);
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('ok', false, 'error', 'ALREADY_REDEEMED');
END;
$$;
