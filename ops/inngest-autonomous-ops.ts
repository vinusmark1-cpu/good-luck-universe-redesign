/**
 * GOOD LUCK UNIVERSE — Stage 4 Production Inngest 24x7 Autonomous Ops Engine
 *
 * Wire into an Inngest endpoint (`/api/inngest` on Supabase Edge / Node worker)
 * when deploying Stage 2 backend keys. All schedules use KST (Asia/Seoul) semantics
 * and enforce Deploy Freeze (21:00–01:00 KST & Weekends) + FinOps Hard Caps.
 */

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
 * Deploy Freeze Guardrail: blocks non-emergency deployments during KST 21:00–01:00
 * and Friday 17:30 through Sunday 23:59 KST.
 */
export function isDeployFreezeActive(now: Date = new Date()): { frozen: boolean; reason: string } {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const hour = kst.getUTCHours();
  const minute = kst.getUTCMinutes();
  const day = kst.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat

  if (day === 6 || day === 0 || (day === 5 && (hour > 17 || (hour === 17 && minute >= 30)))) {
    return { frozen: true, reason: '주말 고트래픽 배포 동결 구간 (금 17:30 ~ 일 24:00 KST)' };
  }
  if (hour >= 21 || hour < 1) {
    return { frozen: true, reason: '야간 핵심 피크타임 배포 동결 구간 (21:00 ~ 01:00 KST)' };
  }
  return { frozen: false, reason: '안전 배포 허용 구간 (QA 100% PASS 시 카나리 배포 가능)' };
}

/**
 * FinOps Denial-of-Wallet Hard Cap Evaluator
 */
export function evaluateFinOpsBudget(spentUsd: number, dailyCapUsd = 50): FinOpsDecision {
  const ratio = dailyCapUsd > 0 ? (spentUsd / dailyCapUsd) * 100 : 100;
  if (ratio >= 100) {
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
    cron: 'TZ=Asia/Seoul 0 3 * * *',
    agents: ['sre-dev', 'frontend-cro', 'qa-gatekeeper'],
    autonomy: 'L1' as const,
    description: 'Execute qa/qa-dataset.json 4-viewport gate and auto-promote passing patch PRs',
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
