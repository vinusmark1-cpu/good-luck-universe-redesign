import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { getBondStage, getCastById, StoryEnding } from '../data/universe';

export interface ChatMessage {
  id: string;
  role: 'ai' | 'user' | 'scene-bridge';
  text: string;
  time: string;
  bridgeTitle?: string;
}

export interface SavedReport {
  id: string;
  kind: 'tarot' | 'element' | 'saju2027';
  title: string;
  subtitle: string;
  summary: string;
  date: string;
}

interface UniverseState {
  nickname: string;
  theme: 'dark' | 'light';
  lang: 'ko' | 'en';
  reducedMotion: boolean;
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

  setNickname: (name: string) => void;
  toggleTheme: () => void;
  toggleLang: () => void;
  toggleReducedMotion: () => void;
  toggleSaveCast: (castId: string) => boolean;
  ensureThread: (castId: string, roleIdx: number) => string;
  sendMessage: (castId: string, roleIdx: number, userText: string) => { reply: string; leveledUp: boolean; newStage: string };
  injectSceneBridge: (castId: string, roleIdx: number, ending: StoryEnding) => void;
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

function pickScriptedReply(castId: string, userText: string, turnCount: number): string {
  const cast = getCastById(castId);
  const lower = userText.toLowerCase();
  for (const item of cast.scriptedReplies) {
    if (item.keywords.some((kw) => lower.includes(kw))) {
      return item.reply;
    }
  }
  return cast.fallbackReplies[turnCount % cast.fallbackReplies.length];
}

export const useUniverseStore = create<UniverseState>()(
  persist(
    (set, get) => ({
      nickname: '여행자',
      theme: 'dark',
      lang: 'ko',
      reducedMotion: false,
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

      setNickname: (name) => set({ nickname: name.trim() || '여행자' }),

      toggleTheme: () =>
        set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),

      toggleLang: () =>
        set((s) => ({ lang: s.lang === 'ko' ? 'en' : 'ko' })),

      toggleReducedMotion: () =>
        set((s) => ({ reducedMotion: !s.reducedMotion })),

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
          };
          set((s) => ({
            threads: { ...s.threads, [key]: [initMsg] },
          }));
        }
        return key;
      },

      sendMessage: (castId, roleIdx, userText) => {
        const key = get().ensureThread(castId, roleIdx);
        const prevMsgs = get().threads[key] ?? [];
        const userMsg: ChatMessage = {
          id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'user',
          text: userText,
          time: nowTimeStr(),
        };
        const reply = pickScriptedReply(castId, userText, prevMsgs.length);
        const aiMsg: ChatMessage = {
          id: `a-${Date.now() + 1}-${Math.random().toString(36).slice(2, 6)}`,
          role: 'ai',
          text: reply,
          time: nowTimeStr(),
        };

        const prevScore = get().bonds[castId] ?? 0;
        const nextScore = prevScore + 1;
        const prevStage = getBondStage(prevScore).label;
        const newStage = getBondStage(nextScore).label;
        const leveledUp = prevStage !== newStage;

        const nextMsgs = [...prevMsgs, userMsg, aiMsg].slice(-240);
        set((s) => ({
          threads: { ...s.threads, [key]: nextMsgs },
          lastThreadKey: key,
          bonds: { ...s.bonds, [castId]: nextScore },
        }));

        return { reply, leveledUp, newStage };
      },

      injectSceneBridge: (castId, roleIdx, ending) => {
        const key = get().ensureThread(castId, roleIdx);
        const prevMsgs = get().threads[key] ?? [];
        const alreadyInjected = prevMsgs.some((m) => m.bridgeTitle === ending.bridgeNote);
        if (alreadyInjected) {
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
        };
        set((s) => ({
          threads: { ...s.threads, [key]: [...prevMsgs, bridgeDivider, followUp].slice(-240) },
          lastThreadKey: key,
          bonds: { ...s.bonds, [castId]: (s.bonds[castId] ?? 0) + 1 },
        }));
      },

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
          reportArchive: [report, ...s.reportArchive.filter((r) => r.id !== report.id)].slice(0, 36),
        })),

      saveReport: (report) =>
        set((s) => ({
          reportArchive: [report, ...s.reportArchive.filter((r) => r.id !== report.id)].slice(0, 36),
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

      resetAllData: () =>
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
        }),
    }),
    {
      name: 'good-luck-universe-v2',
    }
  )
);
