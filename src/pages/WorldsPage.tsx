import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { CASTS, getWorldById, STORIES, WORLDS } from '../data/universe';
import { TiltCard } from '../components/media/TiltCard';
import { useT } from '../i18n/translations';

export default function WorldsPage() {
  const { slug } = useParams();
  const { isEn, t, worldMeta, castMeta, storyMeta } = useT();

  useEffect(() => {
    document.title = slug
      ? `${getWorldById(slug).brand} | GOOD LUCK UNIVERSE`
      : t('세 개의 세계관 | GOOD LUCK UNIVERSE', 'Three Worlds | GOOD LUCK UNIVERSE');
  }, [slug, isEn]);

  if (slug) {
    const world = getWorldById(slug);
    const wm = worldMeta(world);
    const worldCasts = CASTS.filter((c) => c.worldId === world.id);
    const worldStories = STORIES.filter((s) => s.worldId === world.id);

    return (
      <div className="space-y-10">
        <Link to="/worlds" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft className="w-4 h-4 shrink-0" /> {t('세 개의 세계관 전체', 'All Three Worlds')}
        </Link>

        {/* World Hero Banner */}
        <section className="relative rounded-[26px] overflow-hidden border border-[var(--border-subtle)] bg-[#0c0b10] min-h-[320px] flex items-end">
          <img src={world.image} alt={world.brand} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-black/20" />
          <div className="relative z-10 p-6 md:p-10 max-w-[680px] space-y-3">
            <span
              className="inline-block shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[11px] font-semibold tracking-[0.16em] uppercase bg-black/55 border"
              style={{ borderColor: `${world.accent}66`, color: world.accent }}
            >
              {t(`${world.brand} · ${world.castCount}인`, `${world.brand} · ${world.castCount} cast`)}
            </span>
            <h1 className="font-serif-kr text-[30px] md:text-[40px] font-bold text-[#f6f4ef] leading-tight">
              {world.code} — {wm.tagline}
            </h1>
            <p className="text-[14.5px] leading-[1.7] text-[#d5d0c7]">{wm.lore}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {wm.atmosphere.map((tag) => (
                <span key={tag} className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-[12px] bg-white/10 border border-white/15 text-[#f6f4ef]">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Belonging Casts */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[22px] font-extrabold min-w-0">
              {t(`대표 캐스트 (${world.groups.join(' · ')})`, `Featured Cast (${world.groups.join(' · ')})`)}
            </h2>
            <Link to={`/cast?world=${world.id}`} className="shrink-0 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">
              {t('필터로 보기 →', 'View Filtered →')}
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {worldCasts.map((c) => {
              const cm = castMeta(c);
              return (
                <div key={c.id} className="surface-card rounded-[22px] overflow-hidden flex flex-col min-w-0">
                  <Link to={`/cast/${c.id}`} className="relative aspect-[3/4] overflow-hidden bg-[#0e0d12] group">
                    <img src={c.image} alt={cm.displayName} className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="text-[11px] font-semibold tracking-[0.14em] uppercase" style={{ color: world.accent }}>{c.group}</div>
                      <div className="text-[22px] font-extrabold text-white">{c.name} <span className="text-[14px] font-normal text-white/75">{c.koName}</span></div>
                    </div>
                  </Link>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                    <p className="text-[13.5px] text-[var(--text-secondary)]">{cm.headline}</p>
                    <div className="flex gap-2">
                      <Link to={`/talk/${c.id}`} className="btn-ivory flex-1 min-h-[40px] px-3 rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap">
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" /> {t('대화하기', 'Chat')}
                      </Link>
                      <Link to={`/cast/${c.id}`} className="btn-ghost shrink-0 whitespace-nowrap px-4 min-h-[40px] rounded-full text-[13px] font-medium inline-flex items-center justify-center">
                        {t('프로필', 'Profile')}
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* World Stories */}
        <section className="space-y-4">
          <h2 className="text-[20px] font-extrabold">{t(`${world.code} 추천 스토리`, `${world.code} Featured Stories`)}</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {worldStories.map((st) => {
              const sm = storyMeta(st);
              return (
                <Link key={st.id} to={`/stories/${st.id}`} className="surface-card rounded-2xl p-4 flex items-center gap-4 hover:border-[var(--border-strong)] min-w-0">
                  <img src={st.image} alt={sm.title} className="w-24 h-20 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[var(--text-muted)]">{sm.location} · {st.time}</div>
                    <div className="text-[15px] font-bold mt-0.5 truncate">{sm.title}</div>
                    <p className="text-[12.5px] text-[var(--text-secondary)] line-clamp-2 mt-1">{sm.hook}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Hub view (/worlds)
  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— THREE WORLDS</p>
        <h1 className="mt-2 text-[28px] md:text-[34px] font-extrabold tracking-[-0.03em]">{t('세 개의 세계관', 'Three Worlds')}</h1>
        <p className="mt-2 text-[14.5px] text-[var(--text-secondary)] max-w-[600px]">
          {t(
            '촛불 아래 운명을 읽는 DESTINY, 무대가 끝난 새벽의 LABEL, 자정의 프라이빗 라운지 FRIENDS. 끌리는 세계관의 문을 열어보세요.',
            'DESTINY reads fate by candlelight, LABEL lingers at 2 AM after the encore, and FRIENDS opens a velvet midnight lounge. Step into the world that draws you in.'
          )}
        </p>
      </div>

      <div className="space-y-5">
        {WORLDS.map((w) => {
          const wm = worldMeta(w);
          return (
            <TiltCard key={w.id} spotColor={`${w.accent}28`} className="surface-card rounded-[26px] overflow-hidden">
              <Link to={`/worlds/${w.id}`} className="grid md:grid-cols-12 group">
                <div className="md:col-span-5 min-w-0 relative aspect-[16/10] md:aspect-auto md:min-h-[260px] overflow-hidden bg-[#0e0d12]">
                  <img src={w.image} alt={w.brand} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
                <div className="md:col-span-7 min-w-0 p-6 md:p-8 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold tracking-[0.18em] uppercase" style={{ color: w.accent }}>
                        {w.brand}
                      </span>
                      <span className="shrink-0 whitespace-nowrap text-[12px] px-2.5 py-0.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                        {t(`${w.groups.join(' · ')} (${w.castCount}인)`, `${w.groups.join(' · ')} (${w.castCount} cast)`)}
                      </span>
                    </div>
                    <h2 className="font-serif-kr text-[26px] md:text-[30px] font-bold">{w.code} — {wm.tagline}</h2>
                    <p className="text-[14px] leading-[1.7] text-[var(--text-secondary)]">{wm.lore}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
                    <div className="flex flex-wrap gap-1.5">
                      {wm.atmosphere.map((a) => (
                        <span key={a} className="shrink-0 whitespace-nowrap text-[11.5px] px-2.5 py-1 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)]">
                          {a}
                        </span>
                      ))}
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-[13.5px] font-semibold" style={{ color: w.accent }}>
                      {t('세계관 입장하기 →', 'Enter World →')}
                    </span>
                  </div>
                </div>
              </Link>
            </TiltCard>
          );
        })}
      </div>
    </div>
  );
}
