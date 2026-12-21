/**
 * GOOD LUCK UNIVERSE — Stage 2/3 Typed Supabase Client Singleton (IMP-01)
 *
 * Initializes cleanly ONLY when BOTH `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
 * are present. In zero-cost static prototype mode (env unset), `getSupabaseClient()`
 * returns `null` with zero network traffic and zero runtime crash.
 *
 * SECURITY:
 *  - Only public `VITE_SUPABASE_ANON_KEY` is ever referenced here.
 *  - `SUPABASE_SERVICE_ROLE_KEY` must NEVER exist in browser-bundled code.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type MembershipTier = 'free' | 'lite' | 'premium' | 'vip';
export type BenefitType = 'vip_exclusive_30d' | 'discount_50pct' | 'voice_letter_1';
export type AutonomyLevel = 'L1' | 'L2' | 'L3';
export type OpsAuditStatus = 'ok' | 'warn' | 'blocked' | 'pending_approval';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          nickname: string;
          membership_tier: MembershipTier;
          membership_expires_at: string | null;
          birth_year: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          nickname?: string;
          membership_tier?: MembershipTier;
          membership_expires_at?: string | null;
          birth_year?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          nickname?: string;
        };
        Relationships: [];
      };
      chat_threads: {
        Row: {
          id: string;
          user_id: string;
          cast_id: string;
          role_idx: number;
          bond_score: number;
          last_message_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          cast_id: string;
          role_idx?: number;
          bond_score?: number;
          last_message_at?: string;
        };
        Update: {
          bond_score?: number;
          last_message_at?: string;
        };
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          thread_id: string;
          user_id: string;
          role: 'user' | 'ai' | 'scene-bridge';
          content: string;
          badge: 'only-to-me' | 'special-voice' | 'memory' | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          user_id: string;
          role: 'user' | 'ai' | 'scene-bridge';
          content: string;
          badge?: 'only-to-me' | 'special-voice' | 'memory' | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      episodic_memories: {
        Row: {
          id: string;
          user_id: string;
          cast_id: string;
          topic_label: string;
          sanitized_summary: string;
          followed_up: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          cast_id: string;
          topic_label: string;
          sanitized_summary: string;
          followed_up?: boolean;
          created_at?: string;
        };
        Update: {
          followed_up?: boolean;
        };
        Relationships: [];
      };
      coupon_redemptions: {
        Row: {
          id: string;
          user_id: string;
          coupon_code: string;
          redeemed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          coupon_code: string;
          redeemed_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      entitlement_grants: {
        Row: {
          id: string;
          user_id: string;
          source: 'coupon' | 'payment' | 'admin';
          source_ref: string;
          benefit_type: BenefitType;
          granted_tier: MembershipTier | null;
          starts_at: string;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          source: 'coupon' | 'payment' | 'admin';
          source_ref: string;
          benefit_type: BenefitType;
          granted_tier?: MembershipTier | null;
          starts_at?: string;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      voice_call_quotas: {
        Row: {
          user_id: string;
          free_seconds_used: number;
          free_seconds_limit: number;
          last_call_at: string | null;
        };
        Insert: {
          user_id: string;
          free_seconds_used?: number;
          free_seconds_limit?: number;
          last_call_at?: string | null;
        };
        Update: {
          free_seconds_used?: number;
          last_call_at?: string | null;
        };
        Relationships: [];
      };
      waitlist_leads: {
        Row: {
          id: string;
          email: string;
          platform: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          platform?: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      ops_audit_logs: {
        Row: {
          id: string;
          agent_id: string;
          autonomy_level: AutonomyLevel;
          action: string;
          status: OpsAuditStatus;
          cost_usd: number;
          metadata: Record<string, unknown>;
          created_at: string;
          chain_seq: number;
          prev_hash: string;
          row_hash: string;
        };
        Insert: {
          id?: string;
          agent_id: string;
          autonomy_level: AutonomyLevel;
          action: string;
          status: OpsAuditStatus;
          cost_usd?: number;
          metadata?: Record<string, unknown>;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
}

function isValidSupabaseUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') return true;
    // Allow local Supabase CLI dev server only on loopback
    if (parsed.protocol === 'http:' && (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Returns normalized `{ url, anonKey }` when both Vite env variables are validly set,
 * or `null` in zero-cost static mode.
 */
export function getSupabaseConfig(): SupabaseEnvConfig | null {
  const rawUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const rawKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!rawUrl || !rawKey || !isValidSupabaseUrl(rawUrl)) {
    return null;
  }
  return { url: rawUrl, anonKey: rawKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

let singletonClient: SupabaseClient<Database> | null = null;
let initializedKey: string | null = null;

/**
 * Returns a typed singleton Supabase client when `VITE_SUPABASE_URL` &
 * `VITE_SUPABASE_ANON_KEY` are configured, or `null` in zero-cost static mode.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  const config = getSupabaseConfig();
  if (!config) return null;

  const cacheKey = `${config.url}|${config.anonKey.slice(0, 12)}`;
  if (singletonClient && initializedKey === cacheKey) {
    return singletonClient;
  }

  try {
    singletonClient = createClient<Database>(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'good-luck-universe-auth',
      },
    });
    initializedKey = cacheKey;
    return singletonClient;
  } catch {
    singletonClient = null;
    initializedKey = null;
    return null;
  }
}

/**
 * Retrieves the currently authenticated user's Supabase JWT access token,
 * or `null` if Supabase is unconfigured or the user is not signed in.
 */
export async function getCurrentSessionToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.access_token) {
      return null;
    }
    return data.session.access_token;
  } catch {
    return null;
  }
}
