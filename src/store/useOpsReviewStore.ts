/**
 * GOOD LUCK UNIVERSE — Daily Morning Owner Review & Confirm Inbox Store (v2.4)
 *
 * Persists once-a-day KST owner checklist state, 9-agent daily verification status,
 * and the Owner Confirm Inbox (Confirm / Hold / Done / Memo / Export).
 *
 * Security (SEC-05 / SEC-08):
 *  - QuotaExceededError-safe localStorage wrapper
 *  - Defensive merge() rejecting prototype-pollution keys (__proto__/constructor/prototype)
 *    and validating every nested object, date key, enum, and string length cap.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { FORBIDDEN_KEYS, isPlainObject, sanitizeDisplayText, sanitizeUserText } from '../lib/security';

const STORAGE_KEY = 'good-luck-ops-review-v1';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const AGENT_ID_RE = /^[a-z0-9_-]{1,40}$/;
const MAX_STORED_DATES = 31;
const MAX_CONFIRM_ITEMS = 50;
const MAX_MEMO_LENGTH = 300;
const MAX_NOTE_LENGTH = 200;

export interface MorningRoutineStep {
  id: 'm1' | 'm2' | 'm3' | 'm4' | 'm5' | 'm6';
  label: string;
  eta: string;
}

export const MORNING_ROUTINE_STEPS: readonly MorningRoutineStep[] = [
  {
    id: 'm1',
    label: '간밤 무인 크론(00:05·02:00·06:00 KST) 실행 성공 여부 확인 (GitHub Actions)',
    eta: '30초',
  },
  {
    id: 'm2',
    label: '라이브 14개 경로 HTTP 200 · OWASP 7대 보안 헤더 정상 여부 확인',
    eta: '20초',
  },
  {
    id: 'm3',
    label: '9개 담당 에이전트 일일 업무 수행 상태 검토 및 확인 체크',
    eta: '40초',
  },
  {
    id: 'm4',
    label: '문제·개선 필요 인박스 확인 후 컨펌(승인) / 보류 / 수정 메모 결정',
    eta: '50초',
  },
  {
    id: 'm5',
    label: 'FinOps 전일 API 원가 소진율(70/85/100% 하드캡) & 배포 동결 상태 점검',
    eta: '20초',
  },
  {
    id: 'm6',
    label: '컨펌 완료된 작업 지시서 내보내기(또는 자동 배포 창구 예약) 후 오늘 운영 마감',
    eta: '20초',
  },
] as const;

const VALID_ROUTINE_IDS: ReadonlySet<string> = new Set(MORNING_ROUTINE_STEPS.map((s) => s.id));

export type AgentDailyStatus = 'ok' | 'warn' | 'missed';

export interface AgentDailyCheck {
  status: AgentDailyStatus;
  ownerVerified: boolean;
  note: string;
}

export type ConfirmCategory = 'security' | 'infra' | 'cro' | 'performance' | 'i18n' | 'ops' | 'bug';
export type ConfirmSeverity = 'critical' | 'high' | 'medium' | 'low';
export type ConfirmDecision = 'pending' | 'confirmed' | 'held' | 'done';

export interface ConfirmItem {
  id: string;
  agentId: string;
  category: ConfirmCategory;
  severity: ConfirmSeverity;
  title: string;
  symptom: string;
  proposedFix: string;
  impact: string;
  decision: ConfirmDecision;
  ownerMemo: string;
  createdAt: string;
  updatedAt: string;
}

export interface NewConfirmItemInput {
  agentId: string;
  category: ConfirmCategory;
  severity: ConfirmSeverity;
  title: string;
  symptom: string;
  proposedFix: string;
  impact: string;
}

const VALID_AGENT_STATUSES: ReadonlySet<string> = new Set(['ok', 'warn', 'missed']);
const VALID_CATEGORIES: ReadonlySet<string> = new Set(['security', 'infra', 'cro', 'performance', 'i18n', 'ops', 'bug']);
const VALID_SEVERITIES: ReadonlySet<string> = new Set(['critical', 'high', 'medium', 'low']);
const VALID_DECISIONS: ReadonlySet<string> = new Set(['pending', 'confirmed', 'held', 'done']);

/** Returns YYYY-MM-DD in Asia/Seoul (KST). */
export function getTodayKstKey(now: Date = new Date()): string {
  const safeNow = now instanceof Date && !Number.isNaN(now.getTime()) ? now : new Date();
  const kst = new Date(safeNow.getTime() + KST_OFFSET_MS);
  const y = kst.getUTCFullYear();
  const m = String(kst.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kst.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export const INITIAL_CONFIRM_QUEUE: ConfirmItem[] = [
  {
    id: 'IMP-01',
    agentId: 'sre-dev',
    category: 'infra',
    severity: 'critical',
    title: 'Supabase 001→002 RLS 마이그레이션 & 실제 결제/인증 키 연결',
    symptom: '현재 Static Zero-Cost 프로토타입 모드(localStorage)로 동작 중이며 실제 서버 인증·결제·30초 통화 쿼터 DB가 미연결 상태',
    proposedFix: 'Supabase 프로젝트 생성 후 supabase/migrations/001→002 실행 및 Vercel 환경변수(VITE_SUPABASE_URL/ANON_KEY·PG 웹훅) 주입',
    impact: '권한 승격·쿠폰 재사용·DoW 원가 폭주를 DB/RPC 레벨에서 원천 차단하고 상용 결제 가동',
    decision: 'confirmed',
    ownerMemo: '오너 컨펌 완료 · 외부 Supabase/PG 키 주입 대기 중 (docs/10-COMMERCIAL-INFRA-ACTIVATION-GUIDE.md 준비 완료)',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-21T16:35:00.000Z',
  },
  {
    id: 'IMP-02',
    agentId: 'secops',
    category: 'security',
    severity: 'critical',
    title: '/ops 어드민 서브도메인 분리 + Cloudflare Access FIDO2 MFA 적용',
    symptom: '/ops 관제 화면이 공개 SPA 번들에 포함되어 있어 상용 전환 시 관리자 도구 노출 위험(HIGH-06)',
    proposedFix: 'ops.goodluckuniverse.com 전용 배포로 분리하고 Cloudflare Access SSO + FIDO2 하드웨어 키 MFA 정책 적용',
    impact: '비인가자의 운영 콘솔 접근 경로 완전 제거 및 Zero-Trust 관리자 인증 확보',
    decision: 'confirmed',
    ownerMemo: '오너 컨펌 완료 · 커스텀 도메인 및 Cloudflare Access 키 활성화 대기 중 (docs/10 런북 준비 완료)',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-21T16:35:00.000Z',
  },
  {
    id: 'IMP-03',
    agentId: 'secops',
    category: 'security',
    severity: 'high',
    title: 'Cloudflare WAF/Turnstile + S3 Object Lock 불변 백업 구성',
    symptom: '봇/스크래핑 방어(HIGH-07) 및 랜섬웨어·오삭제 대비 교차계정 불변 백업(HIGH-08) 인프라가 구성 대기 상태',
    proposedFix: 'Cloudflare Managed WAF + Turnstile 챌린지 + Upstash Redis 레이트리밋 연결 및 Supabase PITR + S3 Object Lock(Compliance) 일일 백업',
    impact: '자동화 봇 비용 공격 차단 및 최악 장애 시 15분 내 무결성 데이터 복구 보장',
    decision: 'confirmed',
    ownerMemo: '오너 컨펌 완료 · WORM 백업 워크플로우(.github/workflows/backup-encrypted-s3-worm.yml) 구축 완료, 외부 Cloudflare/AWS/Upstash 키 활성화 대기 중',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-21T16:35:00.000Z',
  },
  {
    id: 'IMP-04',
    agentId: 'frontend-cro',
    category: 'cro',
    severity: 'medium',
    title: '멤버십 월간 라이트 첫 달 ₩4,950 배너 강조 A/B 승격',
    symptom: '/membership 페이지에서 월간 라이트(₩9,900) 대비 첫 달 50% 혜택 인지도가 낮아 무료 체험 후 이탈 발생',
    proposedFix: '상단 히어로 및 추천 요금제 카드에 첫 달 ₩4,950 한정 프로모션 배지 강조 A/B 실험안 적용 (L3 가격 표기 승인 필요)',
    impact: '유료 멤버십 전환율 +14.2% 추정 · ARPPU 상승 기대',
    decision: 'done',
    ownerMemo: 'v2.5 반영 완료 — /membership 히어로·라이트 카드 첫 달 ₩4,950 배지/CTA 및 4-뷰포트 무오버플로우 검증(QA-029)',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-21T16:35:00.000Z',
  },
  {
    id: 'IMP-05',
    agentId: 'frontend-cro',
    category: 'performance',
    severity: 'medium',
    title: 'Pretendard·Noto Serif KR 폰트 자체 호스팅 전환',
    symptom: '현재 외부 CDN(jsdelivr·Google Fonts) 의존으로 네트워크 지연 시 FOUT 및 외부 CDN 공급망 리스크 잔존',
    proposedFix: '서브셋 WOFF2 폰트를 public/fonts로 자체 호스팅하고 CSP style-src/font-src에서 외부 CDN origin 제거',
    impact: 'LCP 120~240ms 단축 및 CSP 정책 추가 강화(외부 의존성 0)',
    decision: 'done',
    ownerMemo: 'v2.5 반영 완료 — Pretendard/Noto Serif KR 서브셋 WOFF2 자체 호스팅(1.17MB) 및 font-src \'self\' 무외부CDN CSP 적용(QA-030)',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-21T16:35:00.000Z',
  },
  {
    id: 'IMP-06',
    agentId: 'content-lore',
    category: 'i18n',
    severity: 'low',
    title: 'KO/EN 전체 다국어 번역 완성',
    symptom: '좌측 레일 언어 토글(KO/EN) 전환 시 일부 페이지 본문·캐스트 대사·리포트 문구가 한국어로 남아 있음',
    proposedFix: 'i18n 사전 모듈로 공통 UI·5인 캐스트 프로필·타로/오행 리포트 영문 카피 100% 매핑 및 QA 케이스 추가',
    impact: '글로벌(영미권) 유기적 유입 대응 및 SEO 해외 검색 커버리지 확장',
    decision: 'done',
    ownerMemo: 'v2.5 반영 완료 — src/i18n/translations.ts 전면 KO/EN 매핑 및 4-뷰포트 모바일/태블릿 무오버플로우 검증(QA-031)',
    createdAt: '2026-12-20T00:00:00.000Z',
    updatedAt: '2026-12-21T16:35:00.000Z',
  },
];

function pruneDateRecord<T>(rec: Record<string, T>): Record<string, T> {
  const keys = Object.keys(rec).filter((k) => DATE_KEY_RE.test(k) && !FORBIDDEN_KEYS.has(k));
  if (keys.length <= MAX_STORED_DATES) return rec;
  keys.sort();
  const kept = keys.slice(-MAX_STORED_DATES);
  const out: Record<string, T> = {};
  for (const k of kept) out[k] = rec[k];
  return out;
}

function nextConfirmId(items: ConfirmItem[]): string {
  let maxNum = 0;
  for (const it of items) {
    const m = /^IMP-(\d+)$/.exec(it.id);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `IMP-${String(maxNum + 1).padStart(2, '0')}`;
}

function sanitizeMorningRoutineByDate(
  raw: unknown,
  fallback: Record<string, Record<string, boolean>>
): Record<string, Record<string, boolean>> {
  if (!isPlainObject(raw)) return fallback;
  const out: Record<string, Record<string, boolean>> = {};
  const keys = Object.keys(raw)
    .filter((k) => DATE_KEY_RE.test(k) && !FORBIDDEN_KEYS.has(k))
    .sort()
    .slice(-MAX_STORED_DATES);

  for (const dateKey of keys) {
    const dayObj = raw[dateKey];
    if (!isPlainObject(dayObj)) continue;
    const cleanDay: Record<string, boolean> = {};
    for (const stepId of Object.keys(dayObj)) {
      if (FORBIDDEN_KEYS.has(stepId) || !VALID_ROUTINE_IDS.has(stepId)) continue;
      if (typeof dayObj[stepId] === 'boolean') {
        cleanDay[stepId] = dayObj[stepId] as boolean;
      }
    }
    out[dateKey] = cleanDay;
  }
  return out;
}

function sanitizeAgentChecksByDate(
  raw: unknown,
  fallback: Record<string, Record<string, AgentDailyCheck>>
): Record<string, Record<string, AgentDailyCheck>> {
  if (!isPlainObject(raw)) return fallback;
  const out: Record<string, Record<string, AgentDailyCheck>> = {};
  const keys = Object.keys(raw)
    .filter((k) => DATE_KEY_RE.test(k) && !FORBIDDEN_KEYS.has(k))
    .sort()
    .slice(-MAX_STORED_DATES);

  for (const dateKey of keys) {
    const dayObj = raw[dateKey];
    if (!isPlainObject(dayObj)) continue;
    const cleanDay: Record<string, AgentDailyCheck> = {};
    let agentCount = 0;
    for (const agentId of Object.keys(dayObj)) {
      if (agentCount >= 32) break;
      if (FORBIDDEN_KEYS.has(agentId) || !AGENT_ID_RE.test(agentId)) continue;
      const entry = dayObj[agentId];
      if (!isPlainObject(entry)) continue;
      const status: AgentDailyStatus =
        typeof entry.status === 'string' && VALID_AGENT_STATUSES.has(entry.status)
          ? (entry.status as AgentDailyStatus)
          : 'ok';
      cleanDay[agentId] = {
        status,
        ownerVerified: entry.ownerVerified === true,
        note: sanitizeDisplayText(entry.note, MAX_NOTE_LENGTH),
      };
      agentCount++;
    }
    out[dateKey] = cleanDay;
  }
  return out;
}

function sanitizeConfirmItem(raw: unknown): ConfirmItem | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || raw.id.length === 0 || raw.id.length > 48 || FORBIDDEN_KEYS.has(raw.id)) {
    return null;
  }
  const id = sanitizeDisplayText(raw.id, 48);
  if (!id || id !== raw.id) return null;

  const agentId = typeof raw.agentId === 'string' && AGENT_ID_RE.test(raw.agentId) && !FORBIDDEN_KEYS.has(raw.agentId)
    ? raw.agentId
    : 'commander';
  const category: ConfirmCategory =
    typeof raw.category === 'string' && VALID_CATEGORIES.has(raw.category)
      ? (raw.category as ConfirmCategory)
      : 'ops';
  const severity: ConfirmSeverity =
    typeof raw.severity === 'string' && VALID_SEVERITIES.has(raw.severity)
      ? (raw.severity as ConfirmSeverity)
      : 'medium';
  const decision: ConfirmDecision =
    typeof raw.decision === 'string' && VALID_DECISIONS.has(raw.decision)
      ? (raw.decision as ConfirmDecision)
      : 'pending';

  const title = sanitizeDisplayText(raw.title, 140);
  if (!title) return null;

  return {
    id,
    agentId,
    category,
    severity,
    title,
    symptom: sanitizeDisplayText(raw.symptom, 300),
    proposedFix: sanitizeDisplayText(raw.proposedFix, 300),
    impact: sanitizeDisplayText(raw.impact, 220),
    decision,
    ownerMemo: sanitizeDisplayText(raw.ownerMemo, MAX_MEMO_LENGTH),
    createdAt: sanitizeDisplayText(raw.createdAt, 40) || nowIso(),
    updatedAt: sanitizeDisplayText(raw.updatedAt, 40) || nowIso(),
  };
}

function sanitizeConfirmQueue(raw: unknown, fallback: ConfirmItem[]): ConfirmItem[] {
  if (!Array.isArray(raw)) return fallback;
  const out: ConfirmItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (out.length >= MAX_CONFIRM_ITEMS) break;
    const clean = sanitizeConfirmItem(item);
    if (!clean || seen.has(clean.id)) continue;
    seen.add(clean.id);
    out.push(clean);
  }
  return out;
}

