import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  DollarSign,
  Download,
  ExternalLink,
  Flag,
  GitBranch,
  Lock,
  PauseCircle,
  Play,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Unlock,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import registry from '../../ops/agents-registry.json';
import { evaluateFinOpsBudget, isDeployFreezeActive } from '../../ops/inngest-autonomous-ops';
import { getBackendReadiness, getTelemetryEvents, recordTelemetry } from '../lib/telemetry';
import {
  AgentDailyStatus,
  ConfirmCategory,
  ConfirmDecision,
  ConfirmItem,
  ConfirmSeverity,
  getTodayKstKey,
  MORNING_ROUTINE_STEPS,
  useOpsReviewStore,
} from '../store/useOpsReviewStore';

const GITHUB_REPO_ACTIONS_URL = 'https://github.com/vinusmark1-cpu/good-luck-universe-redesign/actions';
const GITHUB_RUNS_API_URL =
  'https://api.github.com/repos/vinusmark1-cpu/good-luck-universe-redesign/actions/runs?per_page=8';
const GITHUB_URL_PREFIX = 'https://github.com/vinusmark1-cpu/good-luck-universe-redesign/';

interface QaDatasetStats {
  passed: number;
  total: number;
  declaredTotal: number;
}

interface GithubWorkflowRun {
  id: number;
  name: string;
  status: string;
  conclusion: string | null;
  createdAt: string;
  event: string;
  htmlUrl: string;
}

type PostureStatus = 'FIXED' | 'READY_FOR_KEYS' | 'INFRA_PENDING';
type InboxFilter = 'all' | 'pending' | 'confirmed' | 'held' | 'done';

const POSTURE_BADGE: Record<PostureStatus, { label: string; className: string }> = {
  FIXED: { label: '패치 완료', className: 'bg-emerald-500/20 text-emerald-300' },
  READY_FOR_KEYS: { label: '키 연결 대기', className: 'bg-amber-500/20 text-amber-300' },
  INFRA_PENDING: { label: '인프라 구성 대기', className: 'bg-sky-500/20 text-sky-300' },
};

