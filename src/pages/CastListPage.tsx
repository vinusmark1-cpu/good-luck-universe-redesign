import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Heart, MessageCircle, Search } from 'lucide-react';
import { toast } from 'sonner';
import { CASTS, getWorldById, WORLDS, WorldId } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { useT } from '../i18n/translations';

export default function CastListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const worldParam = (searchParams.get('world') as WorldId | null) ?? null;
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [sortBy, setSortBy] = useState<'popular' | 'chats'>('popular');

  const { savedCastIds, toggleSaveCast, bonds } = useUniverseStore();
  const { isEn, t, castMeta, worldMeta } = useT();

  const activeWorld = worldParam && WORLDS.some((w) => w.id === worldParam) ? getWorldById(worldParam) : null;
  const activeWorldMeta = activeWorld ? worldMeta(activeWorld) : null;

  useEffect(() => {
    document.title = activeWorld
      ? t(`${activeWorld.brand} 캐릭터 탐색 | GOOD LUCK UNIVERSE`, `${activeWorld.brand} Cast Explorer | GOOD LUCK UNIVERSE`)
      : t('캐릭터 탐색 | GOOD LUCK UNIVERSE', 'Cast Explorer | GOOD LUCK UNIVERSE');
  }, [activeWorld, isEn]);

  const setWorldFilter = (worldId: WorldId | null) => {
    const next = new URLSearchParams(searchParams);
    if (worldId) next.set('world', worldId);
    else next.delete('world');
    setSearchParams(next, { replace: true });
  };

  const filtered = CASTS.filter((c) => {
    if (activeWorld && c.worldId !== activeWorld.id) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const cm = castMeta(c);
      return (
        c.koName.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q) ||
        c.tags.some((tag) => tag.toLowerCase().includes(q)) ||
        cm.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return true;
  }).sort((a, b) => (sortBy === 'popular' ? b.liveCount - a.liveCount : Number(a.num) - Number(b.num)));

  return (
    <div className="space-y-7">
      {/* Dynamic World-Aware Header (Adopted & refined from saju-universe-ten!) */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase" style={{ color: activeWorld?.accent ?? 'var(--text-muted)' }}>
          — {activeWorld ? activeWorld.brand : 'CAST EXPLORER'}
        </p>
        <h1 className="text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">
          {activeWorld
            ? t(`${activeWorld.code} 캐릭터 탐색`, `${activeWorld.code} Cast`)
            : t('캐릭터 탐색', 'Cast Explorer')}
        </h1>
        <p className="text-[14px] text-[var(--text-secondary)]">
          {activeWorldMeta
            ? activeWorldMeta.heroSub
            : t(
                '세 개의 세계관, 다섯 그룹의 대표 캐스트를 둘러보고 마음에 드는 상대를 찜해 두세요.',
                'Browse featured cast across three worlds and five groups, and save your favorites.'
              )}
        </p>
      </div>

      {/* Filter Pills + Search + Sort Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 pr-4 xl:py-0 xl:pr-0">
          <button
            type="button"
            onClick={() => setWorldFilter(null)}
            className={`shrink-0 whitespace-nowrap px-4 min-h-[38px] rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
              !activeWorld
                ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
            }`}
          >
            {t(`전체 (${CASTS.length})`, `All (${CASTS.length})`)}
          </button>
          {WORLDS.map((w) => {
            const active = activeWorld?.id === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setWorldFilter(w.id)}
                className={`shrink-0 whitespace-nowrap px-4 min-h-[38px] rounded-full text-[13px] font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0a0a0d] border-transparent'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
                style={active ? { backgroundColor: w.accent } : undefined}
              >
                {w.code}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex-1 xl:w-[210px] min-w-0">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('이름, 태그 검색...', 'Search name or tag...')}
              className="w-full min-h-[38px] pl-9 pr-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>
          <select
            aria-label={t('정렬 기준', 'Sort by')}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'chats')}
            className="min-h-[38px] px-3 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12.5px] text-[var(--text-secondary)] shrink-0"
          >
            <option value="popular">{t('실시간 인기순', 'Live Popular')}</option>
            <option value="chats">{t('기본 번호순', 'Default Order')}</option>
          </select>
        </div>
      </div>

      {/* Portrait Grid (2-col mobile, 3-col desktop) */}
      {filtered.length === 0 ? (
        <div className="surface-card rounded-[24px] p-12 text-center space-y-3">
          <p className="text-[15px] font-semibold">{t('조건에 맞는 캐스트가 없습니다.', 'No cast members match your filter.')}</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setWorldFilter(null);
            }}
            className="btn-ghost px-4 py-2 rounded-full text-[13px] cursor-pointer"
          >
            {t('필터 초기화', 'Reset Filters')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
          {filtered.map((c) => {
            const cm = castMeta(c);
            const isSaved = savedCastIds.includes(c.id);
            const bondScore = bonds[c.id] ?? 0;
            return (
              <article key={c.id} className="surface-card rounded-[22px] overflow-hidden flex flex-col group min-w-0">
                <div className="relative aspect-[3/4] overflow-hidden bg-[#0e0d12]">
                  <Link to={`/cast/${c.id}`} className="block w-full h-full">
                    <img
                      src={c.image}
                      alt={t(`${c.koName} 포트레이트`, `${c.name} portrait`)}
                      loading="lazy"
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/25" />
                  </Link>

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                    <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-[10.5px] font-semibold text-white">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]" /> {c.liveCount}
                    </span>
                    <button
                      type="button"
                      aria-label={t(`${c.koName} 찜 토글`, `Toggle save ${c.name}`)}
                      onClick={() => {
                        const nowSaved = toggleSaveCast(c.id);
                        toast(
                          nowSaved
                            ? t(`${c.koName}를 찜했습니다.`, `Saved ${c.name}.`)
                            : t(`${c.koName} 찜을 해제했습니다.`, `Removed ${c.name} from saved.`)
                        );
                      }}
                      className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center cursor-pointer"
                    >
                      <Heart className="w-4 h-4" fill={isSaved ? c.accent : 'none'} color={isSaved ? c.accent : '#ffffff'} />
                    </button>
                  </div>

                  <Link to={`/cast/${c.id}`} className="absolute bottom-3.5 left-3.5 right-3.5">
                    <div className="text-[10.5px] font-semibold tracking-[0.14em] uppercase" style={{ color: c.accent }}>
                      {c.group}
                    </div>
                    <h2 className="text-[20px] sm:text-[23px] font-extrabold text-[#f6f4ef] leading-tight">
                      {c.name} <span className="text-[13px] font-normal text-white/75">{c.koName}</span>
                    </h2>
                  </Link>
                </div>

                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-[13px] text-[var(--text-secondary)] line-clamp-2">{cm.headline}</p>
                    <div className="flex flex-wrap gap-1 text-[11px] text-[var(--text-muted)]">
                      {cm.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className="whitespace-nowrap">{tag}</span>
                      ))}
                      {bondScore > 0 && (
                        <span className="whitespace-nowrap" style={{ color: c.accent }}>
                          {t(`· 대화 ${bondScore}회`, `· ${bondScore} chats`)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/cast/${c.id}`}
                      className="btn-ghost flex-1 min-w-0 min-h-[38px] px-2 rounded-full text-[12.5px] font-medium flex items-center justify-center whitespace-nowrap"
                    >
                      {t('프로필', 'Profile')}
                    </Link>
                    <Link
                      to={`/talk/${c.id}`}
                      className="btn-ivory flex-1 min-w-0 min-h-[38px] px-2 rounded-full text-[12.5px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" /> {t('대화', 'Chat')}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
