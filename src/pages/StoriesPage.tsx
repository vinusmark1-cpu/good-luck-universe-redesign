import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import { STORIES, WORLDS, WorldId } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { useT } from '../i18n/translations';

export default function StoriesPage() {
  const [worldFilter, setWorldFilter] = useState<WorldId | 'all'>('all');
  const unlockedEndings = useUniverseStore((s) => s.unlockedEndings);
  const { isEn, t, storyMeta } = useT();

  useEffect(() => {
    document.title = t(
      '스토리 · 인터랙티브 시나리오 | GOOD LUCK UNIVERSE',
      'Interactive Stories | GOOD LUCK UNIVERSE'
    );
  }, [isEn]);

  const totalEndings = STORIES.reduce((sum, s) => sum + s.endings.length, 0);
  const unlockedCount = Object.values(unlockedEndings).reduce((sum, arr) => sum + arr.length, 0);
  const pct = totalEndings > 0 ? Math.round((unlockedCount / totalEndings) * 100) : 0;

  const filtered = STORIES.filter((st) => worldFilter === 'all' || st.worldId === worldFilter);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— INTERACTIVE STORIES</p>
          <h1 className="mt-1.5 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">{t('스토리', 'Stories')}</h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            {t(
              '3단계 선택지로 결말을 해금하면, 그 여운이 1:1 채팅방으로 그대로 이어집니다.',
              'Unlock endings across 3-step branching choices, and carry the aftermath straight into 1:1 chat.'
            )}
          </p>
        </div>

        {/* Collection Progress Widget */}
        <div className="surface-card rounded-2xl px-4 py-3 min-w-[230px] shrink-0 space-y-1.5">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-semibold tracking-[0.12em] uppercase text-[var(--text-muted)]">COLLECTION</span>
            <span className="font-bold tabular-nums text-[var(--world-destiny)] whitespace-nowrap">
              {t(`${unlockedCount} / ${totalEndings} 결말`, `${unlockedCount} / ${totalEndings} endings`)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
            <div className="h-full rounded-full bg-[var(--world-destiny)] transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* World Filter */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 pr-4">
        <button
          type="button"
          onClick={() => setWorldFilter('all')}
          className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[13px] font-semibold border cursor-pointer ${
            worldFilter === 'all'
              ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
              : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
          }`}
        >
          {t(`전체 (${STORIES.length})`, `All (${STORIES.length})`)}
        </button>
        {WORLDS.map((w) => (
          <button
            key={w.id}
            type="button"
            onClick={() => setWorldFilter(w.id)}
            className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-[13px] font-semibold border cursor-pointer ${
              worldFilter === w.id
                ? 'text-[#0a0a0d] border-transparent'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
            }`}
            style={worldFilter === w.id ? { backgroundColor: w.accent } : undefined}
          >
            {w.code}
          </button>
        ))}
      </div>

      {/* Widescreen Story Cards */}
      <div className="grid md:grid-cols-2 gap-5">
        {filtered.map((st) => {
          const sm = storyMeta(st);
          const got = unlockedEndings[st.id] ?? [];
          return (
            <Link
              key={st.id}
              to={`/stories/${st.id}`}
              className="surface-card group rounded-[24px] overflow-hidden flex flex-col hover:border-[var(--border-strong)] min-w-0"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-[#0e0d12]">
                <img src={st.image} alt={sm.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/25 to-transparent" />
                <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px] text-white">
                  <span className="truncate px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15">
                    {sm.location} · {st.time}
                  </span>
                  <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 tabular-nums">
                    {t(`결말 ${got.length} / ${st.endings.length}`, `Endings ${got.length} / ${st.endings.length}`)}
                  </span>
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-white/75">{sm.roleTag}</div>
                  <h2 className="mt-1 text-[20px] font-extrabold text-[#f6f4ef]">{sm.title}</h2>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4 min-w-0">
                <p className="font-serif-kr text-[14px] text-[var(--text-secondary)] leading-[1.65]">{sm.hook}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)] text-[12.5px]">
                  <div className="flex flex-wrap gap-1.5">
                    {got.map((ek) => {
                      const e = st.endings.find((x) => x.key === ek);
                      return e ? (
                        <span key={ek} className="shrink-0 whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--world-destiny-soft)] text-[var(--world-destiny)] text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3 shrink-0" /> {sm.endingTitle(ek, e.title)}
                        </span>
                      ) : null;
                    })}
                    {got.length === 0 && (
                      <span className="text-[var(--text-muted)] inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" /> {t('3단계 분기 시나리오', '3-Step Branching Scenario')}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 whitespace-nowrap font-semibold text-[var(--text-primary)]">{t('읽기 →', 'Read →')}</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