const SEVERITY_STYLE: Record<ConfirmSeverity, { label: string; className: string }> = {
  critical: { label: 'CRITICAL', className: 'bg-rose-500/20 text-rose-300 border border-rose-500/40' },
  high: { label: 'HIGH', className: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' },
  medium: { label: 'MEDIUM', className: 'bg-sky-500/20 text-sky-300 border border-sky-500/40' },
  low: { label: 'LOW', className: 'bg-zinc-500/20 text-zinc-300 border border-zinc-500/40' },
};

const CATEGORY_LABEL: Record<ConfirmCategory, string> = {
  security: '보안',
  infra: '인프라/DB',
  cro: '전환/CRO',
  performance: '성능',
  i18n: '다국어',
  ops: '운영',
  bug: '버그',
};

const DECISION_BADGE: Record<ConfirmDecision, { label: string; className: string }> = {
  pending: { label: '컨펌 대기', className: 'bg-amber-500/15 text-amber-300 border border-amber-500/35' },
  confirmed: { label: '✓ 컨펌 완료', className: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' },
  held: { label: '⏸ 보류됨', className: 'bg-zinc-500/20 text-zinc-300 border border-zinc-500/35' },
  done: { label: '실행 완료', className: 'bg-sky-500/20 text-sky-300 border border-sky-500/40' },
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

function formatIsoToKstShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const mo = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const da = String(kst.getUTCDate()).padStart(2, '0');
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  return `${mo}/${da} ${hh}:${mm} KST`;
}

function parseGithubRuns(raw: unknown): GithubWorkflowRun[] {
  if (typeof raw !== 'object' || raw === null) return [];
  const list = (raw as { workflow_runs?: unknown }).workflow_runs;
  if (!Array.isArray(list)) return [];
  const runs: GithubWorkflowRun[] = [];
  for (const item of list.slice(0, 8)) {
    if (typeof item !== 'object' || item === null) continue;
    const r = item as Record<string, unknown>;
    const id = typeof r.id === 'number' && Number.isFinite(r.id) ? r.id : runs.length + 1;
    const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim().slice(0, 80) : 'Autonomous Workflow';
    const status = typeof r.status === 'string' ? r.status : 'unknown';
    const conclusion = typeof r.conclusion === 'string' ? r.conclusion : null;
    const createdAt = typeof r.created_at === 'string' ? r.created_at : '';
    const event = typeof r.event === 'string' ? r.event : 'schedule';
    const rawUrl = typeof r.html_url === 'string' ? r.html_url : '';
    const htmlUrl = rawUrl.startsWith(GITHUB_URL_PREFIX) ? rawUrl : GITHUB_REPO_ACTIONS_URL;
    runs.push({ id, name, status, conclusion, createdAt, event, htmlUrl });
  }
  return runs;
}

function runStatusBadge(run: GithubWorkflowRun): { label: string; className: string } {
  if (run.status !== 'completed') {
    return { label: '실행중', className: 'bg-sky-500/20 text-sky-300 border border-sky-500/40' };
  }
  if (run.conclusion === 'success') {
    return { label: '성공', className: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' };
  }
  if (run.conclusion === 'failure' || run.conclusion === 'timed_out') {
    return { label: '실패', className: 'bg-rose-500/20 text-rose-300 border border-rose-500/40' };
  }
  return { label: run.conclusion ?? '종료', className: 'bg-amber-500/20 text-amber-300 border border-amber-500/40' };
}

function buildExecutionMarkdown(
  todayKst: string,
  morningDoneCount: number,
  verifiedAgentCount: number,
  confirmedItems: ConfirmItem[],
  agentNameMap: Map<string, string>
): string {
  const lines: string[] = [
    `# GOOD LUCK UNIVERSE · 대표 컨펌 작업 실행 지시서 (${todayKst} KST)`,
    '',
    `- 오전 3분 점검 상태: ${morningDoneCount}/6 완료 · 9개 에이전트 확인 ${verifiedAgentCount}/9`,
    `- 컨펌 완료 작업 수: ${confirmedItems.length}건`,
    `- 실행 원칙: QA 4-뷰포트(360/390/1024/1440) 100% PASS · 배포 동결 구간(21:00–01:00 및 금 17:30~일 24:00 KST) 준수`,
    '',
    '## 컨펌된 개선 작업 목록',
    '',
  ];

  confirmedItems.forEach((item, idx) => {
    const agentLabel = agentNameMap.get(item.agentId) ?? item.agentId;
    lines.push(`### ${idx + 1}. [${item.id}] ${item.title}`);
    lines.push(`- **담당 에이전트**: ${agentLabel} (\`${item.agentId}\`)`);
    lines.push(`- **분류 / 우선순위**: ${CATEGORY_LABEL[item.category]} / ${item.severity.toUpperCase()}`);
    lines.push(`- **현황 / 증상**: ${item.symptom}`);
    lines.push(`- **제안 개선안**: ${item.proposedFix}`);
    lines.push(`- **기대 효과**: ${item.impact}`);
    if (item.ownerMemo.trim()) {
      lines.push(`- **대표 수정 지시 / 메모**: ${item.ownerMemo.trim()}`);
    }
    lines.push('');
  });

  return lines.join('\n');
}

export default function OpsCommandPage() {
  const [now, setNow] = useState(() => new Date());
  const [spentUsd, setSpentUsd] = useState(14.5);
  const [events, setEvents] = useState(() => getTelemetryEvents());
  const [qaStats, setQaStats] = useState<QaDatasetStats | null>(null);
  const [qaLoadFailed, setQaLoadFailed] = useState(false);

  // Live GitHub Actions Feed State
  const [ghRuns, setGhRuns] = useState<GithubWorkflowRun[]>([]);
  const [ghLoading, setGhLoading] = useState(true);
  const [ghError, setGhError] = useState<string | null>(null);
  const ghAbortRef = useRef<AbortController | null>(null);

  // Confirm Inbox UI State
  const [inboxFilter, setInboxFilter] = useState<InboxFilter>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [newAgentId, setNewAgentId] = useState(registry.agents[0]?.id ?? 'commander');
  const [newCategory, setNewCategory] = useState<ConfirmCategory>('ops');
  const [newSeverity, setNewSeverity] = useState<ConfirmSeverity>('medium');
  const [newTitle, setNewTitle] = useState('');
  const [newSymptom, setNewSymptom] = useState('');
  const [newProposedFix, setNewProposedFix] = useState('');
  const [newImpact, setNewImpact] = useState('');

  // Persistent Ops Review Store
  const morningRoutineByDate = useOpsReviewStore((s) => s.morningRoutineByDate);
  const agentChecksByDate = useOpsReviewStore((s) => s.agentChecksByDate);
  const confirmQueue = useOpsReviewStore((s) => s.confirmQueue);
  const toggleMorningStep = useOpsReviewStore((s) => s.toggleMorningStep);
  const setAgentStatus = useOpsReviewStore((s) => s.setAgentStatus);
  const toggleAgentVerified = useOpsReviewStore((s) => s.toggleAgentVerified);
  const verifyAllAgentsToday = useOpsReviewStore((s) => s.verifyAllAgentsToday);
  const setItemDecision = useOpsReviewStore((s) => s.setItemDecision);
  const setItemMemo = useOpsReviewStore((s) => s.setItemMemo);
  const addConfirmItem = useOpsReviewStore((s) => s.addConfirmItem);
  const flagAgentIssue = useOpsReviewStore((s) => s.flagAgentIssue);

  const todayKst = getTodayKstKey(now);
  const todayRoutine = morningRoutineByDate[todayKst] ?? {};
  const todayAgents = agentChecksByDate[todayKst] ?? {};

  const agentNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of registry.agents) m.set(a.id, `${a.name} (${a.koRole})`);
    return m;
  }, []);

  const fetchGithubRuns = useCallback(async (manual = false) => {
    ghAbortRef.current?.abort();
    const controller = new AbortController();
    ghAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 8000);
    setGhLoading(true);
    setGhError(null);
    try {
      const res = await fetch(GITHUB_RUNS_API_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) {
        if (res.status === 403 || res.status === 429) {
          throw new Error('GitHub API 시간당 호출 한도에 도달했습니다. 아래 링크에서 직접 확인하세요.');
        }
        throw new Error(`GitHub Actions 응답 오류 (HTTP ${res.status})`);
      }
      const data: unknown = await res.json();
      setGhRuns(parseGithubRuns(data));
      if (manual) {
        recordTelemetry('info', 'github-actions-feed', '24×7 크론 실행 피드 수동 새로고침 완료');
        setEvents(getTelemetryEvents());
        toast.success('GitHub Actions 최신 실행 내역을 불러왔습니다.');
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setGhError('응답 시간(8초)을 초과했습니다. 네트워크 확인 후 다시 시도하거나 GitHub Actions에서 직접 확인하세요.');
      } else {
        setGhError(err instanceof Error ? err.message : '크론 피드를 불러오지 못했습니다.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setGhLoading(false);
    }
  }, []);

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

  useEffect(() => {
    void fetchGithubRuns(false);
    return () => {
      ghAbortRef.current?.abort();
    };
  }, [fetchGithubRuns]);

  const freeze = isDeployFreezeActive(now);
  const finops = evaluateFinOpsBudget(spentUsd, registry.guardrails.dailyFinopsCapUsd);
  const readiness = getBackendReadiness();
  const fixedSecCount = registry.securityPosture.filter((s) => s.status === 'FIXED').length;

  const morningDoneCount = MORNING_ROUTINE_STEPS.filter((s) => todayRoutine[s.id] === true).length;
  const morningComplete = morningDoneCount === MORNING_ROUTINE_STEPS.length;

  const agentSummary = useMemo(() => {
    let ok = 0;
    let warn = 0;
    let missed = 0;
    let verified = 0;
    for (const a of registry.agents) {
      const check = todayAgents[a.id];
      const st: AgentDailyStatus = check?.status ?? 'ok';
      if (st === 'ok') ok++;
      else if (st === 'warn') warn++;
      else missed++;
      if (check?.ownerVerified) verified++;
    }
    return { ok, warn, missed, verified };
  }, [todayAgents]);

  const inboxCounts = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let held = 0;
    let done = 0;
    for (const item of confirmQueue) {
      if (item.decision === 'pending') pending++;
      else if (item.decision === 'confirmed') confirmed++;
      else if (item.decision === 'held') held++;
      else if (item.decision === 'done') done++;
    }
    return { all: confirmQueue.length, pending, confirmed, held, done };
  }, [confirmQueue]);

  const filteredQueue = useMemo(() => {
    if (inboxFilter === 'all') return confirmQueue;
    return confirmQueue.filter((item) => item.decision === inboxFilter);
  }, [confirmQueue, inboxFilter]);

  const runAgentDryRun = (agent: (typeof registry.agents)[number]) => {
    recordTelemetry('info', agent.id, agent.sampleAction, { tier: agent.tier });
    setEvents(getTelemetryEvents());
    toast.success(`[${agent.name}] 드라이런 완료`, {
      description: agent.sampleAction,
    });
  };

  const handleVerifyAllAgents = () => {
    verifyAllAgentsToday(
      registry.agents.map((a) => a.id),
      todayKst
    );
    recordTelemetry('info', 'owner-morning-check', `${todayKst} 9개 에이전트 일괄 확인 완료`);
    setEvents(getTelemetryEvents());
    toast.success('9개 에이전트 일일 업무를 일괄 확인 처리했습니다.');
  };

  const handleFlagAgentIssue = (agent: (typeof registry.agents)[number]) => {
    const check = todayAgents[agent.id];
    const statusText = check?.status === 'missed' ? '[미수행]' : '[개선 필요]';
    const created = flagAgentIssue(agent.id, agent.name, `${statusText} ${agent.dailyCheckItem}`);
    if (created) {
      recordTelemetry('warn', agent.id, `개선 안건 등록됨 (${created.id})`);
      setEvents(getTelemetryEvents());
      toast.warning(`[${created.id}] 개선 인박스에 등록되었습니다.`, {
        description: '하단 대표 컨펌 인박스에서 승인·메모를 입력할 수 있습니다.',
      });
    }
  };

  const handleDecision = (item: ConfirmItem, decision: ConfirmDecision) => {
    setItemDecision(item.id, decision);
    recordTelemetry('security', 'owner-confirm-inbox', `${item.id} → ${decision.toUpperCase()}`);
    setEvents(getTelemetryEvents());
    const labelMap: Record<ConfirmDecision, string> = {
      confirmed: `${item.id} 작업을 컨펌(승인)했습니다.`,
      held: `${item.id} 작업을 보류했습니다.`,
      done: `${item.id} 작업을 완료 처리했습니다.`,
      pending: `${item.id} 작업을 컨펌 대기로 되돌렸습니다.`,
    };
    toast.success(labelMap[decision]);
  };

  const handleAddConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addConfirmItem({
      agentId: newAgentId,
      category: newCategory,
      severity: newSeverity,
      title: newTitle,
      symptom: newSymptom,
      proposedFix: newProposedFix,
      impact: newImpact,
    });
    if (!created) {
      toast.error('개선 요청 제목을 입력해 주세요.');
      return;
    }
    recordTelemetry('info', 'owner-confirm-inbox', `대표 직접 개선 요청 추가 (${created.id})`);
    setEvents(getTelemetryEvents());
    setNewTitle('');
    setNewSymptom('');
    setNewProposedFix('');
    setNewImpact('');
    setShowAddForm(false);
    setInboxFilter('all');
    toast.success(`[${created.id}] 새 개선 요청이 인박스에 추가되었습니다.`);
  };

  const handleCopyMarkdownBrief = async () => {
    const confirmedItems = confirmQueue.filter((it) => it.decision === 'confirmed');
    if (confirmedItems.length === 0) {
      toast.info('컨펌(승인)된 작업이 아직 없습니다. 먼저 항목에서 [✓ 컨펌]을 눌러 주세요.');
      return;
    }
    const md = buildExecutionMarkdown(
      todayKst,
      morningDoneCount,
      agentSummary.verified,
      confirmedItems,
      agentNameMap
    );
    try {
      await navigator.clipboard.writeText(md);
      recordTelemetry('info', 'owner-export', `컨펌 작업 ${confirmedItems.length}건 Markdown 실행 지시서 복사`);
      setEvents(getTelemetryEvents());
      toast.success(`컨펌된 ${confirmedItems.length}건 실행 지시서(Markdown)를 클립보드에 복사했습니다.`);
    } catch {
      toast.error('클립보드 복사가 차단되었습니다. 우측 [JSON 내보내기]를 이용해 주세요.');
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      dateKst: todayKst,
      version: registry.version,
      morningRoutine: {
        completed: morningDoneCount,
        total: MORNING_ROUTINE_STEPS.length,
        steps: todayRoutine,
      },
      agentChecks: todayAgents,
      confirmQueue,
    };
    try {
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `good-luck-ops-confirm-${todayKst}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      recordTelemetry('info', 'owner-export', `일일 점검·컨펌 큐 JSON 내보내기 (${todayKst})`);
      setEvents(getTelemetryEvents());
      toast.success(`good-luck-ops-confirm-${todayKst}.json 다운로드를 시작했습니다.`);
    } catch {
      toast.error('JSON 파일 내보내기에 실패했습니다.');
    }
  };

  return (
    <div className="space-y-8 min-w-0">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 min-w-0">
        <div className="space-y-1.5 min-w-0">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.2em] uppercase text-[#34d399]">
            <Bot className="w-4 h-4 shrink-0" /> AUTONOMOUS 24×7 OPERATIONS TOWER · v{registry.version}
          </div>
          <h1 className="text-[24px] sm:text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em] break-words">
            100% 무인 자동 성장 운영 관제탑
          </h1>
          <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
            대표는 매일 <strong className="text-[var(--text-primary)]">오전 1회(3분)</strong>만 접속해 9개 에이전트 수행 결과와 개선 필요 안건을 컨펌·지시하면 나머지 24시간은 자동 운영됩니다.
          </p>
        </div>

        <div className="surface-card rounded-2xl px-4 py-3 flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-2 text-[13px] font-semibold tabular-nums">
            <Clock className="w-4 h-4 text-[var(--world-destiny)] shrink-0" />
            <span>{formatKstTime(now)}</span>
          </div>
          <span
            className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
              freeze.frozen
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
            }`}
          >
            {freeze.frozen ? <Lock className="w-3 h-3 shrink-0" /> : <Unlock className="w-3 h-3 shrink-0" />}
            {freeze.frozen ? '배포 동결 (FREEZE)' : '안전 배포 가능'}
          </span>
        </div>
      </div>

      {/* Prototype Security Notice (HIGH-06 / F-01) */}
      <div
        role="note"
        className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 flex items-start gap-3 min-w-0"
      >
        <ShieldAlert className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 space-y-1 text-[12.5px] leading-relaxed break-words">
          <p className="font-bold text-amber-200 text-[13px]">프로토타입 보안 고지 · Prototype Security Notice</p>
          <p className="text-[var(--text-secondary)]">
            이 <code className="font-mono">/ops</code> 화면은 로컬 시뮬레이션·대표 컨펌 관리 데모이며 실제 결제/DB 키에 연결되어 있지 않습니다.
            상용 오픈 전 반드시 별도 어드민 서브도메인으로 분리해{' '}
            <strong className="text-[var(--text-primary)]">Cloudflare Access (SSO + FIDO2/WebAuthn 하드웨어 MFA)</strong> 뒤로 격리해야 합니다.
          </p>
        </div>
      </div>

      {/* Top KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 min-w-0">
        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.12em] truncate">오늘 오전 3분 점검</div>
          <div className="text-[22px] sm:text-[24px] font-extrabold tabular-nums">
            {morningDoneCount} / {MORNING_ROUTINE_STEPS.length}
          </div>
          <div className={`text-[12px] truncate ${morningComplete ? 'text-[#34d399]' : 'text-[var(--world-destiny)]'}`}>
            {morningComplete ? '오늘 오전 점검 완료 ✓' : `${todayKst} KST 진행 중`}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.12em] truncate">9명 에이전트 확인</div>
          <div className="text-[22px] sm:text-[24px] font-extrabold tabular-nums">
            {agentSummary.verified} / {registry.agents.length}
          </div>
          <div className="text-[12px] text-[var(--text-secondary)] truncate">
            정상 {agentSummary.ok} · 개선 {agentSummary.warn} · 미수행 {agentSummary.missed}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.12em] truncate">대표 컨펌 인박스</div>
          <div className="text-[22px] sm:text-[24px] font-extrabold tabular-nums">
            대기 {inboxCounts.pending}
          </div>
          <div className="text-[12px] text-[#34d399] truncate">
            컨펌 {inboxCounts.confirmed} · 보류 {inboxCounts.held} · 완료 {inboxCounts.done}
          </div>
        </div>

        <div className="surface-card rounded-2xl p-4 space-y-1 min-w-0">
          <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-[0.12em] truncate">QA · 보안 패치</div>
          <div className="text-[20px] sm:text-[24px] font-extrabold tabular-nums truncate">
            {qaStats ? `${qaStats.passed}/${qaStats.total} PASS` : qaLoadFailed ? '확인 불가' : '— / —'}
          </div>
          <div className="text-[12px] text-[var(--text-secondary)] truncate">
            {qaStats && qaStats.declaredTotal !== qaStats.total
              ? `⚠ summary(${qaStats.declaredTotal}) 불일치`
              : `보안 ${fixedSecCount}/${registry.securityPosture.length} · ${readiness.supabaseConnected ? 'Prod DB' : 'Static ₩0'}`}
          </div>
        </div>
      </div>

      {/* Daily Morning 3-Min Owner Routine + Live GitHub Actions Cron Feed */}
      <div className="grid lg:grid-cols-12 gap-5 min-w-0">
        {/* 6-Step Morning Routine Card */}
        <section className="lg:col-span-7 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--world-destiny)]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" /> DAILY MORNING ROUTINE · {todayKst} KST
              </div>
              <h2 className="text-[18px] sm:text-[20px] font-extrabold">매일 오전 1회(3분) 대표 점검 체크리스트</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {morningComplete ? (
                <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> 오늘 오전 점검 완료 ✓
                </span>
              ) : (
                <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[12px] font-bold tabular-nums bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--world-destiny)]">
                  {morningDoneCount} / {MORNING_ROUTINE_STEPS.length}
                </span>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden border border-[var(--border-subtle)]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.round((morningDoneCount / MORNING_ROUTINE_STEPS.length) * 100)}%`,
                  background: morningComplete
                    ? 'linear-gradient(90deg, #10b981, #34d399)'
                    : 'linear-gradient(90deg, #e3b368, #e9a1ba)',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11.5px] text-[var(--text-muted)]">
              <span>권장 소요시간: 총 3분 (오전 08:30~09:30 KST)</span>
              <span className="tabular-nums font-semibold">
                {Math.round((morningDoneCount / MORNING_ROUTINE_STEPS.length) * 100)}%
              </span>
            </div>
          </div>

          {/* 6 Checkboxes */}
          <div className="space-y-2">
            {MORNING_ROUTINE_STEPS.map((step, idx) => {
              const checked = todayRoutine[step.id] === true;
              return (
                <button
                  key={step.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => {
                    const next = toggleMorningStep(step.id, todayKst);
                    if (next && morningDoneCount + 1 === MORNING_ROUTINE_STEPS.length) {
                      recordTelemetry('info', 'owner-morning-routine', `${todayKst} 오전 3분 점검 6/6 완료`);
                      setEvents(getTelemetryEvents());
                      toast.success('오늘 오전 점검(6/6)을 모두 완료했습니다! 나머지 24시간은 무인 운영됩니다.');
                    }
                  }}
                  className={`w-full text-left rounded-xl px-3.5 py-2.5 border transition-colors flex items-start gap-3 cursor-pointer min-w-0 ${
                    checked
                      ? 'bg-emerald-500/10 border-emerald-500/35'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-md shrink-0 flex items-center justify-center border transition-colors ${
                      checked
                        ? 'bg-emerald-400 border-emerald-400 text-[#08080b]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-elevated)]'
                    }`}
                    aria-hidden="true"
                  >
                    {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[13px] leading-snug break-words ${
                        checked ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)] font-medium'
                      }`}
                    >
                      <span className="font-mono text-[11px] text-[var(--world-destiny)] mr-1.5">
                        0{idx + 1}
                      </span>
                      {step.label}
                    </div>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
                    {step.eta}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Live GitHub Actions 24x7 Cron Feed */}
        <section className="lg:col-span-5 min-w-0 surface-card rounded-[24px] p-5 md:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[17px] font-extrabold flex items-center gap-2 min-w-0">
                <GitBranch className="w-4 h-4 text-[#34d399] shrink-0" />
                <span className="truncate">실시간 24×7 무인 크론 피드</span>
              </h2>
              <button
                type="button"
                onClick={() => void fetchGithubRuns(true)}
                disabled={ghLoading}
                className="btn-ghost shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${ghLoading ? 'animate-spin' : ''}`} />
                새로고침
              </button>
            </div>

            <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
              간밤 자동 실행된 GitHub Actions(00:05·02:00·06:00·15:00·23:30 KST) 최근 8건 결과입니다.
            </p>

            {ghLoading && ghRuns.length === 0 ? (
              <div className="space-y-2 py-2">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-12 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse"
                  />
                ))}
              </div>
            ) : ghError ? (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3.5 space-y-2.5 text-[12px]">
                <div className="flex items-start gap-2 text-amber-200 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="break-words">{ghError}</span>
                </div>
                <a
                  href={GITHUB_REPO_ACTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ivory inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold"
                >
                  <span>GitHub Actions에서 직접 보기</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>
            ) : ghRuns.length === 0 ? (
              <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 text-[12.5px] text-[var(--text-muted)]">
                아직 기록된 워크플로우 실행 내역이 없습니다.
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {ghRuns.map((run) => {
                  const badge = runStatusBadge(run);
                  return (
                    <a
                      key={run.id}
                      href={run.htmlUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] px-3 py-2.5 transition-colors min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <span className="text-[12.5px] font-bold truncate text-[var(--text-primary)]">
                          {run.name}
                        </span>
                        <span
                          className={`shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[10.5px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="font-mono truncate">{run.event}</span>
                        <span className="shrink-0 tabular-nums">{formatIsoToKstShort(run.createdAt)}</span>
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <a
            href={GITHUB_REPO_ACTIONS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost w-full min-h-[38px] rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <span>전체 GitHub Actions 실행 로그 열기</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </section>
      </div>

      {/* 9-Agent Interactive Daily Checklist Board */}
      <section className="space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-[19px] sm:text-[20px] font-extrabold">
              9개 담당 에이전트 일일 업무 수행 체크보드
            </h2>
            <p className="text-[12px] text-[var(--text-muted)]">
              각 에이전트의 매일 확인 항목·정상 기준을 보고 상태를 표시하세요. 이상 시 [개선 안건 등록] 1클릭으로 컨펌 인박스에 올라갑니다.
            </p>
          </div>
          <button
            type="button"
            onClick={handleVerifyAllAgents}
            className="btn-ivory shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[12.5px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 shrink-0" />
            <span>9명 일괄 확인 ✓</span>
          </button>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 min-w-0">
          {registry.agents.map((agent) => {
            const check = todayAgents[agent.id] ?? { status: 'ok' as AgentDailyStatus, ownerVerified: false, note: '' };
            const isIssue = check.status === 'warn' || check.status === 'missed';
            return (
              <div
                key={agent.id}
                className={`surface-card rounded-[22px] p-5 flex flex-col justify-between gap-4 min-w-0 ${
                  check.status === 'missed'
                    ? 'border-rose-500/45'
                    : check.status === 'warn'
                      ? 'border-amber-500/45'
                      : check.ownerVerified
                        ? 'border-emerald-500/35'
                        : ''
                }`}
              >
                <div className="space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <span
                      className="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold border"
                      style={{
                        borderColor: `${agent.accent}55`,
                        color: agent.accent,
                        backgroundColor: `${agent.accent}18`,
                      }}
                    >
                      {agent.tier} 자율
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)] truncate min-w-0">{agent.cronKst}</span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15.5px] font-extrabold truncate">{agent.name}</h3>
                      {check.ownerVerified && (
                        <span className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-emerald-500/20 text-emerald-300">
                          <CheckCircle2 className="w-3 h-3" /> 확인됨
                        </span>
                      )}
                    </div>
                    <div className="text-[12px] font-semibold" style={{ color: agent.accent }}>
                      {agent.koRole}
                    </div>
                  </div>

                  {/* Daily Check Item + Healthy Criteria */}
                  <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 space-y-2 text-[12px] leading-relaxed">
                    <div>
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--world-destiny)] block">
                        매일 확인 항목
                      </span>
                      <p className="text-[var(--text-primary)] break-words">{agent.dailyCheckItem}</p>
                    </div>
                    <div className="pt-1.5 border-t border-[var(--border-subtle)]">
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#34d399] block">
                        정상 기준 (Green)
                      </span>
                      <p className="text-[var(--text-secondary)] break-words">{agent.healthyCriteria}</p>
                    </div>
                  </div>

                  {/* 3-way Status Selector */}
                  <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={`${agent.name} 일일 상태 선택`}>
                    {(
                      [
                        { value: 'ok', label: '정상 완료', active: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45' },
                        { value: 'warn', label: '개선 필요', active: 'bg-amber-500/20 text-amber-300 border-amber-500/45' },
                        { value: 'missed', label: '미수행', active: 'bg-rose-500/20 text-rose-300 border-rose-500/45' },
                      ] as const
                    ).map((opt) => {
                      const active = check.status === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setAgentStatus(agent.id, opt.value, todayKst)}
                          className={`min-h-[32px] px-1.5 rounded-lg text-[11.5px] font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? opt.active
                              : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="space-y-2">
                  {isIssue && (
                    <button
                      type="button"
                      onClick={() => handleFlagAgentIssue(agent)}
                      className="w-full min-h-[36px] rounded-full text-[12px] font-bold inline-flex items-center justify-center gap-1.5 bg-amber-500/20 text-amber-200 border border-amber-500/45 hover:bg-amber-500/30 transition-colors cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 shrink-0" />
                      <span>개선 안건 등록 (인박스 추가)</span>
                    </button>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const verified = toggleAgentVerified(agent.id, todayKst);
                        toast(verified ? `[${agent.name}] 대표 확인 체크 완료` : `[${agent.name}] 확인 체크 해제`);
                      }}
                      className={`min-h-[36px] px-3 rounded-full text-[12px] font-bold inline-flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
                        check.ownerVerified
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/45'
                          : 'btn-ghost'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>대표 확인 ✓</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => runAgentDryRun(agent)}
                      className="btn-ghost min-h-[36px] px-3 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 shrink-0" style={{ color: agent.accent }} />
                      <span>드라이런 점검</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Persistent Owner Confirm Inbox */}
      <section className="surface-card rounded-[24px] p-5 md:p-6 space-y-5 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 min-w-0">
          <div className="space-y-1 min-w-0">
            <h2 className="text-[19px] sm:text-[21px] font-extrabold flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[var(--world-label)] shrink-0" />
              <span>문제 · 개선 작업 대표 컨펌 인박스 (Owner Confirm Inbox)</span>
            </h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">
              결제·가격·DB·보안 인프라 및 에이전트 개선 안건을 대표가 컨펌·보류·메모하면 브라우저에 영구 저장되며, 실행 지시서(Markdown/JSON)로 즉시 내보낼 수 있습니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full shrink-0">
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="btn-ghost shrink-0 whitespace-nowrap px-3.5 py-2 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>새 개선 요청 직접 추가</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyMarkdownBrief()}
              className="btn-ivory max-w-full sm:whitespace-nowrap px-3.5 py-2 rounded-full text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer text-left"
            >
              <ClipboardCopy className="w-3.5 h-3.5 shrink-0" />
              <span>컨펌된 작업 실행 지시서 복사 (Markdown)</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="btn-ghost shrink-0 whitespace-nowrap px-3.5 py-2 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>JSON 내보내기</span>
            </button>
          </div>
        </div>

        {/* Filter Pills (horizontal scroll safe with pr-4) */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pr-4 pb-1">
          {(
            [
              { key: 'all', label: `전체 (${inboxCounts.all})` },
              { key: 'pending', label: `컨펌 대기 (${inboxCounts.pending})` },
              { key: 'confirmed', label: `컨펌 완료 (${inboxCounts.confirmed})` },
              { key: 'held', label: `보류 (${inboxCounts.held})` },
              { key: 'done', label: `완료 (${inboxCounts.done})` },
            ] as const
          ).map((tab) => {
            const active = inboxFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setInboxFilter(tab.key)}
                className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12px] font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Collapsible Add Confirm Item Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddConfirmSubmit}
            className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] p-4 md:p-5 space-y-3.5 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-extrabold text-[var(--world-destiny)]">
                + 새 개선 요청 직접 등록
              </h3>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                닫기
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] min-w-0">
                <span>담당 에이전트</span>
                <select
                  value={newAgentId}
                  onChange={(e) => setNewAgentId(e.target.value)}
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[12.5px] text-[var(--text-primary)]"
                >
                  {registry.agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.koRole})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] min-w-0">
                <span>카테고리</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ConfirmCategory)}
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[12.5px] text-[var(--text-primary)]"
                >
                  {(Object.keys(CATEGORY_LABEL) as ConfirmCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABEL[cat]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] min-w-0">
                <span>우선순위 (심각도)</span>
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as ConfirmSeverity)}
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[12.5px] text-[var(--text-primary)]"
                >
                  <option value="critical">CRITICAL (즉시)</option>
                  <option value="high">HIGH (높음)</option>
                  <option value="medium">MEDIUM (보통)</option>
                  <option value="low">LOW (낮음)</option>
                </select>
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] sm:col-span-2 min-w-0">
                <span>개선 요청 제목 *</span>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="예: 모바일 타로 카드 선택 시 햅틱/사운드 피드백 추가"
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[13px] text-[var(--text-primary)]"
                />
              </label>
              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] min-w-0">
                <span>현황 / 문제 증상</span>
                <input
                  type="text"
                  maxLength={240}
                  value={newSymptom}
                  onChange={(e) => setNewSymptom(e.target.value)}
                  placeholder="발견된 문제나 개선이 필요한 이유"
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[12.5px] text-[var(--text-primary)]"
                />
              </label>
              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] min-w-0">
                <span>제안 개선안</span>
                <input
                  type="text"
                  maxLength={240}
                  value={newProposedFix}
                  onChange={(e) => setNewProposedFix(e.target.value)}
                  placeholder="에이전트가 수행할 구체적 조치"
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[12.5px] text-[var(--text-primary)]"
                />
              </label>
              <label className="space-y-1 text-[11.5px] text-[var(--text-muted)] sm:col-span-2 min-w-0">
                <span>기대 효과</span>
                <input
                  type="text"
                  maxLength={180}
                  value={newImpact}
                  onChange={(e) => setNewImpact(e.target.value)}
                  placeholder="전환율·보안·성능 또는 운영 효율 개선 효과"
                  className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] px-3 py-2 text-[12.5px] text-[var(--text-primary)]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="btn-ghost px-4 py-2 rounded-full text-[12px] font-semibold cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="btn-ivory px-4 py-2 rounded-full text-[12px] font-bold cursor-pointer"
              >
                인박스에 등록
              </button>
            </div>
          </form>
        )}

        {/* Queue Items */}
        {filteredQueue.length === 0 ? (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 text-center text-[13px] text-[var(--text-muted)]">
            선택한 필터에 해당하는 개선 안건이 없습니다.
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredQueue.map((item) => {
              const sev = SEVERITY_STYLE[item.severity];
              const dec = DECISION_BADGE[item.decision];
              const agentLabel = agentNameMap.get(item.agentId) ?? item.agentId;
              return (
                <article
                  key={item.id}
                  className={`rounded-2xl bg-[var(--bg-surface)] border p-4 md:p-5 space-y-3.5 min-w-0 ${
                    item.decision === 'confirmed'
                      ? 'border-emerald-500/40'
                      : item.decision === 'held'
                        ? 'border-zinc-500/30 opacity-85'
                        : 'border-[var(--border-subtle)]'
                  }`}
                >
                  {/* Top Badges */}
                  <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-strong)]">
                        {item.id}
                      </span>
                      <span className={`shrink-0 whitespace-nowrap text-[10.5px] font-bold px-2 py-0.5 rounded-full ${sev.className}`}>
                        {sev.label}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                        {CATEGORY_LABEL[item.category]}
                      </span>
                      <span className="text-[11.5px] text-[var(--text-muted)] truncate max-w-full">
                        담당: {agentLabel}
                      </span>
                    </div>

                    <span className={`shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full text-[11px] font-bold ${dec.className}`}>
                      {dec.label}
                    </span>
                  </div>

                  {/* Title & Details */}
                  <div className="space-y-2 min-w-0">
                    <h3 className="text-[15px] sm:text-[16px] font-extrabold break-words">{item.title}</h3>
                    <div className="grid md:grid-cols-3 gap-2.5 text-[12px] leading-relaxed">
                      <div className="rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] p-2.5 min-w-0">
                        <span className="text-[10.5px] font-bold text-amber-300 block mb-0.5">현황 · 증상</span>
                        <p className="text-[var(--text-secondary)] break-words">{item.symptom}</p>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] p-2.5 min-w-0">
                        <span className="text-[10.5px] font-bold text-[var(--world-destiny)] block mb-0.5">제안 개선안</span>
                        <p className="text-[var(--text-secondary)] break-words">{item.proposedFix}</p>
                      </div>
                      <div className="rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] p-2.5 min-w-0">
                        <span className="text-[10.5px] font-bold text-[#34d399] block mb-0.5">기대 효과</span>
                        <p className="text-[var(--text-secondary)] break-words">{item.impact}</p>
                      </div>
                    </div>
                  </div>

                  {/* Owner Memo + Action Buttons */}
                  <div className="flex flex-col lg:flex-row lg:items-center gap-3 pt-1 min-w-0">
                    <div className="flex-1 min-w-0 flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={item.ownerMemo}
                        onChange={(e) => setItemMemo(item.id, e.target.value)}
                        aria-label={`${item.id} 대표 수정 메모`}
                        placeholder="대표 수정 메모 / 지시사항 입력 (자동 저장, 최대 300자)"
                        className="w-full min-w-0 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--world-destiny)] focus:outline-none px-3 py-2 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                      />
                      <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                        {item.ownerMemo.length}/300
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDecision(item, item.decision === 'confirmed' ? 'pending' : 'confirmed')}
                        className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                          item.decision === 'confirmed'
                            ? 'bg-emerald-500 text-[#08080b]'
                            : 'btn-ivory'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>✓ 컨펌 (승인)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDecision(item, item.decision === 'held' ? 'pending' : 'held')}
                        className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 border cursor-pointer transition-colors ${
                          item.decision === 'held'
                            ? 'bg-zinc-500/30 text-zinc-100 border-zinc-400/60'
                            : 'btn-ghost'
                        }`}
                      >
                        <PauseCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>⏸ 보류</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDecision(item, item.decision === 'done' ? 'pending' : 'done')}
                        className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full text-[12px] font-semibold inline-flex items-center gap-1 border cursor-pointer transition-colors ${
                          item.decision === 'done'
                            ? 'bg-sky-500/30 text-sky-200 border-sky-400/60'
                            : 'btn-ghost'
                        }`}
                      >
                        {item.decision === 'done' ? (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{item.decision === 'done' ? '완료 해제' : '완료 처리'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* FinOps Hard-Cap Simulator + 24h KST Schedule */}
      <div className="grid lg:grid-cols-12 gap-5 min-w-0">
        {/* FinOps Hard Cap Simulator */}
        <section className="lg:col-span-5 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-extrabold flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> FinOps 원가 하드캡 시뮬레이터
            </h2>
            <span className="shrink-0 whitespace-nowrap text-[12px] font-bold tabular-nums text-[var(--world-destiny)]">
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">현재 보호 단계</span>
              <strong className="uppercase">{finops.tier}</strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">자동 선택 LLM 모델</span>
              <strong className="text-[var(--world-destiny)]">{finops.recommendedModel}</strong>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[var(--text-muted)]">무료 티어 실시간 LLM</span>
              <strong>{finops.allowFreeTierLlm ? '허용' : '차단 (유료 회원 보호)'}</strong>
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[var(--text-muted)]">배포 동결 사유</span>
              <span className="text-right text-[12px] text-[var(--text-secondary)]">{freeze.reason}</span>
            </div>
          </div>

          <p className="text-[12px] text-[var(--text-muted)] leading-relaxed">
            일일 예산 70% 도달 시 경고, 85% 도달 시 자동으로 경량 모델(Flash)로 다운시프트, 100% 도달 시 유료 회원만 보호하여 Denial-of-Wallet 비용 폭주를 원천 차단합니다.
          </p>
        </section>

        {/* 24-Hour KST Schedule */}
        <section className="lg:col-span-7 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <h2 className="text-[17px] font-extrabold">24시간 KST 교대 스케줄 (Deploy Freeze 연동)</h2>
          <div className="space-y-2">
            {registry.scheduleKst.map((slot) => (
              <div
                key={slot.window}
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px] min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono font-bold text-[var(--world-destiny)] shrink-0 tabular-nums">
                    {slot.window}
                  </span>
                  <span className="font-bold truncate">{slot.label}</span>
                </div>
                <div className="text-[var(--text-secondary)] sm:text-right text-[12px] break-words">
                  {slot.detail}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Security Posture Matrix + Live Telemetry Log */}
      <div className="grid lg:grid-cols-12 gap-5 min-w-0">
        <section className="lg:col-span-7 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[17px] font-extrabold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#34d399] shrink-0" /> 보안 취약점 패치 현황 (SEC · CRIT/HIGH/MED)
            </h2>
            <span className="shrink-0 whitespace-nowrap text-[12px] font-bold text-[#34d399] tabular-nums">
              {fixedSecCount} / {registry.securityPosture.length} 패치 완료
            </span>
          </div>
          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {registry.securityPosture.map((sec) => (
              <div
                key={sec.id}
                className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-[12.5px] min-w-0"
              >
                <div className="min-w-0 break-words">
                  <span className="font-mono font-bold mr-2">{sec.id}</span>
                  <span className="text-[var(--text-secondary)]">{sec.title}</span>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                    postureBadge(sec.status).className
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  {postureBadge(sec.status).label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 min-w-0 surface-card rounded-[24px] p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[17px] font-extrabold flex items-center gap-2">
              <Activity className="w-4 h-4 text-[var(--world-destiny)] shrink-0" /> 실시간 관제 로그 ({events.length})
            </h2>
            <span className="shrink-0 whitespace-nowrap text-[11px] font-mono text-[var(--text-muted)]">
              in-memory ring (40)
            </span>
          </div>

          {events.length === 0 ? (
            <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 text-[12.5px] text-[var(--text-muted)] leading-relaxed">
              위 에이전트 카드의 ‘드라이런 점검’ 또는 인박스 컨펌/내보내기를 실행하면 실시간 관제 이벤트가 여기에 기록됩니다.
            </div>
          ) : (
            <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {events.slice(0, 14).map((evt) => (
                <div
                  key={evt.id}
                  className="text-[12px] rounded-xl bg-[var(--bg-surface)] px-3 py-2 border border-[var(--border-subtle)] break-words"
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="font-mono text-[11px] font-bold text-[var(--world-destiny)]">[{evt.source}]</span>
                    <span className="font-mono text-[10.5px] text-[var(--text-muted)] tabular-nums">
                      {formatIsoToKstShort(evt.ts)}
                    </span>
                  </div>
                  <div className="text-[var(--text-secondary)]">{evt.message}</div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
