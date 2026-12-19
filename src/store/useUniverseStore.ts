import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { getBondStage, getCastById, StoryEnding } from '../data/universe';
import { MEMORY_TRIGGERS, MOMENTS } from '../data/proactive';
import {
  asNumberRecord,
  asStringArray,
  asStringArrayRecord,
  clampBondScore,
  evaluateMessageSafety,
  isPlainObject,
  isSafeCastId,
  isSafeChatBadge,
  isSafeThreadKey,
  MAX_BOND_SCORE,
  MAX_CHAT_INPUT_LENGTH,
  MAX_MEMORIES,
  MAX_MESSAGES_PER_THREAD,
  MAX_NICKNAME_LENGTH,
  MAX_REPORT_ARCHIVE,
  MAX_STORED_MESSAGE_LENGTH,
  MAX_UNREAD_COUNT,
  sanitizeDisplayText,
  sanitizeMemories,
  sanitizeReportArchive,
  sanitizeThreadsRecord,
  sanitizeUserText,
} from '../lib/security';

const DEFAULT_NICKNAME = '여행자';

/** F-05: NFKC + control/bidi stripped nickname, capped at 16 chars, never empty. */
function sanitizeNickname(raw: unknown): string {
  return sanitizeUserText(raw, MAX_NICKNAME_LENGTH) || DEFAULT_NICKNAME;
}

export interface ChatMessage {
  id: string;
  role: 'ai' | 'user' | 'scene-bridge';
  text: string;
  time: string;
  bridgeTitle?: string;
  badge?: 'only-to-me' | 'special-voice' | 'memory';
  badgeLabel?: string;
}

export interface SavedReport {
  id: string;
  kind: 'tarot' | 'element' | 'saju2027';
  title: string;
  subtitle: string;
  summary: string;
  date: string;
}

export interface MemoryNote {
  id: string;
  castId: string;
  keyword: string;
  topicLabel: string;
  snippet: string;
  savedAt: string;
  followedUp: boolean;
}

interface UniverseState {
  nickname: string;
  theme: 'dark' | 'light';
  lang: 'ko' | 'en';
  reducedMotion: boolean;
  soundEnabled: boolean;
  savedCastIds: string[];
  bonds: Record<string, number>;
  threads: Record<string, ChatMessage[]>;
  lastThreadKey: string | null;
  unlockedEndings: Record<string, string[]>;
  dailyTarot: { dateKey: string; cardId: string } | null;
  reportArchive: SavedReport[];
  claimedCoupons: string[];
  claimedLetters: string[];
  waitlistStores: string[];

  // Phase 4A Proactive Engagement State
  unreadProactive: Record<string, number>;
  viewedMomentIds: string[];
  memories: MemoryNote[];
  scheduledReminders: Record<string, string[]>;
  collectedPhotocards: string[];
  pendingRewardCastId: string | null;

  setNickname: (name: string) => void;
  toggleTheme: () => void;
  toggleLang: () => void;
  toggleReducedMotion: () => void;
  toggleSound: () => void;
  toggleSaveCast: (castId: string) => boolean;
  ensureThread: (castId: string, roleIdx: number) => string;
  markThreadRead: (castId: string) => void;
  appendUserMessage: (castId: string, roleIdx: number, userText: string) => {
    /** True when the guardrail blocked the turn (crisis / injection / empty after sanitization). */
    blocked: boolean;
    memorySaved: MemoryNote | null;
    reply1: string;
    reply2: string | null;
    isSpecialBadge: boolean;
  };
  appendAiBubble: (
    castId: string,
    roleIdx: number,
    text: string,
    opts?: { badge?: 'only-to-me' | 'special-voice' | 'memory'; badgeLabel?: string; incrementBond?: boolean }
  ) => { leveledUp: boolean; newStage: string; unlockedPhoto: boolean };
  injectSceneBridge: (castId: string, roleIdx: number, ending: StoryEnding) => void;
  injectMomentReply: (castId: string, userReply: string) => { accepted: boolean; blocked: boolean };
  triggerMemoryCallbackIfDue: (castId: string, roleIdx: number) => MemoryNote | null;
  markMomentViewed: (castId: string) => void;
  toggleReminder: (castId: string, presetId: string) => boolean;
  dismissRewardModal: () => void;
  deleteThread: (threadKey: string) => void;
  unlockEnding: (storyId: string, endingKey: string) => void;
  drawDailyTarot: (cardId: string, report: SavedReport) => void;
  saveReport: (report: SavedReport) => void;
  claimCoupon: (code: string) => boolean;
  claimLetter: (castId: string) => void;
  registerWaitlist: (store: string) => void;
  resetAllData: () => void;
}

