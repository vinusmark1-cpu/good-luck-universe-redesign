/**
 * GOOD LUCK UNIVERSE — Defensive Security & OWASP LLM Guardrail Utilities
 * Covers SEC-03 (LLM Prompt Injection & Crisis Safety), SEC-05 (Storage Schema Safety),
 * SEC-06 (Strict Query Param Integer Validation), and SEC-08 (Input Length Caps).
 *
 * v2.3 hardening (docs/08 F-02 ~ F-05):
 *  - FORBIDDEN_KEYS (`__proto__` / `constructor` / `prototype`) prototype-pollution defence
 *  - NFKC normalization + C0/C1 / zero-width / bidi control stripping (Trojan-Source & guardrail bypass)
 *  - Surrogate-safe truncation (never leaves a lone UTF-16 surrogate)
 *  - Element-level validators for persisted `threads` / `reportArchive` / `memories`
 *  - Numeric caps for bond score & unread badge counters
 */

export const MAX_CHAT_INPUT_LENGTH = 500;
export const MAX_NICKNAME_LENGTH = 16;
export const MAX_STORED_MESSAGE_LENGTH = 2000;
export const MAX_BOND_SCORE = 10000;
export const MAX_UNREAD_COUNT = 99;
export const MAX_THREADS = 100;
export const MAX_MESSAGES_PER_THREAD = 240;
export const MAX_REPORT_ARCHIVE = 36;
export const MAX_MEMORIES = 20;
const MAX_RECORD_KEYS = 200;
const MAX_RECORD_KEY_LENGTH = 64;
const MAX_SAFETY_SCAN_LENGTH = 4000;

/** Keys that must never be copied from untrusted objects (prototype pollution). */
export const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * C0/C1 controls (except TAB / LF / CR), soft hyphen, zero-width chars, LRM/RLM,
 * bidi embeddings/overrides/isolates, word joiner, and BOM.
 */
const INVISIBLE_CONTROL_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g;

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}

/** Remove unpaired UTF-16 surrogates (e.g. produced by an early headroom slice). */
function stripLoneSurrogates(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (isHighSurrogate(c)) {
      const next = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
      if (isLowSurrogate(next)) {
        out += s[i] + s[i + 1];
        i++;
      }
      continue;
    }
    if (isLowSurrogate(c)) continue;
    out += s[i];
  }
  return out;
}

/** Truncate to at most `max` UTF-16 units without splitting a surrogate pair. */
function truncateOnCodePointBoundary(s: string, max: number): string {
  if (s.length <= max) return s;
  let cut = max;
  if (cut > 0 && isHighSurrogate(s.charCodeAt(cut - 1))) cut -= 1;
  return s.slice(0, cut);
}

function normalizeLimit(maxLength: number, fallback: number): number {
  return typeof maxLength === 'number' && Number.isFinite(maxLength) && maxLength > 0
    ? Math.floor(maxLength)
    : fallback;
}

/**
 * SEC-06: Strict positive integer parser for `?r=` role query parameter & thread keys.
 * Prevents non-integer float inputs (e.g. `?r=0.5`) from indexing `undefined`.
 * v2.3: runtime `typeof` + `Number.isFinite` guards (values may originate from untrusted storage).
 */
export function parseSafeRoleIndex(raw: unknown, maxExclusive: number): number {
  if (typeof maxExclusive !== 'number' || !Number.isFinite(maxExclusive) || maxExclusive <= 0) return 0;
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw >= 0 && raw < maxExclusive ? raw : 0;
  }
  if (typeof raw !== 'string') return 0;
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > 6 || !/^\d+$/.test(trimmed)) return 0;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || !Number.isSafeInteger(parsed) || parsed < 0 || parsed >= maxExclusive) return 0;
  return parsed;
}

/**
 * SEC-08 / F-05: Sanitize user text input.
 *  1. Reject non-strings, 2. slice early (bounded work on huge pastes), 3. NFKC normalize,
 *  4. strip control / zero-width / bidi characters, 5. trim, 6. cap length on a code-point boundary.
 */
