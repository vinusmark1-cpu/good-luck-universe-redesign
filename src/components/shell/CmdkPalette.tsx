import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import {
  Compass,
  Crown,
  Gift,
  MessageCircle,
  Moon,
  PauseCircle,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { ARTICLES, CASTS, STORIES, WORLDS } from '../../data/universe';
import { useUniverseStore } from '../../store/useUniverseStore';

interface CmdkPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CmdkPalette({ open, onOpenChange }: CmdkPaletteProps) {
  const navigate = useNavigate();
  const { theme, toggleTheme, reducedMotion, toggleReducedMotion, threads } = useUniverseStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      } else if (!isTyping && e.key === '/') {
        e.preventDefault();
        onOpenChange(true);
      } else if (e.key === 'Escape' && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 pt-[11vh]"
      role="dialog"
      aria-modal="true"
      aria-label="통합 검색 및 빠른 이동"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      <Command className="w-full max-w-[580px] min-w-0 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-3.5 sm:px-4 py-3 border-b border-[var(--border-subtle)] min-w-0">
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <Command.Input
            autoFocus
            placeholder="캐스트, 세계관, 운세·스토리 검색..."
            className="flex-1 min-w-0 w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="검색 닫기"
            className="w-8 h-8 shrink-0 rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <Command.List className="max-h-[380px] overflow-y-auto p-2 space-y-2">
          <Command.Empty className="py-10 text-center text-[13.5px] text-[var(--text-muted)]">
            일치하는 캐스트나 페이지가 없습니다.
          </Command.Empty>

          <Command.Group heading="캐스트 빠른 이동" className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-muted)] px-2 py-1">
            {CASTS.map((c) => {
              const hasThread = Object.keys(threads).some((k) => k.startsWith(`${c.id}:`));
              return (
                <Command.Item
                  key={c.id}
                  value={`${c.koName} ${c.name} ${c.group} ${c.tags.join(' ')}`}
                  onSelect={() => go(hasThread ? `/talk/${c.id}` : `/cast/${c.id}`)}
                  className="mt-1 flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={c.image} alt={c.koName} className="w-8 h-8 rounded-full object-cover object-top shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{c.koName} ({c.name}) · {c.group}</div>
                      <div className="text-[12px] text-[var(--text-muted)] truncate">{c.headline}</div>
                    </div>
                  </div>
                  <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {hasThread ? '대화 이어하기' : '프로필'}
                  </span>
                </Command.Item>
              );
            })}
          </Command.Group>

          <Command.Group heading="세계관 & 주요 카테고리" className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-muted)] px-2 py-1">
            {WORLDS.map((w) => (
              <Command.Item
                key={w.id}
                value={`${w.code} ${w.brand} ${w.tagline}`}
                onSelect={() => go(`/worlds/${w.id}`)}
                className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4" style={{ color: w.accent }} />
                  <span>{w.brand}</span>
                </span>
                <span className="text-[12px] text-[var(--text-muted)]">{w.castCount}인</span>
              </Command.Item>
            ))}
            <Command.Item
              value="2027 종합운세 1000원 98% 할인 사주 리포트"
              onSelect={() => go('/fortune/report-2027')}
              className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5"><Sparkles className="w-4 h-4 text-[var(--world-destiny)]" /> 2027 종합운세 (1,000원 · 98% 할인)</span>
              <span className="text-[11.5px] text-[var(--world-destiny)]">운세</span>
            </Command.Item>
            <Command.Item
              value="오늘의 타로 오행 리포트 데일리 운세"
              onSelect={() => go('/fortune/daily')}
              className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5"><Sparkles className="w-4 h-4 text-[var(--world-label)]" /> 오늘의 타로 & 오행 리포트</span>
              <span className="text-[11.5px] text-[var(--text-muted)]">무료 리추얼</span>
            </Command.Item>
            <Command.Item
              value="이벤트 독점권 1개월 무료 쿠폰 별빛 우체국 비밀 편지"
              onSelect={() => go('/events')}
              className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5"><Gift className="w-4 h-4 text-[var(--world-friends)]" /> 이벤트 · 독점권 쿠폰 · 비밀 편지</span>
              <span className="text-[11.5px] text-[var(--text-muted)]">이벤트</span>
            </Command.Item>
            <Command.Item
              value="멤버십 라이트 프리미엄 월간 연간"
              onSelect={() => go('/membership')}
              className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5"><Crown className="w-4 h-4 text-[var(--world-destiny)]" /> 멤버십 (월간 / 연간 비교)</span>
              <span className="text-[11.5px] text-[var(--text-muted)]">구독</span>
            </Command.Item>
          </Command.Group>

          <Command.Group heading="스토리 & 읽을거리" className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-muted)] px-2 py-1">
            {STORIES.slice(0, 3).map((st) => (
              <Command.Item
                key={st.id}
                value={`스토리 ${st.title} ${st.group}`}
                onSelect={() => go(`/stories/${st.id}`)}
                className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
              >
                <span className="flex items-center gap-2.5 truncate"><MessageCircle className="w-4 h-4 text-[var(--text-muted)] shrink-0" /> {st.title}</span>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0">{st.group}</span>
              </Command.Item>
            ))}
            {ARTICLES.slice(0, 2).map((a) => (
              <Command.Item
                key={a.slug}
                value={`읽을거리 ${a.title} ${a.category}`}
                onSelect={() => go(`/contents/${a.slug}`)}
                className="mt-1 flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
              >
                <span className="truncate">{a.title}</span>
                <span className="text-[11px] text-[var(--text-muted)] shrink-0">{a.category}</span>
              </Command.Item>
            ))}
          </Command.Group>

          <Command.Group heading="환경 설정" className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-muted)] px-2 py-1">
            <Command.Item
              value="다크 모드 라이트 모드 테마 전환"
              onSelect={() => {
                toggleTheme();
                onOpenChange(false);
              }}
              className="mt-1 flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}</span>
            </Command.Item>
            <Command.Item
              value="모션 일시정지 애니메이션 끄기 접근성"
              onSelect={() => {
                toggleReducedMotion();
                onOpenChange(false);
              }}
              className="mt-1 flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13.5px] text-[var(--text-primary)] aria-selected:bg-[var(--bg-surface)] cursor-pointer"
            >
              <PauseCircle className="w-4 h-4" />
              <span>{reducedMotion ? '모션 다시 켜기' : '모션 일시정지 (접근성)'}</span>
            </Command.Item>
          </Command.Group>
        </Command.List>
      </Command>
    </div>
  );
}