function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function pickScriptedReply(castId: string, userText: string, turnCount: number): { reply1: string; reply2: string | null } {
  const cast = getCastById(castId);
  const lower = userText.toLowerCase();
  for (const item of cast.scriptedReplies) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return {
        reply1: item.reply,
        reply2:
          turnCount % 2 === 0
            ? '혹시 이 이야기, 조금 더 깊이 나눠보고 싶은 부분 있나요?'
            : null,
      };
    }
  }
  const base = cast.fallbackReplies[turnCount % cast.fallbackReplies.length];
  const follow =
    turnCount % 2 === 1
      ? `오늘 밤엔 ${cast.koName}가 끝까지 곁에 있어 줄게요.`
      : null;
  return { reply1: base, reply2: follow };
}

export const useUniverseStore = create<UniverseState>()(
  persist(
    (set, get) => ({
      nickname: '여행자',
      theme: 'dark',
      lang: 'ko',
      reducedMotion: false,
      soundEnabled: true,
      savedCastIds: [],
      bonds: {},
      threads: {},
      lastThreadKey: null,
      unlockedEndings: {},
      dailyTarot: null,
      reportArchive: [],
      claimedCoupons: [],
      claimedLetters: [],
      waitlistStores: [],

      // Start with 2 live proactive unread DMs so unread badges feel alive immediately
      unreadProactive: { seoha: 1, haneul: 1 },
      viewedMomentIds: [],
      memories: [],
      scheduledReminders: {},
      collectedPhotocards: [],
      pendingRewardCastId: null,

      setNickname: (name) => set({ nickname: sanitizeNickname(name) }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      toggleLang: () => set((s) => ({ lang: s.lang === 'ko' ? 'en' : 'ko' })),
      toggleReducedMotion: () => set((s) => ({ reducedMotion: !s.reducedMotion })),
      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),

      toggleSaveCast: (castId) => {
        const exists = get().savedCastIds.includes(castId);
        set((s) => ({
          savedCastIds: exists
            ? s.savedCastIds.filter((id) => id !== castId)
            : [...s.savedCastIds, castId],
        }));
        return !exists;
      },

      ensureThread: (castId, roleIdx) => {
        const key = `${castId}:${roleIdx}`;
        const existing = get().threads[key];
        if (!existing || existing.length === 0) {
          const cast = getCastById(castId);
          const role = cast.roles[roleIdx] ?? cast.roles[0];
          const initMsg: ChatMessage = {
            id: `init-${Date.now()}`,
            role: 'ai',
            text: role.greeting,
            time: nowTimeStr(),
            badge: 'only-to-me',
            badgeLabel: '나에게만',
          };
          set((s) => ({
            threads: { ...s.threads, [key]: [initMsg] },
          }));
        }
        return key;
      },

      markThreadRead: (castId) =>
        set((s) => {
          if (!s.unreadProactive[castId]) return s;
          const next = { ...s.unreadProactive };
          delete next[castId];
          return { unreadProactive: next };
        }),

      appendUserMessage: (castId, roleIdx, rawUserText) => {
        const userText = sanitizeUserText(rawUserText, MAX_CHAT_INPUT_LENGTH);
        if (!userText) {
          // Input consisted solely of invisible/control characters — reject without mutating state.
          return { blocked: true, memorySaved: null, reply1: '', reply2: null, isSpecialBadge: false };
        }
        const key = get().ensureThread(castId, roleIdx);
        const prevMsgs = get().threads[key] ?? [];
        const userMsg: ChatMessage = {
          id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          text: userText,
          time: nowTimeStr(),
        };

        const safety = evaluateMessageSafety(userText);
        if (!safety.safe) {
          set((s) => ({
            threads: { ...s.threads, [key]: [...prevMsgs, userMsg].slice(-MAX_MESSAGES_PER_THREAD) },
            lastThreadKey: key,
          }));
          return {
            blocked: true,
            memorySaved: null,
            reply1: safety.fallbackNotice ?? '',
            reply2: null,
            isSpecialBadge: false,
          };
        }

        // Episodic Memory Extraction (BloomingTalk-style life event tracking)
        let memorySaved: MemoryNote | null = null;
        const matchedTrigger = MEMORY_TRIGGERS.find((t) => userText.includes(t.keyword));
        if (matchedTrigger) {
          const already = get().memories.some(
            (m) => m.castId === castId && m.keyword === matchedTrigger.keyword && !m.followedUp
          );
          if (!already) {
            memorySaved = {
              id: `mem-${Date.now()}`,
              castId,
              keyword: matchedTrigger.keyword,
              topicLabel: matchedTrigger.topicLabel,
              snippet: userText.slice(0, 40),
              savedAt: getTodayKey(),
              followedUp: false,
            };
          }
        }

        const { reply1, reply2 } = pickScriptedReply(castId, userText, prevMsgs.length);
        const hasCoupon = get().claimedCoupons.includes('GL-VIP-FREE');

        set((s) => ({
          threads: { ...s.threads, [key]: [...prevMsgs, userMsg].slice(-MAX_MESSAGES_PER_THREAD) },
          lastThreadKey: key,
          memories: memorySaved ? [memorySaved, ...s.memories].slice(0, MAX_MEMORIES) : s.memories,
        }));

        return {
          blocked: false,
          memorySaved,
          reply1,
          reply2,
          isSpecialBadge: hasCoupon && castId === 'kael',
        };
      },

      appendAiBubble: (castId, roleIdx, text, opts) => {
        const cleanText = sanitizeDisplayText(text, MAX_STORED_MESSAGE_LENGTH);
        const currentStage = getBondStage(get().bonds[castId] ?? 0).label;
        if (!cleanText) {
          return { leveledUp: false, newStage: currentStage, unlockedPhoto: false };
        }
        const key = get().ensureThread(castId, roleIdx);
        const prevMsgs = get().threads[key] ?? [];
        const badgeLabel = opts?.badgeLabel ? sanitizeDisplayText(opts.badgeLabel, 48) : '';
        const aiMsg: ChatMessage = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'ai',
          text: cleanText,
          time: nowTimeStr(),
          badge: isSafeChatBadge(opts?.badge) ? opts?.badge : undefined,
          badgeLabel: badgeLabel || undefined,
        };

        let leveledUp = false;
        let newStage = currentStage;
        let unlockedPhoto = false;

        if (opts?.incrementBond === true) {
          const prevScore = clampBondScore(get().bonds[castId] ?? 0);
          const nextScore = clampBondScore(prevScore + 1);
          const prevStage = getBondStage(prevScore).label;
          newStage = getBondStage(nextScore).label;
          leveledUp = prevStage !== newStage;

          const alreadyCollected = get().collectedPhotocards.includes(castId);
          if (leveledUp && !alreadyCollected) {
            unlockedPhoto = true;
          }

          set((s) => ({
            threads: { ...s.threads, [key]: [...prevMsgs, aiMsg].slice(-MAX_MESSAGES_PER_THREAD) },
            bonds: { ...s.bonds, [castId]: nextScore },
            collectedPhotocards: unlockedPhoto
              ? [...s.collectedPhotocards, castId]
              : s.collectedPhotocards,
            pendingRewardCastId: unlockedPhoto ? castId : s.pendingRewardCastId,
          }));
        } else {
          set((s) => ({
            threads: { ...s.threads, [key]: [...prevMsgs, aiMsg].slice(-MAX_MESSAGES_PER_THREAD) },
          }));
        }

        return { leveledUp, newStage, unlockedPhoto };
      },

      injectSceneBridge: (castId, roleIdx, ending) => {
        const key = get().ensureThread(castId, roleIdx);
        const prevMsgs = get().threads[key] ?? [];
        if (prevMsgs.some((m) => m.bridgeTitle === ending.bridgeNote)) {
          set({ lastThreadKey: key });
          return;
        }
        const bridgeDivider: ChatMessage = {
          id: `br-${Date.now()}`,
          role: 'scene-bridge',
          text: ending.bridgeNote,
          bridgeTitle: ending.bridgeNote,
          time: nowTimeStr(),
        };
        const followUp: ChatMessage = {
          id: `bf-${Date.now() + 1}`,
          role: 'ai',
          text: ending.bridgeMessage,
          time: nowTimeStr(),
          badge: 'only-to-me',
          badgeLabel: '나에게만',
        };
        set((s) => ({
          threads: { ...s.threads, [key]: [...prevMsgs, bridgeDivider, followUp].slice(-MAX_MESSAGES_PER_THREAD) },
          lastThreadKey: key,
          bonds: { ...s.bonds, [castId]: clampBondScore((s.bonds[castId] ?? 0) + 1) },
        }));
      },

      injectMomentReply: (castId, rawUserReply) => {
        // F-04: Moments replies go through the exact same sanitizer + OWASP LLM guardrail as TalkRoom.
        const userReply = sanitizeUserText(rawUserReply, MAX_CHAT_INPUT_LENGTH);
        if (!userReply) return { accepted: false, blocked: true };

        const safety = evaluateMessageSafety(userReply);
        const blocked = !safety.safe;
        const key = get().ensureThread(castId, 0);
        const prevMsgs = get().threads[key] ?? [];
        const moment = MOMENTS.find((m) => m.castId === castId);
        const divider: ChatMessage = {
          id: `mb-${Date.now()}`,
          role: 'scene-bridge',
          text: 'Moments 스토리 답장',
          time: nowTimeStr(),
        };
        const uMsg: ChatMessage = {
          id: `mu-${Date.now() + 1}`,
          role: 'user',
          text: userReply,
          time: nowTimeStr(),
        };
        const aMsg: ChatMessage = blocked
          ? {
              id: `ma-${Date.now() + 2}`,
              role: 'ai',
              text: safety.fallbackNotice ?? '우리 원래 이야기로 돌아가 볼까요?',
              time: nowTimeStr(),
            }
          : {
              id: `ma-${Date.now() + 2}`,
              role: 'ai',
              text: moment?.autoReplyOnReact ?? '스토리 보고 바로 답장해 줘서 고마워요!',
              time: nowTimeStr(),
              badge: 'only-to-me',
              badgeLabel: '직접 답장',
            };
        set((s) => ({
          threads: { ...s.threads, [key]: [...prevMsgs, divider, uMsg, aMsg].slice(-MAX_MESSAGES_PER_THREAD) },
          lastThreadKey: key,
          // Never reward a blocked (crisis / injection) reply with bond progress.
          bonds: blocked ? s.bonds : { ...s.bonds, [castId]: clampBondScore((s.bonds[castId] ?? 0) + 1) },
        }));
        return { accepted: true, blocked };
      },

      triggerMemoryCallbackIfDue: (castId, roleIdx) => {
        const pending = get().memories.find((m) => m.castId === castId && !m.followedUp);
        if (!pending) return null;
        const key = get().ensureThread(castId, roleIdx);
        const prevMsgs = get().threads[key] ?? [];
        // Only trigger callback when the user has already exchanged a few messages
        if (prevMsgs.length < 3) return null;

        const trig = MEMORY_TRIGGERS.find((t) => t.keyword === pending.keyword);
        if (!trig) return null;

        const cast = getCastById(castId);
        const callbackMsg: ChatMessage = {
          id: `mc-${Date.now()}`,
          role: 'ai',
          text: trig.buildCallback(cast.koName),
          time: nowTimeStr(),
          badge: 'memory',
          badgeLabel: `기억 콜백 · ${pending.topicLabel}`,
        };

        set((s) => ({
          threads: { ...s.threads, [key]: [...prevMsgs, callbackMsg].slice(-MAX_MESSAGES_PER_THREAD) },
          memories: s.memories.map((m) => (m.id === pending.id ? { ...m, followedUp: true } : m)),
        }));

        return pending;
      },

      markMomentViewed: (castId) =>
        set((s) =>
          s.viewedMomentIds.includes(castId)
            ? s
            : { viewedMomentIds: [...s.viewedMomentIds, castId] }
        ),

      toggleReminder: (castId, presetId) => {
        const list = get().scheduledReminders[castId] ?? [];
        const exists = list.includes(presetId);
        set((s) => ({
          scheduledReminders: {
            ...s.scheduledReminders,
            [castId]: exists ? list.filter((x) => x !== presetId) : [...list, presetId],
          },
        }));
        return !exists;
      },

      dismissRewardModal: () => set({ pendingRewardCastId: null }),

      deleteThread: (threadKey) =>
        set((s) => {
          const copy = { ...s.threads };
          delete copy[threadKey];
          const remainingKeys = Object.keys(copy);
          return {
            threads: copy,
            lastThreadKey: s.lastThreadKey === threadKey ? (remainingKeys[0] ?? null) : s.lastThreadKey,
          };
        }),

      unlockEnding: (storyId, endingKey) =>
        set((s) => {
          const current = s.unlockedEndings[storyId] ?? [];
          if (current.includes(endingKey)) return s;
          return {
            unlockedEndings: { ...s.unlockedEndings, [storyId]: [...current, endingKey] },
          };
        }),

      drawDailyTarot: (cardId, report) =>
        set((s) => ({
          dailyTarot: { dateKey: getTodayKey(), cardId },
          reportArchive: [report, ...s.reportArchive.filter((r) => r.id !== report.id)].slice(0, MAX_REPORT_ARCHIVE),
        })),

      saveReport: (report) =>
        set((s) => ({
          reportArchive: [report, ...s.reportArchive.filter((r) => r.id !== report.id)].slice(0, MAX_REPORT_ARCHIVE),
        })),

      claimCoupon: (code) => {
        if (get().claimedCoupons.includes(code)) return false;
        set((s) => ({ claimedCoupons: [...s.claimedCoupons, code] }));
        return true;
      },

      claimLetter: (castId) =>
        set((s) =>
          s.claimedLetters.includes(castId)
            ? s
            : { claimedLetters: [...s.claimedLetters, castId] }
        ),

      registerWaitlist: (store) =>
        set((s) =>
          s.waitlistStores.includes(store)
            ? s
            : { waitlistStores: [...s.waitlistStores, store] }
        ),

      resetAllData: () => {
        try {
          window.localStorage.removeItem('good-luck-universe-v2');
        } catch {
          // ignore storage errors
        }
        set({
          nickname: '여행자',
          savedCastIds: [],
          bonds: {},
          threads: {},
          lastThreadKey: null,
          unlockedEndings: {},
          dailyTarot: null,
          reportArchive: [],
          claimedCoupons: [],
          claimedLetters: [],
          waitlistStores: [],
          unreadProactive: { seoha: 1, haneul: 1 },
          viewedMomentIds: [],
          memories: [],
          scheduledReminders: {},
          collectedPhotocards: [],
          pendingRewardCastId: null,
        });
      },
    }),
    {
      name: 'good-luck-universe-v2',
      version: 2,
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
        // SEC-05 / F-02 / F-03: treat persisted storage as untrusted input — validate every nested element.
        if (!isPlainObject(persistedState)) return currentState;
        const p = persistedState;
        const threads = sanitizeThreadsRecord(p.threads, currentState.threads);
        const lastThreadKey =
          isSafeThreadKey(p.lastThreadKey) && Object.prototype.hasOwnProperty.call(threads, p.lastThreadKey)
            ? p.lastThreadKey
            : null;
        const dailyTarot =
          isPlainObject(p.dailyTarot) &&
          typeof p.dailyTarot.dateKey === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(p.dailyTarot.dateKey) &&
          typeof p.dailyTarot.cardId === 'string' &&
          p.dailyTarot.cardId.length > 0 &&
          p.dailyTarot.cardId.length <= 64
            ? { dateKey: p.dailyTarot.dateKey, cardId: p.dailyTarot.cardId }
            : currentState.dailyTarot;
        return {
          ...currentState,
          nickname:
            typeof p.nickname === 'string' && sanitizeUserText(p.nickname, MAX_NICKNAME_LENGTH)
              ? sanitizeNickname(p.nickname)
              : currentState.nickname,
          theme: p.theme === 'light' || p.theme === 'dark' ? p.theme : currentState.theme,
          lang: p.lang === 'en' || p.lang === 'ko' ? p.lang : currentState.lang,
          reducedMotion: typeof p.reducedMotion === 'boolean' ? p.reducedMotion : currentState.reducedMotion,
          soundEnabled: typeof p.soundEnabled === 'boolean' ? p.soundEnabled : currentState.soundEnabled,
          savedCastIds: asStringArray(p.savedCastIds, currentState.savedCastIds),
          bonds: asNumberRecord(p.bonds, currentState.bonds, MAX_BOND_SCORE),
          threads,
          lastThreadKey,
          unlockedEndings: asStringArrayRecord(p.unlockedEndings, currentState.unlockedEndings),
          dailyTarot,
          reportArchive: sanitizeReportArchive(p.reportArchive, currentState.reportArchive),
          claimedCoupons: asStringArray(p.claimedCoupons, currentState.claimedCoupons),
          claimedLetters: asStringArray(p.claimedLetters, currentState.claimedLetters),
          waitlistStores: asStringArray(p.waitlistStores, currentState.waitlistStores),
          unreadProactive: asNumberRecord(p.unreadProactive, currentState.unreadProactive, MAX_UNREAD_COUNT),
          viewedMomentIds: asStringArray(p.viewedMomentIds, currentState.viewedMomentIds),
          memories: sanitizeMemories(p.memories, currentState.memories),
          scheduledReminders: asStringArrayRecord(p.scheduledReminders, currentState.scheduledReminders),
          collectedPhotocards: asStringArray(p.collectedPhotocards, currentState.collectedPhotocards),
          pendingRewardCastId: isSafeCastId(p.pendingRewardCastId) ? p.pendingRewardCastId : null,
        };
      },
    }
  )
);