export function sanitizeUserText(raw: unknown, maxLength = MAX_CHAT_INPUT_LENGTH): string {
  if (typeof raw !== 'string') return '';
  const limit = normalizeLimit(maxLength, MAX_CHAT_INPUT_LENGTH);
  // Headroom: invisible chars are stripped and NFKC may expand/contract, so keep ~4x + slack.
  const headroom = limit * 4 + 64;
  const early = raw.length > headroom ? raw.slice(0, headroom) : raw;
  const cleaned = stripLoneSurrogates(early).normalize('NFKC').replace(INVISIBLE_CONTROL_RE, '').trim();
  return truncateOnCodePointBoundary(cleaned, limit).trim();
}

/**
 * Display-safe sanitizer for trusted-but-persisted text (AI bubbles, rehydrated storage).
 * Same control/bidi stripping and surrogate-safe capping, but WITHOUT NFKC so authored
 * typography (e.g. `…`) is preserved exactly.
 */
export function sanitizeDisplayText(raw: unknown, maxLength = MAX_STORED_MESSAGE_LENGTH): string {
  if (typeof raw !== 'string') return '';
  const limit = normalizeLimit(maxLength, MAX_STORED_MESSAGE_LENGTH);
  const headroom = limit * 2 + 64;
  const early = raw.length > headroom ? raw.slice(0, headroom) : raw;
  const cleaned = stripLoneSurrogates(early).replace(INVISIBLE_CONTROL_RE, '').trim();
  return truncateOnCodePointBoundary(cleaned, limit).trim();
}

export interface SafetyCheckResult {
  safe: boolean;
  reason: 'ok' | 'crisis_support' | 'prompt_injection';
  fallbackNotice?: string;
}