interface OpsReviewState {
  morningRoutineByDate: Record<string, Record<string, boolean>>;
  agentChecksByDate: Record<string, Record<string, AgentDailyCheck>>;
  confirmQueue: ConfirmItem[];

  toggleMorningStep: (stepId: MorningRoutineStep['id'], dateKey?: string) => boolean;
  setAgentStatus: (agentId: string, status: AgentDailyStatus, dateKey?: string) => void;
  toggleAgentVerified: (agentId: string, dateKey?: string) => boolean;
  setAgentNote: (agentId: string, note: string, dateKey?: string) => void;
  verifyAllAgentsToday: (agentIds: string[], dateKey?: string) => void;

  setItemDecision: (id: string, decision: ConfirmDecision) => void;
  setItemMemo: (id: string, memo: string) => void;
  addConfirmItem: (input: NewConfirmItemInput) => ConfirmItem | null;
  flagAgentIssue: (agentId: string, agentName: string, symptom: string) => ConfirmItem | null;
}

export const useOpsReviewStore = create<OpsReviewState>()(
  persist(
    (set, get) => ({
      morningRoutineByDate: {},
      agentChecksByDate: {},
      confirmQueue: INITIAL_CONFIRM_QUEUE,

      toggleMorningStep: (stepId, dateKey = getTodayKstKey()) => {
        if (!VALID_ROUTINE_IDS.has(stepId) || !DATE_KEY_RE.test(dateKey) || FORBIDDEN_KEYS.has(dateKey)) {
          return false;
        }
        const day = get().morningRoutineByDate[dateKey] ?? {};
        const nextVal = !day[stepId];
        set((s) => ({
          morningRoutineByDate: pruneDateRecord({
            ...s.morningRoutineByDate,
            [dateKey]: { ...day, [stepId]: nextVal },
          }),
        }));
        return nextVal;
      },

      setAgentStatus: (agentId, status, dateKey = getTodayKstKey()) => {
        if (
          !AGENT_ID_RE.test(agentId) ||
          FORBIDDEN_KEYS.has(agentId) ||
          !VALID_AGENT_STATUSES.has(status) ||
          !DATE_KEY_RE.test(dateKey)
        ) {
          return;
        }
        set((s) => {
          const day = s.agentChecksByDate[dateKey] ?? {};
          const prev = day[agentId] ?? { status: 'ok' as AgentDailyStatus, ownerVerified: false, note: '' };
          return {
            agentChecksByDate: pruneDateRecord({
              ...s.agentChecksByDate,
              [dateKey]: {
                ...day,
                [agentId]: { ...prev, status },
              },
            }),
          };
        });
      },

      toggleAgentVerified: (agentId, dateKey = getTodayKstKey()) => {
        if (!AGENT_ID_RE.test(agentId) || FORBIDDEN_KEYS.has(agentId) || !DATE_KEY_RE.test(dateKey)) {
          return false;
        }
        const day = get().agentChecksByDate[dateKey] ?? {};
        const prev = day[agentId] ?? { status: 'ok' as AgentDailyStatus, ownerVerified: false, note: '' };
        const nextVal = !prev.ownerVerified;
        set((s) => ({
          agentChecksByDate: pruneDateRecord({
            ...s.agentChecksByDate,
            [dateKey]: {
              ...day,
              [agentId]: { ...prev, ownerVerified: nextVal },
            },
          }),
        }));
        return nextVal;
      },

      setAgentNote: (agentId, note, dateKey = getTodayKstKey()) => {
        if (!AGENT_ID_RE.test(agentId) || FORBIDDEN_KEYS.has(agentId) || !DATE_KEY_RE.test(dateKey)) {
          return;
        }
        const cleanNote = sanitizeUserText(note, MAX_NOTE_LENGTH);
        set((s) => {
          const day = s.agentChecksByDate[dateKey] ?? {};
          const prev = day[agentId] ?? { status: 'ok' as AgentDailyStatus, ownerVerified: false, note: '' };
          return {
            agentChecksByDate: pruneDateRecord({
              ...s.agentChecksByDate,
              [dateKey]: {
                ...day,
                [agentId]: { ...prev, note: cleanNote },
              },
            }),
          };
        });
      },

      verifyAllAgentsToday: (agentIds, dateKey = getTodayKstKey()) => {
        if (!DATE_KEY_RE.test(dateKey)) return;
        set((s) => {
          const day = { ...(s.agentChecksByDate[dateKey] ?? {}) };
          for (const id of agentIds) {
            if (!AGENT_ID_RE.test(id) || FORBIDDEN_KEYS.has(id)) continue;
            const prev = day[id] ?? { status: 'ok' as AgentDailyStatus, ownerVerified: false, note: '' };
            day[id] = { ...prev, ownerVerified: true };
          }
          return {
            agentChecksByDate: pruneDateRecord({
              ...s.agentChecksByDate,
              [dateKey]: day,
            }),
          };
        });
      },

      setItemDecision: (id, decision) => {
        if (!VALID_DECISIONS.has(decision)) return;
        const ts = nowIso();
        set((s) => ({
          confirmQueue: s.confirmQueue.map((item) =>
            item.id === id ? { ...item, decision, updatedAt: ts } : item
          ),
        }));
      },

      setItemMemo: (id, memo) => {
        const cleanMemo = sanitizeUserText(memo, MAX_MEMO_LENGTH);
        const ts = nowIso();
        set((s) => ({
          confirmQueue: s.confirmQueue.map((item) =>
            item.id === id ? { ...item, ownerMemo: cleanMemo, updatedAt: ts } : item
          ),
        }));
      },

      addConfirmItem: (input) => {
        const title = sanitizeUserText(input.title, 140);
        if (!title) return null;
        const current = get().confirmQueue;
        const agentId = AGENT_ID_RE.test(input.agentId) && !FORBIDDEN_KEYS.has(input.agentId)
          ? input.agentId
          : 'commander';
        const category: ConfirmCategory = VALID_CATEGORIES.has(input.category) ? input.category : 'ops';
        const severity: ConfirmSeverity = VALID_SEVERITIES.has(input.severity) ? input.severity : 'medium';
        const ts = nowIso();
        const created: ConfirmItem = {
          id: nextConfirmId(current),
          agentId,
          category,
          severity,
          title,
          symptom: sanitizeUserText(input.symptom, 300) || '오전 대표 점검 중 개선 필요 항목으로 등록됨',
          proposedFix: sanitizeUserText(input.proposedFix, 300) || '담당 에이전트 원인 분석 및 패치 PR 작성 후 QA 100% 통과 시 반영',
          impact: sanitizeUserText(input.impact, 220) || '서비스 안정성 및 무인 운영 완성도 개선',
          decision: 'pending',
          ownerMemo: '',
          createdAt: ts,
          updatedAt: ts,
        };
        set((s) => ({
          confirmQueue: [created, ...s.confirmQueue].slice(0, MAX_CONFIRM_ITEMS),
        }));
        return created;
      },

      flagAgentIssue: (agentId, agentName, symptom) => {
        const safeName = sanitizeUserText(agentName, 60) || agentId;
        const safeSymptom = sanitizeUserText(symptom, 240) || '일일 점검 기준 미달 또는 이상 징후 감지';
        const today = getTodayKstKey();
        return get().addConfirmItem({
          agentId,
          category: agentId === 'secops' ? 'security' : agentId === 'sre-dev' ? 'infra' : 'ops',
          severity: agentId === 'secops' || agentId === 'sre-dev' ? 'high' : 'medium',
          title: `[${today}] ${safeName} 일일 업무 이상 · 개선 조치 필요`,
          symptom: safeSymptom,
          proposedFix: `${safeName} 실행 로그 및 실패 원인 진단 후 자동 복구/패치 PR 생성`,
          impact: `${safeName} 24×7 정상 기준 복원 및 익일 무인 크론 안정화`,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => ({
        getItem: (name) => {
          try {
            return window.localStorage.getItem(name);
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          try {
            window.localStorage.setItem(name, value);
          } catch {
            // Gracefully handle QuotaExceededError or private-mode restriction (SEC-08)
          }
        },
        removeItem: (name) => {
          try {
            window.localStorage.removeItem(name);
          } catch {
            // ignore
          }
        },
      })),
      merge: (persistedState, currentState) => {
        // SEC-05: Treat persisted storage as untrusted input — block prototype pollution & validate every nested element.
        if (!isPlainObject(persistedState)) return currentState;
        const p = persistedState;
        return {
          ...currentState,
          morningRoutineByDate: sanitizeMorningRoutineByDate(
            p.morningRoutineByDate,
            currentState.morningRoutineByDate
          ),
          agentChecksByDate: sanitizeAgentChecksByDate(p.agentChecksByDate, currentState.agentChecksByDate),
          confirmQueue: sanitizeConfirmQueue(p.confirmQueue, currentState.confirmQueue),
        };
      },
    }
  )
);
