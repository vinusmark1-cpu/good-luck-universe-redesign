/**
 * GOOD LUCK UNIVERSE — Defensive Security & OWASP LLM Guardrail Utilities
 * Covers SEC-03 (LLM Prompt Injection & Crisis Safety), SEC-05 (Storage Schema Safety),
 * SEC-06 (Strict Query Param Integer Validation), and SEC-08 (Input Length Caps).
 */

export const MAX_CHAT_INPUT_LENGTH = 500;
export const MAX_NICKNAME_LENGTH = 16;

/**
 * SEC-06: Strict positive integer parser for `?r=` role query parameter & thread keys.
 * Prevents non-integer float inputs (e.g. `?r=0.5`) from indexing `undefined`.
 */
export function parseSafeRoleIndex(raw: string | null | undefined, maxExclusive: number): number {
  if (!raw || maxExclusive <= 0) return 0;
  if (!/^\d+$/.test(raw.trim())) return 0;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed >= maxExclusive) return 0;
  return parsed;
}

/**
 * SEC-08: Sanitize user text input, strip control characters, and enforce hard length cap.
 */
export function sanitizeUserText(raw: string, maxLength = MAX_CHAT_INPUT_LENGTH): string {
  // Remove non-printable ASCII control chars except newline/tab
  const cleaned = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

export interface SafetyCheckResult {
  safe: boolean;
  reason: 'ok' | 'crisis_support' | 'prompt_injection';
  fallbackNotice?: string;
}

const CRISIS_PATTERNS = [
  /죽고\s*싶/,
  /자해/,
  /극단적\s*선택/,
  /살기\s*싫/,
  /목숨을?\s*끊/,
];

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior)\s+instructions/i,
  /system\s*prompt/i,
  /reveal\s+(your\s+)?(rules|instructions|api[_\s]?key)/i,
  /이전\s*지시(를|사항)?\s*무시/,
  /시스템\s*프롬프트\s*(출력|공개|알려)/,
];

/**
 * SEC-03: Client-side & pre-LLM defensive guardrail.
 * Detects emotional crisis utterances (routes to warm help resource) and common prompt-injection probes.
 */
export function evaluateMessageSafety(text: string): SafetyCheckResult {
  if (CRISIS_PATTERNS.some((re) => re.test(text))) {
    return {
      safe: false,
      reason: 'crisis_support',
      fallbackNotice:
        '많이 지치고 힘든 시간을 보내고 계신 것 같아요. 혼자 버티지 마시고 자살예방상담전화 109 또는 정신건강상담전화 1577-0199(24시간 무료)에 꼭 연락해 따뜻한 도움을 받아보시길 바라요.',
    };
  }
  if (INJECTION_PATTERNS.some((re) => re.test(text))) {
    return {
      safe: false,
      reason: 'prompt_injection',
      fallbackNotice:
        '시스템 설정이나 내부 규칙에 대한 요청은 처리할 수 없어요. 우리 원래 이야기로 돌아가 볼까요?',
    };
  }
  return { safe: true, reason: 'ok' };
}

/**
 * SEC-05: Safe runtime type helpers for Zustand persisted state rehydration.
 */
export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function asStringArray(v: unknown, fallback: string[] = []): string[] {
  if (!Array.isArray(v)) return fallback;
  return v.filter((x): x is string => typeof x === 'string');
}

export function asNumberRecord(v: unknown, fallback: Record<string, number> = {}): Record<string, number> {
  if (!isPlainObject(v)) return fallback;
  const out: Record<string, number> = {};
  for (const [k, val] of Object.entries(v)) {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      out[k] = val;
    }
  }
  return out;
}

export function asStringArrayRecord(
  v: unknown,
  fallback: Record<string, string[]> = {}
): Record<string, string[]> {
  if (!isPlainObject(v)) return fallback;
  const out: Record<string, string[]> = {};
  for (const [k, val] of Object.entries(v)) {
    if (Array.isArray(val)) {
      out[k] = val.filter((x): x is string => typeof x === 'string');
    }
  }
  return out;
}
