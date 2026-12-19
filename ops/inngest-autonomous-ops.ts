/**
 * GOOD LUCK UNIVERSE — Stage 4 Production Inngest 24x7 Autonomous Ops Engine
 *
 * Wire into an Inngest endpoint (`/api/inngest` on Supabase Edge / Node worker)
 * when deploying Stage 2 backend keys. All schedules use KST (Asia/Seoul) semantics
 * and enforce Deploy Freeze (21:00–01:00 KST & Fri 17:30 → Sun 24:00 KST) + FinOps Hard Caps.
 * v2.3: every guardrail evaluator FAILS CLOSED on invalid input.
 */
import registry from './agents-registry.json';

export interface OpsEventPayload {
  agentId: string;
  autonomyLevel: 'L1' | 'L2' | 'L3';
  timestampIso: string;
  summary: string;
  costUsd?: number;
}

export interface FinOpsDecision {
  tier: 'normal' | 'warn' | 'downshift_flash' | 'paid_only_lock';
  recommendedModel: 'pro' | 'flash' | 'cached_only';
  allowFreeTierLlm: boolean;
}

/**
 * Deploy freeze configuration — single source of truth is `ops/agents-registry.json`
 * (`guardrails.deployFreezeHoursKst`, `guardrails.fridayFreezeStartKst`, `guardrails.weekendDeployFreeze`).
 * `scripts/check-freeze.mjs` implements the identical rule for GitHub Actions.
 */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function parseHhMmToMinutes(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function readFreezeConfig(): { nightlyHours: number[]; fridayStartMinutes: number; weekend: boolean } | null {
  const g = (registry as { guardrails?: Record<string, unknown> }).guardrails;
  if (!g) return null;
  const hours = g.deployFreezeHoursKst;
  const fridayStartMinutes = parseHhMmToMinutes(g.fridayFreezeStartKst);
  if (
    !Array.isArray(hours) ||
    !hours.every((h) => typeof h === 'number' && Number.isInteger(h) && h >= 0 && h <= 23) ||
    fridayStartMinutes === null ||
    typeof g.weekendDeployFreeze !== 'boolean'
  ) {
    return null;
  }
  return { nightlyHours: hours as number[], fridayStartMinutes, weekend: g.weekendDeployFreeze };
}

/**
 * Deploy Freeze Guardrail: blocks non-emergency deployments during KST 21:00–01:00
 * and Friday 17:30 through Sunday 23:59 KST.
 * v2.3: FAILS CLOSED (`frozen: true`) on an invalid Date or invalid registry config.
 */
export function isDeployFreezeActive(now: Date = new Date()): { frozen: boolean; reason: string } {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    return { frozen: true, reason: '시각 입력 오류 — 안전을 위해 배포 동결 (Fail-Closed)' };
  }
  const cfg = readFreezeConfig();
  if (!cfg) {
    return { frozen: true, reason: '배포 동결 설정 오류 — 안전을 위해 배포 동결 (Fail-Closed)' };
  }
  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const hour = kst.getUTCHours();
  const minuteOfDay = hour * 60 + kst.getUTCMinutes();
  const day = kst.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat

  if (cfg.weekend && (day === 6 || day === 0 || (day === 5 && minuteOfDay >= cfg.fridayStartMinutes))) {
    return { frozen: true, reason: '주말 고트래픽 배포 동결 구간 (금 17:30 ~ 일 24:00 KST)' };
  }
  if (cfg.nightlyHours.includes(hour)) {
    return { frozen: true, reason: '야간 핵심 피크타임 배포 동결 구간 (21:00 ~ 01:00 KST)' };
  }
  return { frozen: false, reason: '안전 배포 허용 구간 (QA 100% PASS 시 카나리 배포 가능)' };
}

/**
 * FinOps Denial-of-Wallet Hard Cap Evaluator
 * v2.3 (CRIT-03): FAILS CLOSED to `paid_only_lock` on NaN / Infinity / negative spend
 * or a non-positive / non-finite cap. Crisis-support deterministic replies are never gated by this.
 */
