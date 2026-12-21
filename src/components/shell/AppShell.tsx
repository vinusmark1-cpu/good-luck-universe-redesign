import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Drawer } from 'vaul';
import {
  BookOpen,
  Compass,
  Crown,
  Flame,
  Gift,
  Heart,
  Home,
  Menu,
  MessageCircle,
  Moon,
  Newspaper,
  Pause,
  Play,
  Search,
  Sparkles,
  Sun,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { CASTS, getCastById, STORIES, TAROT_CARDS, WORLDS } from '../../data/universe';
import { getTodayKey, useUniverseStore } from '../../store/useUniverseStore';
import { parseSafeRoleIndex } from '../../lib/security';
import { CmdkPalette } from './CmdkPalette';
import { ProactiveFloatingDM } from '../proactive/ProactiveFloatingDM';
import { SilentErrorBoundary } from './SilentErrorBoundary';
import { useT } from '../../i18n/translations';

const PhotoCollectedModal = lazy(() =>
  import('../proactive/PhotoCollectedModal').then((m) => ({ default: m.PhotoCollectedModal }))
);

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { isEn, dict, worldMeta, tarotMeta } = useT();

  const {
    nickname,
    theme,
    lang,
    reducedMotion,
    soundEnabled,
    toggleTheme,
    toggleLang,
    toggleReducedMotion,
    toggleSound,
    savedCastIds,
    threads,
    lastThreadKey,
    unlockedEndings,
    dailyTarot,
    reportArchive,
    claimedLetters,
    unreadProactive,
  } = useUniverseStore();

  const totalUnread = Object.values(unreadProactive).reduce((sum, n) => sum + n, 0);

  // Sync HTML attributes for theme, language, and reduced motion
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.lang = lang;
    if (reducedMotion) {
      document.documentElement.setAttribute('data-motion', 'reduced');
    } else {
      document.documentElement.removeAttribute('data-motion');
    }
  }, [theme, lang, reducedMotion]);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  const isTalkRoute = location.pathname.startsWith('/talk/');
  const activeThreadCount = Object.keys(threads).length;
  const totalEndings = STORIES.reduce((sum, s) => sum + s.endings.length, 0);
  const unlockedEndingCount = Object.values(unlockedEndings).reduce((sum, arr) => sum + arr.length, 0);
  const todayTarotCard =
    dailyTarot && dailyTarot.dateKey === getTodayKey()
      ? TAROT_CARDS.find((c) => c.id === dailyTarot.cardId) ?? null
      : null;
  const todayTarotLocalized = todayTarotCard ? tarotMeta(todayTarotCard) : null;

  const lastChatCast = lastThreadKey ? getCastById(lastThreadKey.split(':')[0]) : null;
  const lastChatRoleIdx =
    lastThreadKey && lastChatCast
      ? parseSafeRoleIndex(lastThreadKey.split(':')[1], lastChatCast.roles.length)
      : 0;

  const handlePrimaryChatCta = () => {
    if (lastChatCast) {
      navigate(`/talk/${lastChatCast.id}?r=${lastChatRoleIdx}`);
    } else {
      navigate('/cast');
    }
  };

  const navItems = [
    { to: '/', label: dict.nav.home, end: true },
    { to: '/worlds', label: dict.nav.worlds },
    { to: '/cast', label: dict.nav.cast },
    { to: '/chat', label: dict.nav.chat },
    { to: '/stories', label: dict.nav.stories },
    { to: '/fortune', label: dict.nav.fortune },
    { to: '/events', label: dict.nav.events },
  ];

  const worldIcons: Record<string, React.ReactNode> = {
    destiny: <Flame className="w-4 h-4 text-[var(--world-destiny)]" />,
    label: <Sparkles className="w-4 h-4 text-[var(--world-label)]" />,
    friends: <Crown className="w-4 h-4 text-[var(--world-friends)]" />,
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] relative">
      <div className="cinema-grain" aria-hidden="true" />

      {/* =================================================================
          TOP HEADER BAR (Persistent 64px Desktop / 56px Mobile)
          ================================================================= */}
      <header className="sticky top-0 z-40 surface-glass border-b border-[var(--border-subtle)]">
        <div className="max-w-[1480px] mx-auto px-4 lg:px-6 h-14 lg:h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 min-h-[44px] shrink-0 group">
            <span className="w-8 h-8 lg:w-9 lg:h-9 rounded-xl flex items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] group-hover:scale-105 transition-transform">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" />
                <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" opacity="0.45" />
                <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" opacity="0.45" />
                <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="#e3b368" />
              </svg>
            </span>
            <div className="leading-none">
              <div className="font-serif-kr text-[13px] font-bold tracking-[0.16em] uppercase">GOOD LUCK</div>
              <div className="text-[9.5px] tracking-[0.26em] uppercase text-[var(--text-muted)] mt-0.5">UNIVERSE</div>
            </div>
          </Link>

          {/* Desktop Center Nav */}
          <nav aria-label={dict.nav.ariaMain} className="hidden xl:flex items-center gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative px-3.5 py-2 rounded-full text-[13.5px] font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-[var(--text-primary)] bg-[var(--bg-surface)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="inline-flex items-center gap-1.5">
                      {item.label}
                      {item.to === '/chat' && totalUnread > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                          {totalUnread}
                        </span>
                      )}
                    </span>
                    {isActive && (
                      <span className="absolute left-3.5 right-3.5 -bottom-[11px] h-[2px] rounded-full bg-[var(--world-destiny)]" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right Utility Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Search / Command Palette */}
            <button
              type="button"
              onClick={() => setCmdkOpen(true)}
              aria-label={dict.nav.searchAria}
              className="min-h-[44px] lg:min-h-[38px] px-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[13px] text-[var(--text-secondary)] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline whitespace-nowrap">{dict.nav.search}</span>
              <kbd className="hidden lg:inline-block px-1.5 py-0.5 text-[10.5px] rounded bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                ⌘K
              </kbd>
            </button>

            {/* Saved Heart */}
            <Link
              to="/saved"
              aria-label={dict.nav.savedAria}
              className="relative w-11 h-11 lg:w-9 lg:h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <Heart className="w-4 h-4" />
              {savedCastIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[var(--world-label)] text-[#0a0a0d] text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {savedCastIds.length}
                </span>
              )}
            </Link>

            {/* Desktop Lang & Theme */}
            <button
              type="button"
              onClick={() => {
                toggleLang();
                toast(lang === 'ko' ? 'Switched interface to English.' : '한국어 인터페이스로 전환했습니다.');
              }}
              className="hidden sm:flex h-9 px-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[12px] font-semibold text-[var(--text-secondary)] items-center cursor-pointer shrink-0 whitespace-nowrap"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dict.nav.themeAria}
              className="hidden sm:flex w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile Avatar */}
            <Link
              to="/me"
              aria-label={dict.nav.profileAria}
              className="hidden sm:flex h-9 px-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] items-center gap-2 text-[12.5px] font-medium text-[var(--text-primary)]"
            >
              <User className="w-3.5 h-3.5 text-[var(--world-destiny)]" />
              <span className="max-w-[72px] truncate">{nickname}</span>
            </Link>

            {/* Mobile Primary Chat CTA */}
            <button
              type="button"
              onClick={handlePrimaryChatCta}
              className="lg:hidden btn-ivory shrink-0 whitespace-nowrap min-h-[40px] px-3.5 rounded-full text-[12.5px] font-semibold cursor-pointer"
            >
              {lastChatCast ? dict.nav.mobileResume : dict.nav.mobileStart}
            </button>
          </div>
        </div>
      </header>

      {/* =================================================================
          2-ZONE BODY: DESKTOP LEFT RAIL + MAIN CANVAS
          ================================================================= */}
      <div className="max-w-[1480px] mx-auto flex relative z-10">
        {/* Fixed Left Sidebar Rail (Desktop >= lg) */}
        <aside
          aria-label={dict.rail.ariaSidebar}
          className="hidden lg:flex flex-col justify-between w-[252px] shrink-0 sticky top-16 h-[calc(100vh-4rem)] border-r border-[var(--border-subtle)] bg-[var(--bg-rail)]/85 px-4 py-5 overflow-y-auto no-scrollbar"
        >
          <div className="space-y-6">
            {/* Primary Ivory CTA */}
            <button
              type="button"
              onClick={handlePrimaryChatCta}
              className="shimmer-btn btn-ivory w-full min-h-[46px] px-3 rounded-2xl text-[14px] font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {lastChatCast
                  ? isEn
                    ? `Resume · ${lastChatCast.name}`
                    : `${lastChatCast.koName}와 이어하기`
                  : dict.rail.startChat}
              </span>
            </button>

            {/* 3 Worlds Quick Entry */}
            <div className="space-y-1">
              <div className="px-2.5 text-[10.5px] font-semibold tracking-[0.2em] uppercase text-[var(--text-muted)] mb-2">
                {dict.rail.threeWorlds}
              </div>
              {WORLDS.map((w) => {
                const wm = worldMeta(w);
                return (
                  <NavLink
                    key={w.id}
                    to={`/worlds/${w.id}`}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-2.5 py-2.5 rounded-xl transition-colors ${
                        isActive
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/70 hover:text-[var(--text-primary)]'
                      }`
                    }
                  >
                    <span className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                      {worldIcons[w.id]}
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="text-[12.5px] font-bold tracking-[0.06em]">{w.code}</div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">{wm.tagline}</div>
                    </div>
                  </NavLink>
                );
              })}
            </div>

            <div className="h-px bg-[var(--border-subtle)]" />

            {/* Personal Progression & Utility Links */}
            <nav aria-label={dict.rail.ariaMenu} className="space-y-0.5 text-[13.5px]">
              <NavLink
                to="/chat"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.rail.myChats}</span>
                </span>
                {totalUnread > 0 ? (
                  <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10.5px] font-bold flex items-center justify-center tabular-nums">
                    {totalUnread}
                  </span>
                ) : (
                  activeThreadCount > 0 && (
                    <span className="shrink-0 text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] tabular-nums">
                      {activeThreadCount}
                    </span>
                  )
                )}
              </NavLink>

              <NavLink
                to="/stories"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.rail.stories}</span>
                </span>
                <span className="shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums">
                  {unlockedEndingCount}/{totalEndings}
                </span>
              </NavLink>

              <NavLink
                to="/fortune/archive"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.rail.myReports}</span>
                </span>
                {reportArchive.length > 0 && (
                  <span className="shrink-0 text-[11px] px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] tabular-nums">
                    {reportArchive.length}
                  </span>
                )}
              </NavLink>

              <NavLink
                to="/bonds"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Heart className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.rail.myBonds}</span>
                </span>
              </NavLink>

              <NavLink
                to="/contents"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Newspaper className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.rail.contents}</span>
                </span>
              </NavLink>

              <NavLink
                to="/events"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Gift className="w-4 h-4 shrink-0" />
                  <span className="truncate">{dict.rail.eventsPost}</span>
                </span>
                <span className="shrink-0 text-[11px] text-[var(--world-destiny)] font-semibold tabular-nums">
                  {claimedLetters.length}/5
                </span>
              </NavLink>

              <NavLink
                to="/membership"
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl transition-colors ${
                    isActive
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Crown className="w-4 h-4 shrink-0 text-[var(--world-destiny)]" />
                  <span className="truncate">{dict.rail.membership}</span>
                  <span className="shrink-0 font-serif-kr italic text-[12px] text-[var(--world-destiny)]">Premium</span>
                </span>
              </NavLink>
            </nav>

            {/* Live DAILY TAROT Widget */}
            <Link
              to="/fortune/daily"
              className="block rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--world-destiny)]/60 p-3.5 transition-colors group"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[var(--world-destiny)] flex items-center gap-1.5">
                    {!todayTarotCard && <span className="w-1.5 h-1.5 rounded-full bg-[var(--world-destiny)]" />}
                    {dict.rail.dailyFortune}
                  </div>
                  <div className="mt-1 text-[13.5px] font-bold truncate">
                    {todayTarotCard && todayTarotLocalized
                      ? `${todayTarotCard.numeral} · ${todayTarotLocalized.shortName}`
                      : dict.rail.dailyFortuneTitle}
                  </div>
                  <div className="mt-0.5 text-[11.5px] text-[var(--text-muted)] truncate">
                    {todayTarotLocalized ? todayTarotLocalized.keyword : dict.rail.drawOneCard}
                  </div>
                </div>
                <div className="w-10 h-13 rounded-lg border border-[var(--world-destiny)]/45 bg-gradient-to-b from-[#231d15] to-[#121018] flex items-center justify-center text-[var(--world-destiny)] font-serif-kr text-[13px] shrink-0 group-hover:scale-105 transition-transform">
                  {todayTarotCard ? todayTarotCard.numeral : '☽'}
                </div>
              </div>
            </Link>
          </div>

          {/* Bottom Accessibility: Pause Motion & Sound Cues */}
          <div className="pt-4 mt-4 border-t border-[var(--border-subtle)] space-y-1">
            <button
              type="button"
              onClick={() => {
                toggleSound();
                toast(soundEnabled ? dict.rail.soundMutedToast : dict.rail.soundUnmutedToast);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 shrink-0" /> : <VolumeX className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{soundEnabled ? dict.rail.soundOn : dict.rail.soundOff}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                toggleReducedMotion();
                toast(reducedMotion ? dict.rail.motionResumedToast : dict.rail.motionPausedToast);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
            >
              {reducedMotion ? <Play className="w-3.5 h-3.5 shrink-0" /> : <Pause className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{reducedMotion ? dict.rail.motionPlay : dict.rail.motionPause}</span>
            </button>
          </div>
        </aside>

        {/* Main Scrollable Canvas */}
        <div className={`flex-1 min-w-0 flex flex-col ${isTalkRoute ? '' : 'pb-24 lg:pb-0'}`}>
          <main className={`flex-1 w-full ${isTalkRoute ? 'p-0 lg:p-5' : 'max-w-[1140px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8'}`}>
            {children}
          </main>

          {/* Footer (Hidden on Split Talk Room to maximize chat canvas) */}
          {!isTalkRoute && (
            <footer className="mt-14 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70">
              <div className="max-w-[1140px] mx-auto px-4 md:px-6 lg:px-8 py-10 space-y-6">
                <div className="space-y-2 max-w-[600px]">
                  <div className="font-serif-kr text-[13px] font-bold tracking-[0.2em] uppercase">
                    GOOD LUCK UNIVERSE
                  </div>
                  <p className="text-[12px] leading-[1.7] text-[var(--text-muted)]">
                    {dict.footer.disclaimer}
                  </p>
                  <p className="text-[11.5px] text-[var(--text-muted)]">
                    {dict.footer.versionNote}
                  </p>
                </div>
                <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px] text-[var(--text-muted)]">
                  <div>© 2026 GOOD LUCK UNIVERSE. All rights reserved.</div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                    <Link to="/privacy" className="hover:text-[var(--text-primary)]">{dict.footer.termsRefund}</Link>
                    <Link to="/privacy" className="font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]">{dict.footer.privacyPolicy}</Link>
                    <Link to="/me" className="hover:text-[var(--text-primary)]">{dict.footer.myPage}</Link>
                    {import.meta.env.VITE_APP_MODE !== 'consumer' && (
                      <Link to="/ops" className="hover:text-[var(--text-primary)]">{dict.footer.opsConsole}</Link>
                    )}
                    <Link to="/" className="hover:text-[var(--text-primary)]">{dict.footer.portal}</Link>
                  </div>
                </div>
              </div>
            </footer>
          )}
        </div>
      </div>

      {/* =================================================================
          MOBILE BOTTOM 5-TAB BAR (Hidden inside /talk/:id for full keyboard room)
          ================================================================= */}
      {!isTalkRoute && (
        <nav
          aria-label={dict.mobileBar.ariaNav}
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 surface-glass border-t border-[var(--border-subtle)]"
        >
          <div className="grid grid-cols-5 h-16">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap min-w-0 ${
                  isActive ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>{dict.mobileBar.home}</span>
            </NavLink>
            <NavLink
              to="/cast"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap min-w-0 ${
                  isActive ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>{dict.mobileBar.cast}</span>
            </NavLink>
            <NavLink
              to="/chat"
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap min-w-0 ${
                  isActive ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <span className="relative">
                <MessageCircle className="w-4 h-4 shrink-0" />
                {totalUnread > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums">
                    {totalUnread}
                  </span>
                )}
              </span>
              <span>{dict.mobileBar.chat}</span>
            </NavLink>
            <NavLink
              to="/fortune"
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap min-w-0 ${
                  isActive ? 'text-[var(--text-primary)] font-semibold' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{dict.mobileBar.fortune}</span>
            </NavLink>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="flex flex-col items-center justify-center gap-1 text-[11px] whitespace-nowrap min-w-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Menu className="w-4 h-4 shrink-0" />
              <span>{dict.mobileBar.menu}</span>
            </button>
          </div>
        </nav>
      )}

      {/* =================================================================
          VAUL ACCESSIBLE MOBILE BOTTOM SHEET DRAWER
          ================================================================= */}
      <Drawer.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
          <Drawer.Content className="fixed bottom-0 inset-x-0 z-50 rounded-t-[28px] border-t border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 pb-8 max-h-[85vh] overflow-y-auto focus:outline-none">
            <div className="w-10 h-1.5 rounded-full bg-[var(--border-strong)] mx-auto mb-4" aria-hidden="true" />
            <div className="flex items-center justify-between mb-4">
              <Drawer.Title className="font-serif-kr text-[15px] font-bold tracking-[0.14em] uppercase">
                GOOD LUCK UNIVERSE
              </Drawer.Title>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={dict.drawer.closeAria}
                className="w-11 h-11 rounded-full bg-[var(--bg-surface)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-[13.5px] font-medium">
              <Link to="/worlds" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <Compass className="w-4 h-4 shrink-0 text-[var(--world-destiny)]" />
                <span className="truncate">{dict.drawer.worlds}</span>
              </Link>
              <Link to="/stories" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <BookOpen className="w-4 h-4 shrink-0 text-[var(--world-label)]" />
                <span className="truncate">{dict.drawer.stories} ({unlockedEndingCount}/{totalEndings})</span>
              </Link>
              <Link to="/events" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <Gift className="w-4 h-4 shrink-0 text-[var(--world-friends)]" />
                <span className="truncate">{dict.drawer.events}</span>
              </Link>
              <Link to="/contents" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <Newspaper className="w-4 h-4 shrink-0" />
                <span className="truncate">{dict.drawer.contents}</span>
              </Link>
              <Link to="/membership" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <Crown className="w-4 h-4 shrink-0 text-[var(--world-destiny)]" />
                <span className="truncate">{dict.drawer.membership}</span>
              </Link>
              <Link to="/bonds" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <Heart className="w-4 h-4 shrink-0 text-[var(--world-label)]" />
                <span className="truncate">{dict.drawer.bonds}</span>
              </Link>
              <Link to="/me" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <User className="w-4 h-4 shrink-0" />
                <span className="truncate">{dict.drawer.myPage}</span>
              </Link>
              <Link to="/privacy" className="min-w-0 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center gap-2">
                <span className="truncate">{dict.drawer.terms}</span>
              </Link>
            </div>

            <div className="mt-4 pt-4 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={toggleTheme}
                className="min-w-0 min-h-[44px] px-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] font-medium whitespace-nowrap truncate cursor-pointer"
              >
                {theme === 'dark' ? dict.drawer.lightMode : dict.drawer.darkMode}
              </button>
              <button
                type="button"
                onClick={() => {
                  toggleLang();
                  toast(lang === 'ko' ? 'Switched interface to English.' : '한국어 인터페이스로 전환했습니다.');
                }}
                className="min-w-0 min-h-[44px] px-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] font-medium whitespace-nowrap truncate cursor-pointer"
              >
                {dict.drawer.language} ({lang.toUpperCase()})
              </button>
              <button
                type="button"
                onClick={toggleReducedMotion}
                className="min-w-0 min-h-[44px] px-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] font-medium whitespace-nowrap truncate cursor-pointer"
              >
                {reducedMotion ? dict.drawer.motionOn : dict.drawer.motionOff}
              </button>
            </div>

            <div className="mt-4 text-[11.5px] text-[var(--text-muted)] text-center">
              {dict.drawer.footerNote(CASTS.length)}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Global Command Palette (Cmd+K / /) */}
      <CmdkPalette open={cmdkOpen} onOpenChange={setCmdkOpen} />

      {/* Phase 4A Proactive Floating DM Bubble & Lazy Photo Collected Reward Modal */}
      {/* v2.3: isolated so a widget crash can never white-screen the shell */}
      <SilentErrorBoundary name="ProactiveFloatingDM" resetKey={location.pathname}>
        <ProactiveFloatingDM />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="PhotoCollectedModal" resetKey={location.pathname}>
        <Suspense fallback={null}>
          <PhotoCollectedModal />
        </Suspense>
      </SilentErrorBoundary>
    </div>
  );
}
