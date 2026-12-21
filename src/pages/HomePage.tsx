import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Heart, MessageCircle, Pause, Play, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { CASTS, getCastById, STORIES, WORLDS } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { TiltCard } from '../components/media/TiltCard';
import { VoiceWaveformPlayer } from '../components/media/VoiceWaveformPlayer';
import { MomentsBar } from '../components/proactive/MomentsBar';
import { useT } from '../i18n/translations';

const HERO_ORDER = ['haneul', 'seoha', 'kael', 'rian', 'harin'];

export default function HomePage() {
  const navigate = useNavigate();
  const { threads, reducedMotion, savedCastIds, toggleSaveCast } = useUniverseStore();
  const { isEn, t, castMeta, worldMeta, storyMeta } = useT();
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [spotIdx, setSpotIdx] = useState(0);

  const heroCasts = HERO_ORDER.map((id) => getCastById(id));
  const slide = heroCasts[heroIdx];
  const slideMeta = castMeta(slide);
  const slideHasThread = Object.keys(threads).some((k) => k.startsWith(`${slide.id}:`));

  useEffect(() => {
    document.title = t(
      'GOOD LUCK UNIVERSE | AI 캐릭터 롤플레이 · 사주 리포트',
      'GOOD LUCK UNIVERSE | AI Character Roleplay & Saju Reports'
    );
  }, [isEn]);

  useEffect(() => {
    if (heroPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setHeroIdx((i) => (i + 1) % heroCasts.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [heroPaused, reducedMotion, heroCasts.length]);

  const recentThreads = Object.entries(threads)
    .map(([key, msgs]) => {
      const [castId, roleStr] = key.split(':');
      const cast = getCastById(castId);
      const roleIdx = Number(roleStr ?? 0);
      const last = msgs[msgs.length - 1];
      return { key, cast, roleIdx, last };
    })
    .slice(0, 3);

  const spotlight = CASTS[spotIdx];
  const spotMeta = castMeta(spotlight);

  return (
    <div className="space-y-10 md:space-y-14">
      {/* =================================================================
          0. BLOOMINGTALK-STYLE 24H MOMENTS STORY CIRCLES
          ================================================================= */}
      <MomentsBar />

      {/* =================================================================
          1. CINEMATIC HERO CAROUSEL
          ================================================================= */}
      <section aria-label={t('추천 스토리 배너', 'Featured story banner')}>
        <div className="relative rounded-[26px] overflow-hidden border border-[var(--border-subtle)] bg-[#0b0b0f] min-h-[460px] md:min-h-[520px] shadow-2xl">
          <div className="absolute inset-0">
            <img
              src={slide.heroImage ?? slide.image}
              alt={t(`${slide.koName} 추천 스토리`, `${slide.name} featured story`)}
              fetchPriority={heroIdx === 0 ? 'high' : 'auto'}
              className="w-full h-full object-cover object-[72%_center] transition-opacity duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#08080b] via-[#08080b]/82 md:via-[#08080b]/68 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#08080b]/92 via-transparent to-[#08080b]/25" />
          </div>

          <div className="relative z-10 p-6 md:p-10 flex flex-col justify-between min-h-[460px] md:min-h-[520px]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[11.5px] tracking-[0.16em] uppercase text-[#c8c3d0] min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: slide.accent }} />
                <span className="truncate">
                  {t(`오늘의 스토리 · ${slide.koName} · ${slide.group}`, `FEATURED STORY · ${slide.name} · ${slide.group}`)}
                </span>
              </div>
              <Link
                to="/worlds"
                className="hidden sm:inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium text-[#e7e2ee] bg-white/10 hover:bg-white/20 border border-white/15 backdrop-blur-md transition-colors"
              >
                <span>{t('세계관 가이드', 'Worlds Guide')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="max-w-[520px] my-8">
              <h1 className="text-[30px] sm:text-[40px] lg:text-[46px] font-extrabold leading-[1.16] tracking-[-0.035em] text-[#f6f4ef]">
                {slideMeta.headline}
              </h1>
              <p className="mt-4 text-[14.5px] md:text-[15.5px] leading-[1.68] text-[#cbc6d3] max-w-[430px]">
                {slideMeta.bio}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate(slideHasThread ? `/talk/${slide.id}` : `/cast/${slide.id}`)}
                  className="shimmer-btn shrink-0 whitespace-nowrap min-h-[46px] px-6 rounded-full bg-[#f5f2eb] text-[#0a0a0d] hover:bg-white text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>
                    {slideHasThread
                      ? t('대화 이어하기', 'Resume Chat')
                      : t('대화 시작하기', 'Start Chat')}
                  </span>
                </button>
                <Link
                  to={`/stories/${slide.storyId}`}
                  className="shrink-0 whitespace-nowrap min-h-[46px] px-5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[#f6f4ef] text-[14px] font-medium inline-flex items-center gap-2 backdrop-blur-md transition-colors"
                >
                  <span>{t('▸ 스토리 보기', '▸ Read Story')}</span>
                </Link>
              </div>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i - 1 + heroCasts.length) % heroCasts.length)}
                  aria-label={t('이전 슬라이드', 'Previous slide')}
                  className="w-9 h-9 rounded-full border border-white/15 bg-black/40 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-1.5" role="tablist" aria-label={t('히어로 슬라이드', 'Hero slides')}>
                  {heroCasts.map((c, idx) => (
                    <button
                      key={`${c.id}-${heroIdx}`}
                      type="button"
                      onClick={() => setHeroIdx(idx)}
                      aria-label={t(`${idx + 1}번 스토리`, `Story ${idx + 1}`)}
                      className={`h-1.5 rounded-full bg-white/25 overflow-hidden transition-all cursor-pointer ${
                        idx === heroIdx ? 'w-9' : 'w-4 hover:bg-white/45'
                      }`}
                    >
                      <span
                        className={`block h-full w-full bg-[#f6f4ef] hero-progress-fill ${
                          idx === heroIdx && !reducedMotion ? 'running' : ''
                        } ${heroPaused ? 'paused' : ''}`}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setHeroIdx((i) => (i + 1) % heroCasts.length)}
                  aria-label={t('다음 슬라이드', 'Next slide')}
                  className="w-9 h-9 rounded-full border border-white/15 bg-black/40 hover:bg-white/15 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setHeroPaused((p) => !p)}
                  aria-label={
                    heroPaused
                      ? t('자동 재생 시작', 'Resume autoplay')
                      : t('자동 재생 정지', 'Pause autoplay')
                  }
                  className="w-9 h-9 rounded-full border border-white/15 bg-black/40 hover:bg-white/15 text-white/80 flex items-center justify-center cursor-pointer"
                >
                  {heroPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
              </div>

              <svg width="124" height="40" viewBox="0 0 124 40" fill="none" className="hidden sm:block opacity-90 select-none" aria-hidden="true">
                <text x="118" y="28" textAnchor="end" fontFamily="Georgia, serif" fontStyle="italic" fontSize="25" fill="#f6f4ef">
                  {slide.sig}
                </text>
                <path d="M20 34 C 50 29, 86 31, 116 32" stroke={slide.accent} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          2. PERSONALIZED RECENT CHATS (Shown dynamically once user chats)
          ================================================================= */}
      {recentThreads.length > 0 && (
        <section aria-label={t('최근 이어하던 대화', 'Recent conversations')} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-bold">{t('최근 이어하던 대화', 'Continue Chatting')}</h2>
            <Link to="/chat" className="text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">
              {t('전체 기록 →', 'All Chats →')}
            </Link>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {recentThreads.map(({ key, cast, roleIdx, last }) => {
              const cm = castMeta(cast);
              return (
                <Link
                  key={key}
                  to={`/talk/${cast.id}?r=${roleIdx}`}
                  className="surface-card rounded-2xl p-3.5 flex items-center gap-3 hover:border-[var(--border-strong)] min-w-0"
                >
                  <img src={cast.image} alt={cm.displayName} className="w-11 h-11 rounded-full object-cover object-top shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-bold truncate">
                        {cm.displayName} · {cm.roles[roleIdx]?.label ?? cast.roles[roleIdx]?.label}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)] shrink-0">{last?.time}</span>
                    </div>
                    <p className="text-[12px] text-[var(--text-muted)] truncate mt-0.5">{last?.text}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* =================================================================
          3. THREE WORLDS (Deep Links to /worlds/:slug)
          ================================================================= */}
      <section aria-labelledby="homeWorldsHeading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— THREE WORLDS</p>
            <h2 id="homeWorldsHeading" className="mt-1.5 text-[24px] md:text-[28px] font-extrabold tracking-[-0.03em]">
              {t('세 개의 세계관', 'Three Worlds')}
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--text-muted)]">
              {t(
                '다섯 개의 그룹, 77명의 캐릭터가 각자의 밤에서 기다립니다.',
                'Five groups and 77 cast members await in their own midnight worlds.'
              )}
            </p>
          </div>
          <Link to="/worlds" className="shrink-0 whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            {t('전체 보기 →', 'View All →')}
          </Link>
        </div>

        <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 pr-4 md:pb-0 md:pr-0">
          {WORLDS.map((w) => {
            const wm = worldMeta(w);
            return (
              <TiltCard
                key={w.id}
                spotColor={`${w.accent}33`}
                className="snap-start shrink-0 w-[80vw] sm:w-[60vw] md:w-auto min-w-0 rounded-[22px] overflow-hidden border border-[var(--border-subtle)] bg-[#0f0e12]"
              >
                <Link to={`/worlds/${w.id}`} className="group block relative min-h-[240px] md:min-h-[260px] lg:min-h-[270px] overflow-hidden">
                  <img
                    src={w.image}
                    alt={w.brand}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0b0a0d] via-[#0b0a0d]/45 to-[#0b0a0d]/20" />
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-[11px]">
                    <span
                      className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border font-semibold tracking-[0.12em] uppercase"
                      style={{ borderColor: `${w.accent}55`, color: w.accent }}
                    >
                      {w.code}
                    </span>
                    <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white/90">
                      {t(`${w.castCount}인`, `${w.castCount} cast`)}
                    </span>
                  </div>
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-serif-kr text-[22px] lg:text-[24px] font-bold tracking-[0.06em] text-[#f6f4ef] leading-tight">{w.code}</h3>
                      <p className="mt-1 text-[12.5px] lg:text-[13px] text-[#ddd6ca] line-clamp-2">{wm.tagline}</p>
                      <p className="mt-1 text-[10.5px] tracking-[0.1em] uppercase truncate" style={{ color: w.accent }}>
                        {w.groups.join(' · ')}
                      </p>
                    </div>
                    <span className="w-8 h-8 lg:w-9 lg:h-9 rounded-full border border-white/25 bg-black/45 text-white flex items-center justify-center shrink-0">
                      →
                    </span>
                  </div>
                </Link>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          4. LIVE POPULAR CAST SPOTLIGHT + 5S VOICE PREVIEW
          ================================================================= */}
      <section aria-labelledby="homeCastHeading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— LIVE POPULAR CAST</p>
            <h2 id="homeCastHeading" className="mt-1.5 text-[24px] md:text-[28px] font-extrabold tracking-[-0.03em]">
              {t('그룹별 인기 1위 캐스트', 'Popular Cast Spotlight')}
            </h2>
          </div>
          <Link to="/cast" className="shrink-0 whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            {t('캐릭터 탐색 →', 'Explore Cast →')}
          </Link>
        </div>

        {/* 5-Cast Selector Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-1 pr-4" role="tablist" aria-label={t('인기 캐스트 선택', 'Select popular cast')}>
          {CASTS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={idx === spotIdx}
              onClick={() => setSpotIdx(idx)}
              className={`shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-2xl border transition-all cursor-pointer whitespace-nowrap ${
                idx === spotIdx
                  ? 'bg-[var(--bg-elevated)] border-[var(--border-strong)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] opacity-75 hover:opacity-100'
              }`}
            >
              <img src={c.image} alt={isEn ? c.name : c.koName} className="w-8 h-8 rounded-full object-cover object-top shrink-0" />
              <div className="text-left">
                <div className="text-[12px] font-bold leading-tight">{c.num} {c.name}</div>
                <div className="text-[10.5px] text-[var(--text-muted)]">{c.group}</div>
              </div>
            </button>
          ))}
        </div>

        {/* Active Spotlight Card */}
        <div className="surface-card rounded-[26px] overflow-hidden grid lg:grid-cols-12 min-w-0">
          <div className="lg:col-span-5 min-w-0 relative min-h-[340px] lg:min-h-[430px] bg-[#0c0b10]">
            <img
              src={spotlight.image}
              alt={t(`${spotlight.koName} 실사 포트레이트`, `${spotlight.name} portrait`)}
              loading="lazy"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25" />
            <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
              <span className="inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]" />{' '}
                {t(`LIVE · ${spotlight.liveCount}명`, `LIVE · ${spotlight.liveCount}`)}
              </span>
              <button
                type="button"
                aria-label={t(`${spotlight.koName} 찜하기`, `Save ${spotlight.name}`)}
                onClick={() => {
                  const saved = toggleSaveCast(spotlight.id);
                  toast(
                    saved
                      ? t(`${spotlight.koName}를 찜한 캐스트에 추가했습니다.`, `Added ${spotlight.name} to saved casts.`)
                      : t(`${spotlight.koName} 찜을 해제했습니다.`, `Removed ${spotlight.name} from saved casts.`)
                  );
                }}
                className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center cursor-pointer"
              >
                <Heart
                  className="w-4 h-4"
                  fill={savedCastIds.includes(spotlight.id) ? spotlight.accent : 'none'}
                  color={savedCastIds.includes(spotlight.id) ? spotlight.accent : '#ffffff'}
                />
              </button>
            </div>
            <div className="absolute bottom-3 right-4 font-serif-kr text-[48px] font-bold leading-none text-white/25 select-none">
              {spotlight.num}
            </div>
          </div>

          <div className="lg:col-span-7 min-w-0 p-5 md:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-semibold border" style={{ borderColor: spotlight.accent, color: spotlight.accent }}>
                  {spotlight.group}
                </span>
                <span className="text-[11px] tracking-[0.16em] uppercase text-[var(--text-muted)]">{spotlight.worldBrand}</span>
              </div>

              <div className="min-w-0">
                <h3 className="text-[30px] md:text-[36px] font-extrabold tracking-[-0.03em] leading-none">
                  {spotlight.name} <span className="text-[18px] font-medium text-[var(--text-muted)] ml-1">{spotlight.koName}</span>
                </h3>
                <p className="mt-2 text-[14.5px] font-semibold text-[var(--text-primary)]">{spotMeta.headline}</p>
                <p className="mt-1 text-[13.5px] text-[var(--text-secondary)] leading-[1.65]">{spotMeta.bio}</p>
              </div>

              <VoiceWaveformPlayer
                castName={spotMeta.displayName}
                quote={spotMeta.quote}
                accent={spotlight.accent}
                freqs={spotlight.voiceFreqs}
                label={`VOICE LETTER · ${spotMeta.voiceLabel}`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
              <Link to={`/talk/${spotlight.id}`} className="btn-ivory shrink-0 min-h-[44px] px-5 rounded-full text-[13.5px] font-semibold inline-flex items-center gap-2 whitespace-nowrap">
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{t(`${spotlight.koName}와 바로 대화`, `Chat with ${spotlight.name}`)}</span>
              </Link>
              <Link to={`/cast/${spotlight.id}`} className="btn-ghost shrink-0 min-h-[44px] px-4 rounded-full text-[13.5px] font-medium inline-flex items-center whitespace-nowrap">
                {t('프로필 · 관계 선택 →', 'Profile & Roles →')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================================
          5. RECOMMENDED INTERACTIVE STORIES (3-Card Landscape Teaser)
          ================================================================= */}
      <section aria-labelledby="homeStoriesHeading" className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.24em] uppercase text-[var(--text-muted)]">— INTERACTIVE STORIES</p>
            <h2 id="homeStoriesHeading" className="mt-1.5 text-[24px] md:text-[28px] font-extrabold tracking-[-0.03em]">
              {t('당신을 위한 스토리', 'Interactive Stories')}
            </h2>
          </div>
          <Link to="/stories" className="shrink-0 whitespace-nowrap text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
            {t('스토리 전체 →', 'All Stories →')}
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {STORIES.slice(0, 3).map((st) => {
            const sm = storyMeta(st);
            return (
              <Link
                key={st.id}
                to={`/stories/${st.id}`}
                className="surface-card group rounded-[20px] overflow-hidden flex flex-col hover:border-[var(--border-strong)] min-w-0"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-[#0e0d12]">
                  <img src={st.image} alt={sm.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute bottom-2.5 left-3 text-[11px] text-white/85 px-2 py-0.5 rounded-full bg-black/50 backdrop-blur-md">
                    {sm.location} · {st.time}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2 min-w-0">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-muted)]">{sm.roleTag}</div>
                    <h3 className="mt-1 text-[16px] font-bold leading-snug">{sm.title}</h3>
                    <p className="mt-1 text-[13px] text-[var(--text-secondary)] line-clamp-2">{sm.hook}</p>
                  </div>
                  <div className="text-[12px] font-semibold text-[var(--text-primary)] pt-1">
                    {t('선택지 시작하기 →', 'Begin Story →')}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* =================================================================
          6. DUAL PROMO BANNERS (2027 98% Saju Report + Exclusive VIP & Letters)
          ================================================================= */}
      <section aria-label={t('핵심 이벤트 및 운세', 'Featured events and fortune')} className="grid md:grid-cols-2 gap-4">
        <Link
          to="/fortune/report-2027"
          className="surface-card rounded-[24px] p-6 flex flex-col justify-between gap-5 hover:border-[var(--world-destiny)]/60 group min-w-0"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-[var(--world-destiny)] text-[#0a0a0d] font-bold">
                {t('98% 할인', '98% OFF')}
              </span>
              <span className="text-[var(--world-destiny)] font-semibold tracking-[0.14em] uppercase">SAJU BOYS EDITION</span>
            </div>
            <h3 className="text-[22px] font-extrabold leading-snug">
              {t('2027 종합운세, 사주 보이즈가 직접 읽어드립니다.', '2027 Annual Fortune, read personally by SAJU BOYS.')}
            </h3>
            <div className="flex items-baseline gap-2.5">
              <span className="text-[14px] line-through text-[var(--text-muted)]">{t('50,000원', '₩50,000')}</span>
              <span className="text-[26px] font-extrabold">{t('1,000원', '₩1,000')}</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--world-destiny)]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 shrink-0" />
              {t('1-Step 무료 맛보기 & 상담관 5인', 'Free 1-Step Preview & 5 Counselors')}
            </span>
            <span className="group-hover:translate-x-1 transition-transform shrink-0">→</span>
          </div>
        </Link>

        <Link
          to="/events"
          className="surface-card rounded-[24px] p-6 flex flex-col justify-between gap-5 hover:border-[var(--world-friends)]/60 group min-w-0"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              <span className="shrink-0 whitespace-nowrap px-2.5 py-1 rounded-full bg-[var(--world-friends)] text-[#0a0a0d] font-bold">
                {t('오픈 기념', 'LAUNCH OFFER')}
              </span>
              <span className="text-[var(--world-friends)] font-semibold tracking-[0.14em] uppercase">
                {t('GOOD LUCK FRIENDS · 별빛 우체국', 'GOOD LUCK FRIENDS · STARLIGHT POST')}
              </span>
            </div>
            <h3 className="text-[22px] font-extrabold leading-snug">
              {t('독점권 1개월 무료 쿠폰 & 다섯 통의 비밀 편지', '1-Month Free Exclusive Pass & Five Secret Letters')}
            </h3>
            <p className="text-[13.5px] text-[var(--text-secondary)]">
              {t(
                '독점료 0원(300,000원 면제) · 첫 결제 50% 할인 + 세계관 미션 달성 시 비밀 편지 해금',
                '₩0 Exclusive Fee (₩300,000 waived) · 50% off first month + unlock secret letters via missions'
              )}
            </p>
          </div>
          <div className="flex items-center justify-between text-[13px] font-semibold text-[var(--world-friends)]">
            <span>{t('쿠폰 발급 & 비밀 편지 확인', 'Claim Coupon & Open Letters')}</span>
            <span className="group-hover:translate-x-1 transition-transform shrink-0">→</span>
          </div>
        </Link>
      </section>
    </div>
  );
}