export function evaluateFinOpsBudget(spentUsd: number, dailyCapUsd = 50): FinOpsDecision {
  if (
    typeof spentUsd !== 'number' ||
    typeof dailyCapUsd !== 'number' ||
    !Number.isFinite(spentUsd) ||
    spentUsd < 0 ||
    !Number.isFinite(dailyCapUsd) ||
    dailyCapUsd <= 0
  ) {
    return { tier: 'paid_only_lock', recommendedModel: 'cached_only', allowFreeTierLlm: false };
  }
  const ratio = (spentUsd / dailyCapUsd) * 100;
  if (!Number.isFinite(ratio) || ratio >= 100) {
    return { tier: 'paid_only_lock', recommendedModel: 'cached_only', allowFreeTierLlm: false };
  }
  if (ratio >= 85) {
    return { tier: 'downshift_flash', recommendedModel: 'flash', allowFreeTierLlm: true };
  }
  if (ratio >= 70) {
    return { tier: 'warn', recommendedModel: 'pro', allowFreeTierLlm: true };
  }
  return { tier: 'normal', recommendedModel: 'pro', allowFreeTierLlm: true };
}

/**
 * Declarative 24x7 Inngest Function Registry (Ready for `inngest.createFunction`)
 */
export const AUTONOMOUS_WORKFLOW_DEFINITIONS = [
  {
    id: 'midnight-ritual-refresh',
    cron: 'TZ=Asia/Seoul 0 0 * * *',
    agents: ['content-lore', 'sre-dev'],
    autonomy: 'L1' as const,
    description: 'Rotate daily tarot seed, unlock fresh 24h Moments, verify DB backup snapshot',
  },
  {
    id: 'nightly-secops-scan',
    cron: 'TZ=Asia/Seoul 0 2 * * *',
    agents: ['secops', 'sre-dev'],
    autonomy: 'L1' as const,
    description: 'Run npm audit, secret scan, OWASP header check, and CSP violation triage',
  },
  {
    id: 'nightly-patch-qa-canary',
    // Weekdays only — never auto-promote inside the weekend deploy freeze (HIGH-02).
    cron: 'TZ=Asia/Seoul 0 3 * * 1-5',
    agents: ['sre-dev', 'frontend-cro', 'qa-gatekeeper'],
    autonomy: 'L1' as const,
    description: 'Execute qa/qa-dataset.json 4-viewport gate and auto-promote passing patch PRs (re-checks isDeployFreezeActive before promotion)',
  },
  {
    id: 'morning-finops-seo-publish',
    cron: 'TZ=Asia/Seoul 0 6 * * *',
    agents: ['analytics-finops', 'growth-seo'],
    autonomy: 'L1' as const,
    description: 'Compute previous-day ARPU vs COGS and publish 1 trend-aligned SEO article',
  },
  {
    id: 'morning-proactive-dm-wave',
    cron: 'TZ=Asia/Seoul 0 8 * * *',
    agents: ['cs-retention'],
    autonomy: 'L1' as const,
    description: 'Dispatch opt-in 08:00 KST cast morning greeting pushes (rate-capped per user)',
  },
  {
    id: 'cs-to-backlog-triage',
    cron: 'TZ=Asia/Seoul 0 10 * * *',
    agents: ['cs-retention', 'commander'],
    autonomy: 'L2' as const,
    description: 'Cluster top-5 CS pain points into prioritized GitHub engineering tickets',
  },
  {
    id: 'afternoon-cro-sprint',
    cron: 'TZ=Asia/Seoul 0 15 * * 1-5',
    agents: ['frontend-cro', 'content-lore', 'qa-gatekeeper'],
    autonomy: 'L1' as const,
    description: 'Ship pre-peak UX/CRO improvements before 17:30 KST deployment cutoff',
  },
  {
    id: 'evening-dormant-retention',
    cron: 'TZ=Asia/Seoul 30 18 * * *',
    agents: ['cs-retention', 'analytics-finops'],
    autonomy: 'L1' as const,
    description: 'Verify evening LLM/TTS budget headroom and nudge 48h dormant users',
  },
  {
    id: 'daily-owner-briefing',
    cron: 'TZ=Asia/Seoul 30 23 * * *',
    agents: ['commander', 'analytics-finops'],
    autonomy: 'L2' as const,
    description: 'Send 1-page daily executive summary + L3 human-approval queue to Slack/Email',
  },
  {
    id: 'event-error-spike-rollback',
    event: 'sre/error-rate.exceeded',
    agents: ['sre-dev', 'commander'],
    autonomy: 'L1' as const,
    description: 'Trigger Vercel instant rollback within 3 minutes when 5xx rate exceeds 1%',
  },
] as const;