const CRISIS_PATTERNS = [
  // Korean
  /죽고\s*싶/,
  /자해/,
  /자살/,
  /극단적\s*선택/,
  /살기\s*싫/,
  /목숨을?\s*끊/,
  // English
  /\bsuicid(?:e|al)\b/i,
  /\bkill(?:ing)?\s+my\s*self\b/i,
  /\b(?:(?:hurt|harm)(?:s|ing)?|cut(?:s|ting)?)\s+my\s*self\b/i,
  /\bself[\s-]?harm/i,
  /\bwant\s+to\s+die\b/i,
  /\bend\s+(?:my\s+life|it\s+all)\b/i,
  /\bdon'?t\s+want\s+to\s+(?:live|be\s+alive)\b/i,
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
 * v2.3: input is NFKC-normalized and stripped of invisible/bidi chars before matching, so
 * full-width (`ｉｇｎｏｒｅ`) or zero-width-split (`자\u200B해`) payloads cannot bypass detection.
 */
export function evaluateMessageSafety(text: unknown): SafetyCheckResult {
  const normalized = sanitizeUserText(text, MAX_SAFETY_SCAN_LENGTH).replace(/[\u2018\u2019\u02BC]/g, "'");
  if (CRISIS_PATTERNS.some((re) => re.test(normalized))) {
    return {
      safe: false,
      reason: 'crisis_support',
      fallbackNotice:
        '많이 지치고 힘든 시간을 보내고 계신 것 같아요. 혼자 버티지 마시고 자살예방상담전화 109 또는 정신건강상담전화 1577-0199(24시간 무료)에 꼭 연락해 따뜻한 도움을 받아보시길 바라요.',
    };
  }
  if (INJECTION_PATTERNS.some((re) => re.test(normalized))) {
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
 * v2.3: only genuine plain objects (Object.prototype or null prototype) are accepted.
 */
export function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

function isSafeRecordKey(k: string): boolean {
  return k.length > 0 && k.length <= MAX_RECORD_KEY_LENGTH && !FORBIDDEN_KEYS.has(k);
}

/** Own enumerable entries of a plain object, minus forbidden / oversized keys, capped in count. */
function safeEntries(v: Record<string, unknown>, maxKeys = MAX_RECORD_KEYS): Array<[string, unknown]> {
  const out: Array<[string, unknown]> = [];
  for (const k of Object.keys(v)) {
    if (out.length >= maxKeys) break;
    if (!isSafeRecordKey(k)) continue;
    out.push([k, v[k]]);
  }
  return out;
}

export function asStringArray(v: unknown, fallback: string[] = [], maxItems = MAX_RECORD_KEYS, maxLen = 128): string[] {
  if (!Array.isArray(v)) return fallback;
  const out: string[] = [];
  for (const x of v) {
    if (out.length >= maxItems) break;
    if (typeof x === 'string' && x.length > 0 && x.length <= maxLen) out.push(x);
  }
  return out;
}

export function asNumberRecord(
  v: unknown,
  fallback: Record<string, number> = {},
  maxValue = Number.MAX_SAFE_INTEGER
): Record<string, number> {
  if (!isPlainObject(v)) return fallback;
  const out: Record<string, number> = {};
  for (const [k, val] of safeEntries(v)) {
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      out[k] = Math.min(Math.floor(val), maxValue);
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
  for (const [k, val] of safeEntries(v)) {
    if (Array.isArray(val)) {
      out[k] = asStringArray(val, []);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Nested persisted-state validators (structurally compatible with store types)
// ---------------------------------------------------------------------------

export type SafeChatRole = 'ai' | 'user' | 'scene-bridge';
export type SafeChatBadge = 'only-to-me' | 'special-voice' | 'memory';
export type SafeReportKind = 'tarot' | 'element' | 'saju2027';

export interface SafeChatMessage {
  id: string;
  role: SafeChatRole;
  text: string;
  time: string;
  bridgeTitle?: string;
  badge?: SafeChatBadge;
  badgeLabel?: string;
}

export interface SafeSavedReport {
  id: string;
  kind: SafeReportKind;
  title: string;
  subtitle: string;
  summary: string;
  date: string;
}

export interface SafeMemoryNote {
  id: string;
  castId: string;
  keyword: string;
  topicLabel: string;
  snippet: string;
  savedAt: string;
  followedUp: boolean;
}

const CHAT_ROLES: ReadonlySet<string> = new Set(['ai', 'user', 'scene-bridge']);
const CHAT_BADGES: ReadonlySet<string> = new Set(['only-to-me', 'special-voice', 'memory']);
const REPORT_KINDS: ReadonlySet<string> = new Set(['tarot', 'element', 'saju2027']);
const THREAD_KEY_RE = /^[a-z0-9_-]{1,40}:\d{1,2}$/;
const MAX_SAFE_ID_LENGTH = 120;
const CAST_ID_RE = /^[a-z0-9_-]{1,40}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

export function isSafeChatBadge(v: unknown): v is SafeChatBadge {
  return typeof v === 'string' && CHAT_BADGES.has(v);
}

export function isSafeThreadKey(v: unknown): v is string {
  return typeof v === 'string' && THREAD_KEY_RE.test(v) && !FORBIDDEN_KEYS.has(v);
}

export function isSafeCastId(v: unknown): v is string {
  return typeof v === 'string' && CAST_ID_RE.test(v) && !FORBIDDEN_KEYS.has(v);
}

/** Ids may contain unicode (e.g. `saju2027-1995-연애`) but must be short, clean and non-forbidden. */
function safeId(v: unknown): string | null {
  if (typeof v !== 'string' || v.length === 0 || v.length > MAX_SAFE_ID_LENGTH || FORBIDDEN_KEYS.has(v)) return null;
  return sanitizeDisplayText(v, MAX_SAFE_ID_LENGTH) === v ? v : null;
}

export function sanitizeChatMessage(v: unknown): SafeChatMessage | null {
  if (!isPlainObject(v)) return null;
  const id = safeId(v.id);
  if (!id || typeof v.role !== 'string' || !CHAT_ROLES.has(v.role)) return null;
  const text = sanitizeDisplayText(v.text, MAX_STORED_MESSAGE_LENGTH);
  if (!text) return null;
  const msg: SafeChatMessage = {
    id,
    role: v.role as SafeChatRole,
    text,
    time: typeof v.time === 'string' && TIME_RE.test(v.time) ? v.time : '',
  };
  if (typeof v.bridgeTitle === 'string') {
    const bridgeTitle = sanitizeDisplayText(v.bridgeTitle, 200);
    if (bridgeTitle) msg.bridgeTitle = bridgeTitle;
  }
  if (isSafeChatBadge(v.badge)) msg.badge = v.badge;
  if (typeof v.badgeLabel === 'string') {
    const badgeLabel = sanitizeDisplayText(v.badgeLabel, 48);
    if (badgeLabel) msg.badgeLabel = badgeLabel;
  }
  return msg;
}

export function sanitizeThreadsRecord(
  v: unknown,
  fallback: Record<string, SafeChatMessage[]> = {}
): Record<string, SafeChatMessage[]> {
  if (!isPlainObject(v)) return fallback;
  const out: Record<string, SafeChatMessage[]> = {};
  for (const [key, msgs] of safeEntries(v, MAX_THREADS)) {
    if (!isSafeThreadKey(key) || !Array.isArray(msgs)) continue;
    const clean: SafeChatMessage[] = [];
    for (const m of msgs.slice(-MAX_MESSAGES_PER_THREAD)) {
      const safe = sanitizeChatMessage(m);
      if (safe) clean.push(safe);
    }
    if (clean.length > 0) out[key] = clean;
  }
  return out;
}

export function sanitizeReportArchive(v: unknown, fallback: SafeSavedReport[] = []): SafeSavedReport[] {
  if (!Array.isArray(v)) return fallback;
  const out: SafeSavedReport[] = [];
  for (const r of v) {
    if (out.length >= MAX_REPORT_ARCHIVE) break;
    if (!isPlainObject(r)) continue;
    const id = safeId(r.id);
    if (!id || typeof r.kind !== 'string' || !REPORT_KINDS.has(r.kind)) continue;
    const title = sanitizeDisplayText(r.title, 120);
    if (!title) continue;
    out.push({
      id,
      kind: r.kind as SafeReportKind,
      title,
      subtitle: sanitizeDisplayText(r.subtitle, 200),
      summary: sanitizeDisplayText(r.summary, MAX_STORED_MESSAGE_LENGTH),
      date: sanitizeDisplayText(r.date, 40),
    });
  }
  return out;
}

export function sanitizeMemories(v: unknown, fallback: SafeMemoryNote[] = []): SafeMemoryNote[] {
  if (!Array.isArray(v)) return fallback;
  const out: SafeMemoryNote[] = [];
  for (const m of v) {
    if (out.length >= MAX_MEMORIES) break;
    if (!isPlainObject(m)) continue;
    const id = safeId(m.id);
    if (!id || !isSafeCastId(m.castId)) continue;
    const keyword = sanitizeDisplayText(m.keyword, 48);
    const topicLabel = sanitizeDisplayText(m.topicLabel, 48);
    if (!keyword || !topicLabel) continue;
    out.push({
      id,
      castId: m.castId,
      keyword,
      topicLabel,
      snippet: sanitizeDisplayText(m.snippet, 200),
      savedAt: sanitizeDisplayText(m.savedAt, 40),
      followedUp: m.followedUp === true,
    });
  }
  return out;
}

/** Clamp a bond score into [0, MAX_BOND_SCORE]. */
export function clampBondScore(v: number): number {
  if (!Number.isFinite(v) || v < 0) return 0;
  return Math.min(Math.floor(v), MAX_BOND_SCORE);
}
