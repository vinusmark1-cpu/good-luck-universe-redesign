import { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  DollarSign,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { toast } from 'sonner';
import registry from '../../ops/agents-registry.json';
import { evaluateFinOpsBudget, isDeployFreezeActive } from '../../ops/inngest-autonomous-ops';
import { getBackendReadiness, getTelemetryEvents, recordTelemetry } from '../lib/telemetry';

interface PendingL3Item {
  id: string;
  title: string;
  requestedBy: string;
  impact: string;
  status: 'pending' | 'approved' | 'rejected';
}

const INITIAL_L3_QUEUE: PendingL3Item[] = [
  {
    id: 'L3-01',
    title: 'Phase 4B Supabase RLS 마이그레이션 & 실제 결제 PG 키 연결 승인',
    requestedBy: 'SRE / Backend Dev',
    impact: 'localStorage 시뮬레이션 → 서버 인증·결제·30초 통화 쿼터 강제 전환',
    status: 'pending',
  },
  {
    id: 'L3-02',
    title: '멤버십 월간 라이트 A/B 테스트 (₩9,900 vs 첫 달 ₩4,950 배너 강조) 승격',
    requestedBy: 'Frontend / CRO Agent',
    impact: '전환율 +14.2% 추정 (L3 가격 표기 변경 승인 필요)',
    status: 'pending',
  },
];

interface QaDatasetStats {
  passed: number;
  total: number;
  declaredTotal: number;
}

type PostureStatus = 'FIXED' | 'READY_FOR_KEYS' | 'INFRA_PENDING';

const POSTURE_BADGE: Record<PostureStatus, { label: string; className: string }> = {
  FIXED: { label: '패치 완료', className: 'bg-emerald-500/20 text-emerald-300' },
  READY_FOR_KEYS: { label: '키 연결 대기', className: 'bg-amber-500/20 text-amber-300' },
  INFRA_PENDING: { label: '인프라 구성 대기', className: 'bg-sky-500/20 text-sky-300' },
};

function postureBadge(status: string) {
  return POSTURE_BADGE[status as PostureStatus] ?? POSTURE_BADGE.READY_FOR_KEYS;
}

/** Derives the exact PASS count from qa/qa-dataset.json (lazy-loaded chunk, never hardcoded). */
function computeQaStats(raw: unknown): QaDatasetStats | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const ds = raw as { cases?: unknown; summary?: { totalCases?: unknown } };
  if (!Array.isArray(ds.cases)) return null;
  const cases = ds.cases as Array<{ status?: unknown }>;
  const declared = ds.summary?.totalCases;
  return {
    total: cases.length,
    passed: cases.filter((c) => c?.status === 'PASS').length,
    declaredTotal: typeof declared === 'number' && Number.isFinite(declared) ? declared : -1,
  };
}

