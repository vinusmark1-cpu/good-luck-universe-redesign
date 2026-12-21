import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Gift, Heart, MessageCircle, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { getBondStage, getCastById, STORIES } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { TiltCard } from '../components/media/TiltCard';
import { VoiceWaveformPlayer } from '../components/media/VoiceWaveformPlayer';
import { VoiceCallModal } from '../components/proactive/VoiceCallModal';
import { useT } from '../i18n/translations';

export default function CastProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const cast = getCastById(id ?? 'seoha');
  const [roleIdx, setRoleIdx] = useState(0);
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);

  const { savedCastIds, toggleSaveCast, bonds, unlockedEndings } = useUniverseStore();
  const { isEn, t, castMeta, storyMeta, bondLabel } = useT();
  const cm = castMeta(cast);
  const isSaved = savedCastIds.includes(cast.id);
  const bondScore = bonds[cast.id] ?? 0;
  const bond = getBondStage(bondScore);
  const story = STORIES.find((s) => s.id === cast.storyId) ?? STORIES[0];
  const sm = storyMeta(story);
  const unlockedCount = (unlockedEndings[story.id] ?? []).length;

  useEffect(() => {
    setRoleIdx(0);
    document.title = t(
      `${cast.koName} (${cast.name}) 프로필 | GOOD LUCK UNIVERSE`,
      `${cast.name} Profile | GOOD LUCK UNIVERSE`
    );
  }, [cast, isEn]);

  const activeRole = cm.roles[roleIdx] ?? cm.roles[0];

  return (
    <div className="space-y-10">
      <Link to="/cast" className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
        <ArrowLeft className="w-4 h-4 shrink-0" /> {t('캐릭터 탐색으로 돌아가기', 'Back to Cast Explorer')}
      </Link>

      {/* Asymmetric 2-Column Hero Profile */}
      <div className="grid lg:grid-cols-12 gap-7 items-start min-w-0">
        {/* Left Tall 35mm Portrait */}
        <div className="lg:col-span-5 min-w-0">
          <TiltCard spotColor={`${cast.accent}33`} className="rounded-[26px] overflow-hidden border border-[var(--border-strong)] bg-[#0c0b10] relative aspect-[3/4]">
            <img src={cast.image} alt={t(`${cast.koName} 포트레이트`, `${cast.name} portrait`)} className="w-full h-full object-cover object-top" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
            <button
              type="button"
              aria-label={t(`${cast.koName} 찜하기`, `Save ${cast.name}`)}
              onClick={() => {
                const saved = toggleSaveCast(cast.id);
                toast(
                  saved
                    ? t(`${cast.koName}를 찜했습니다.`, `Saved ${cast.name}.`)
                    : t(`${cast.koName} 찜을 해제했습니다.`, `Removed ${cast.name} from saved.`)
                );
              }}
              className="absolute top-4 right-4 w-11 h-11 rounded-full bg-black/55 backdrop-blur-md border border-white/20 flex items-center justify-center cursor-pointer"
            >
              <Heart className="w-5 h-5" fill={isSaved ? cast.accent : 'none'} color={isSaved ? cast.accent : '#ffffff'} />
            </button>
            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2 text-white">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11.5px] truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] shrink-0" /> {cm.status}
              </span>
              <span className="text-[12px] text-white/75 shrink-0 whitespace-nowrap">
                {t(`누적 ${cast.totalChats}`, cm.totalChats)}
              </span>
            </div>
          </TiltCard>
        </div>

        {/* Right Interactive Role & Voice Panel */}
        <div className="lg:col-span-7 min-w-0 space-y-6">
          <div className="space-y-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <Link to={`/worlds/${cast.worldId}`} className="font-semibold tracking-[0.14em] uppercase hover:underline" style={{ color: cast.accent }}>
                {cast.worldBrand}
              </Link>
              <span className="text-[var(--text-muted)]">/</span>
              <span className="text-[var(--text-secondary)]">{cast.group}</span>
            </div>

            <h1 className="text-[34px] md:text-[42px] font-extrabold tracking-[-0.03em] leading-none">
              {cast.name} <span className="text-[20px] font-semibold text-[var(--text-muted)] ml-1">{cast.koName}</span>
            </h1>

            <p className="text-[13px] text-[var(--text-muted)]">
              {t(
                `${cast.koName} · ${cast.age}세 · 취미 ${cast.hobby}`,
                `${cast.name} · Age ${cast.age} · Hobby: ${cm.hobby}`
              )}
            </p>

            <p className="text-[15px] leading-[1.72] text-[var(--text-secondary)]">{cm.bio}</p>

            <div className="flex flex-wrap gap-2 text-[12.5px]" style={{ color: cast.accent }}>
              {cm.tags.map((tag) => (
                <span key={tag} className="shrink-0 px-2.5 py-1 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] whitespace-nowrap">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* 4-Mode Interactive Relationship Selector */}
          <div className="surface-card rounded-[22px] p-5 space-y-4 min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <h2 className="text-[15px] font-bold">{t('어떤 관계로 만날까요?', 'Choose your relationship')}</h2>
              <span className="text-[11.5px] text-[var(--text-muted)]">
                {t('관계별로 대화 기록이 분리 저장됩니다', 'Each role saves its own chat thread')}
              </span>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('관계 모드 선택', 'Select relationship role')}>
              {cm.roles.map((r, idx) => {
                const active = idx === roleIdx;
                return (
                  <button
                    key={r.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRoleIdx(idx)}
                    className={`shrink-0 whitespace-nowrap px-4 min-h-[40px] rounded-full text-[13px] font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'text-[#0a0a0d] border-transparent'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                    }`}
                    style={active ? { backgroundColor: cast.accent } : undefined}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>

            {/* Dynamic Greeting Preview */}
            <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4">
              <p className="font-serif-kr italic text-[14.5px] leading-[1.7] text-[var(--text-primary)]">
                “{activeRole.greeting}”
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate(`/talk/${cast.id}?r=${roleIdx}`)}
                className="shimmer-btn btn-ivory shrink-0 min-h-[46px] px-5 rounded-full text-[13.5px] font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{t(`‘${activeRole.label}’로 대화 시작`, `Chat as ‘${activeRole.label}’`)}</span>
              </button>
              <button
                type="button"
                onClick={() => setVoiceCallOpen(true)}
                className="btn-ghost shrink-0 min-h-[46px] px-4 rounded-full text-[13.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Phone className="w-4 h-4 shrink-0" style={{ color: cast.accent }} />
                <span>{t('30초 보이스콜', '30s Voice Call')}</span>
              </button>
              <Link
                to={`/stories/${story.id}`}
                className="btn-ghost shrink-0 min-h-[46px] px-4 rounded-full text-[13.5px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>{t('스토리', 'Story')}</span>
              </Link>
            </div>
          </div>

          {/* 5s Voice Waveform Sample */}
          <VoiceWaveformPlayer
            castName={cm.displayName}
            quote={cm.quote}
            accent={cast.accent}
            freqs={cast.voiceFreqs}
            label={`VOICE LETTER · ${cm.voiceLabel}`}
          />
        </div>
      </div>

      {/* Bottom Cross-Feature Row: Linked Story + Bond Meter + Secret Letter */}
      <div className="grid md:grid-cols-2 gap-5 min-w-0">
        <Link
          to={`/stories/${story.id}`}
          className="surface-card rounded-[22px] overflow-hidden flex items-center gap-4 p-4 hover:border-[var(--border-strong)] min-w-0"
        >
          <img src={story.image} alt={sm.title} className="w-24 h-24 rounded-2xl object-cover shrink-0" />
          <div className="min-w-0 space-y-1">
            <div className="text-[11px] font-semibold tracking-[0.14em] uppercase" style={{ color: cast.accent }}>
              {t(`STORY · ${unlockedCount} / ${story.endings.length} 결말`, `STORY · ${unlockedCount} / ${story.endings.length} endings`)}
            </div>
            <h3 className="text-[16px] font-bold truncate">{sm.title}</h3>
            <p className="text-[12.5px] text-[var(--text-secondary)] line-clamp-2">{sm.hook}</p>
          </div>
        </Link>

        <div className="surface-card rounded-[22px] p-5 flex flex-col justify-between gap-4 min-w-0">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
              <span className="font-bold">{t(`${cast.koName} · 나의 관계`, `${cast.name} · My Bond`)}</span>
              <span className="text-[12.5px] font-semibold whitespace-nowrap" style={{ color: cast.accent }}>
                {bondLabel(bond.label)} ({bondScore} / {bond.nextTarget})
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-surface)] overflow-hidden">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${bond.progress}%`, backgroundColor: cast.accent }} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)] text-[12.5px]">
            <Link to="/events" className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              <Gift className="w-4 h-4 shrink-0" style={{ color: cast.accent }} />
              <span>{t('별빛 우체국 비밀 편지 이벤트 →', 'Starlight Post Office Secret Letters →')}</span>
            </Link>
          </div>
        </div>
      </div>

      <VoiceCallModal cast={cast} open={voiceCallOpen} onClose={() => setVoiceCallOpen(false)} />
    </div>
  );
}