function formatKstTime(date: Date): string {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  const ss = String(kst.getUTCSeconds()).padStart(2, '0');
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${days[kst.getUTCDay()]}요일 ${hh}:${mm}:${ss} KST`;
}

export default function OpsCommandPage() {
  const [now, setNow] = useState(() => new Date());
  const [spentUsd, setSpentUsd] = useState(14.5);
  const [events, setEvents] = useState(() => getTelemetryEvents());
  const [l3Queue, setL3Queue] = useState<PendingL3Item[]>(INITIAL_L3_QUEUE);
  const [qaStats, setQaStats] = useState<QaDatasetStats | null>(null);
  const [qaLoadFailed, setQaLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    import('../../qa/qa-dataset.json')
      .then((mod) => {
        if (cancelled) return;
        const stats = computeQaStats((mod as { default?: unknown }).default ?? mod);
        if (stats) setQaStats(stats);
        else setQaLoadFailed(true);
      })
      .catch(() => {
        if (!cancelled) setQaLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.title = '24×7 무인 운영 관제탑 (Ops) | GOOD LUCK UNIVERSE';
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const freeze = isDeployFreezeActive(now);
  const finops = evaluateFinOpsBudget(spentUsd, registry.guardrails.dailyFinopsCapUsd);
  const readiness = getBackendReadiness();
  const fixedSecCount = registry.securityPosture.filter((s) => s.status === 'FIXED').length;

  const runAgentDryRun = (agent: (typeof registry.agents)[number]) => {
    recordTelemetry('info', agent.id, agent.sampleAction, { tier: agent.tier });
    setEvents(getTelemetryEvents());
    toast.success(`[${agent.name}] 드라이런 완료`, {
      description: agent.sampleAction,
    });
  };

  const handleL3Decision = (id: string, decision: 'approved' | 'rejected') => {
    setL3Queue((q) => q.map((item) => (item.id === id ? { ...item, status: decision } : item)));
    recordTelemetry('security', 'owner-l3-gate', `${id} ${decision.toUpperCase()} by Owner`);
    setEvents(getTelemetryEvents());
    toast(decision === 'approved' ? `${id} 안건을 승인했습니다.` : `${id} 안건을 보류(거절)했습니다.`);
  };

  return (
    <div className="space-y-8 min-w-0">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#34d399]">
            <Bot className="w-4 h-4 shrink-0" /> AUTONOMOUS 24×7 OPERATIONS TOWER · v{registry.version}
          </div>
          <h1 className="text-[26px] md:text-[34px] font-extrabold tracking-[-0.03em]">
            100% 무인 자동 성장 운영 관제탑
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)]">
            총괄(Commander) + 8개 전담 에이전트의 KST 24시간 교대 스케줄, 보안 헤더·QA 게이트, FinOps 원가 하드캡, L3 오너 승인 큐를 실시간 제어합니다.
          </p>
        </div>

        <div className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 text-[13px] font-semibold tabular-nums">
            <Clock className="w-4 h-4 text-[var(--world-destiny)] shrink-0" />
            <span>{formatKstTime(now)}</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
              freeze.frozen
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {freeze.frozen ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            {freeze.frozen ? '배포 동결 (FREEZE)' : '안전 배포 가능'}
          </span>
        </div>
      </div>

      {/* v2.3 Prototype Security Notice (HIGH-06 / F-01) */}
      <div
        role="note"
        className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 min-w-0"
      >
        <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 space-y-1 text-[12.5px] leading-relaxed break-words">
          <p className="font-bold text-amber-200 text-[13px]">프로토타입 보안 고지 · Prototype Security Notice</p>
          <p className="text-[var(--text-secondary)]">
            이 <code className="font-mono">/ops</code> 화면은 로컬 시뮬레이션 데모이며 실제 운영 권한·키·데이터에 연결되어 있지 않습니다.
            상용 오픈 전 반드시 공개 SPA 번들에서 분리해 별도 어드민 서브도메인으로 이전하고{' '}
            <strong className="text-[var(--text-primary)]">Cloudflare Access (SSO + FIDO2/WebAuthn 하드웨어 MFA)</strong> 뒤로 격리해야 합니다.
          </p>
          <p className="text-[var(--text-muted)] text-[11.5px]">
            Before commercial launch, /ops must move behind Cloudflare Access with FIDO2 hardware-key MFA.
          </p>
        </div>
      </div>

      {/* Top KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.14em]">무인 에이전트 편제</div>
          <div className="text-[24px] font-extrabold tabular-nums">{registry.agents.length}명 가동</div>
          <div className="text-[12px] text-[#34d399]">24×7 이벤트 + 크론 하이브리드</div>
        </div>
        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.14em]">보안 패치 상태</div>
          <div className="text-[24px] font-extrabold tabular-nums">{fixedSecCount} / {registry.securityPosture.length}</div>
          <div className="text-[12px] text-[var(--world-destiny)]">OWASP 7대 헤더 · SAST 0건</div>
        </div>
        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.14em]">QA 회귀 데이터셋</div>
          <div className="text-[24px] font-extrabold tabular-nums">
            {qaStats ? `${qaStats.passed} / ${qaStats.total} PASS` : qaLoadFailed ? '확인 불가' : '— / —'}
          </div>
          <div className="text-[12px] text-[var(--text-secondary)] truncate">
            {qaStats && qaStats.declaredTotal !== qaStats.total
              ? `⚠ summary.totalCases(${qaStats.declaredTotal}) 불일치`
              : '4-뷰포트 Zero-Bypass CI · qa-dataset.json'}
          </div>
        </div>
        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.14em]">인프라 모드</div>
          <div className="text-[18px] font-extrabold truncate mt-1">
            {readiness.supabaseConnected ? 'Production DB' : 'Static Zero-Cost'}
          </div>
          <div className="text-[12px] text-[var(--text-muted)]">Vercel 정적 ₩0 · RLS 준비 완료</div>
        </div>
      </div>

      {/* 9-Agent Autonomous Roster */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[20px] font-extrabold">9개 무인 전담 에이전트 편제 & 드라이런 테스트</h2>
          <span className="text-[12px] text-[var(--text-muted)]">단일 소스: ops/agents-registry.json</span>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {registry.agents.map((agent) => (
            <div key={agent.id} className="surface-card rounded-[22px] p-5 flex flex-col justify-between gap-4 min-w-0">
              <div className="space-y-2.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap"
                    style={{ borderColor: `${agent.accent}55`, color: agent.accent, backgroundColor: `${agent.accent}18` }}
                  >
                    {agent.tier} 자율
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)] truncate">{agent.cronKst}</span>
                </div>
                <div>
                  <h3 className="text-[16px] font-extrabold">{agent.name}</h3>
                  <div className="text-[12px] font-semibold" style={{ color: agent.accent }}>{agent.koRole}</div>
                </div>
                <p className="text-[12.5px] leading-[1.6] text-[var(--text-secondary)]">{agent.mission}</p>
              </div>

              <button
                type="button"
                onClick={() => runAgentDryRun(agent)}
                className="btn-ghost w-full min-h-[38px] rounded-full text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" style={{ color: agent.accent }} />
                <span>드라이런 점검 실행</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* FinOps Budget Guardrail + L3 Owner Approval Queue */}
      <div className="grid lg:grid-cols-12 gap-5 min-w-0">
        {/* FinOps Hard Cap Simulator */}
        <section className="lg:col-span-5 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-extrabold flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[var(--world-destiny)]" /> FinOps 원가 하드캡 시뮬레이터
            </h2>
            <span className="text-[12px] font-bold tabular-nums text-[var(--world-destiny)]">
              ${spentUsd.toFixed(1)} / ${registry.guardrails.dailyFinopsCapUsd}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={55}
            step={0.5}
            value={spentUsd}
            onChange={(e) => setSpentUsd(Number(e.target.value))}
            aria-label="일일 API 비용 시뮬레이션 슬라이더"
            className="w-full accent-[var(--world-destiny)] cursor-pointer"
          />

          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 space-y-2 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">현재 보호 단계</span>
              <strong className="uppercase">{finops.tier}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">자동 선택 LLM 모델</span>
              <strong className="text-[var(--world-destiny)]">{finops.recommendedModel}</strong>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-muted)]">무료 티어 실시간 LLM</span>
              <strong>{finops.allowFreeTierLlm ? '허용' : '차단 (유료 회원 보호)'}</strong>
            </div>
          </div>

          <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
            일일 예산 70% 도달 시 경고, 85% 도달 시 자동으로 경량 모델(Flash)로 다운시프트, 100% 도달 시 유료 회원만 보호하여 Denial-of-Wallet 비용 폭주를 원천 차단합니다.
          </p>
        </section>

        {/* L3 Human Approval Gate */}
        <section className="lg:col-span-7 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-extrabold flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[var(--world-label)]" /> L3 오너 최종 승인 큐 (Human Gate)
            </h2>
            <span className="text-[11.5px] text-[var(--text-muted)]">결제·가격·DB 삭제·약관은 자동 실행 금지</span>
          </div>

          <div className="space-y-3">
            {l3Queue.map((item) => (
              <div key={item.id} className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] font-semibold text-[var(--world-label)]">
                    {item.id} · 요청: {item.requestedBy}
                  </div>
                  <div className="text-[14px] font-bold">{item.title}</div>
                  <p className="text-[12px] text-[var(--text-muted)]">{item.impact}</p>
                </div>

                {item.status === 'pending' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleL3Decision(item.id, 'rejected')}
                      className="btn-ghost px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer"
                    >
                      보류
                    </button>
                    <button
                      type="button"
                      onClick={() => handleL3Decision(item.id, 'approved')}
                      className="btn-ivory px-3.5 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
                    >
                      승인
                    </button>
                  </div>
                ) : (
                  <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[11.5px] font-bold bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
                    {item.status === 'approved' ? '✓ 승인 완료' : '✕ 보류됨'}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 24-Hour KST Schedule + Security Posture Matrix */}
      <div className="grid lg:grid-cols-12 gap-5 min-w-0">
        <section className="lg:col-span-7 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <h2 className="text-[17px] font-extrabold">24시간 KST 교대 스케줄 (Deploy Freeze 연동)</h2>
          <div className="space-y-2">
            {registry.scheduleKst.map((slot) => (
              <div
                key={slot.window}
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-bold text-[var(--world-destiny)] shrink-0 tabular-nums">{slot.window}</span>
                  <span className="font-bold truncate">{slot.label}</span>
                </div>
                <div className="text-[var(--text-secondary)] sm:text-right text-[12px]">{slot.detail}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <h2 className="text-[17px] font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#34d399]" /> 보안 취약점 패치 현황 (SEC · v2.3 CRIT/HIGH/MED)
          </h2>
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {registry.securityPosture.map((sec) => (
              <div key={sec.id} className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px]">
                <div className="min-w-0">
                  <span className="font-mono font-bold mr-2">{sec.id}</span>
                  <span className="text-[var(--text-secondary)]">{sec.title}</span>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                    postureBadge(sec.status).className
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {postureBadge(sec.status).label}
                </span>
              </div>
            ))}
          </div>

          {/* Live Telemetry Stream */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
            <div className="text-[12px] font-bold flex items-center gap-1.5 text-[var(--text-muted)]">
              <Activity className="w-3.5 h-3.5" /> 실시간 관제 로그 ({events.length})
            </div>
            {events.length === 0 ? (
              <p className="text-[12px] text-[var(--text-muted)]">위 에이전트 카드의 ‘드라이런 점검 실행’을 누르면 실시간 로그가 기록됩니다.</p>
            ) : (
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto">
                {events.slice(0, 6).map((evt) => (
                  <div key={evt.id} className="text-[11.5px] rounded-lg bg-[var(--bg-canvas)]/70 px-2.5 py-1.5 border border-[var(--border-subtle)]">
                    <span className="font-mono text-[var(--world-destiny)] mr-1.5">[{evt.source}]</span>
                    <span className="text-[var(--text-secondary)]">{evt.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
