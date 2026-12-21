import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUp, BadgeCheck, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { toast } from 'sonner';
import { getCastById } from '../../data/universe';
import { CharacterMoment, MOMENTS } from '../../data/proactive';
import { useUniverseStore } from '../../store/useUniverseStore';
import { useSoundCue } from '../../hooks/useSoundCue';
import { useT } from '../../i18n/translations';

export function MomentsBar() {
  const navigate = useNavigate();
  const playCue = useSoundCue();
  const { viewedMomentIds, markMomentViewed, injectMomentReply, markThreadRead } = useUniverseStore();
  const { isEn, t, momentSlideMeta } = useT();

  const [activeMoment, setActiveMoment] = useState<CharacterMoment | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveMoment(null);
    };
    if (activeMoment) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeMoment]);

  const openStory = (m: CharacterMoment) => {
    setActiveMoment(m);
    setSlideIdx(0);
    setReplyText('');
    markMomentViewed(m.castId);
  };

  const sendReplyToChat = (castId: string, text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const { accepted, blocked } = injectMomentReply(castId, clean);
    if (!accepted) return;
    playCue('send');
    markThreadRead(castId);
    setActiveMoment(null);
    const cast = getCastById(castId);
    if (blocked) {
      toast(
        t(
          `${cast.koName}와의 채팅방에 안내 메시지가 도착했어요.`,
          `A notice arrived in your chat with ${cast.name}.`
        )
      );
    } else {
      toast.success(
        t(`${cast.koName}에게 스토리 답장을 보냈어요!`, `Sent your Moment reply to ${cast.name}!`),
        {
          description: t('채팅방에서 바로 답장이 도착했습니다.', 'A direct reply is waiting in chat.'),
        }
      );
    }
    navigate(`/talk/${castId}?r=0`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMoment) return;
    sendReplyToChat(activeMoment.castId, replyText);
  };

  const activeCast = activeMoment ? getCastById(activeMoment.castId) : null;
  const activeSlide = activeMoment ? activeMoment.slides[slideIdx] : null;
  const activeSlideMeta =
    activeMoment && activeSlide ? momentSlideMeta(activeMoment.castId, slideIdx, activeSlide) : null;

  return (
    <>
      {/* Horizontal Story Circles Strip (BloomingTalk PRIVATE SNS Moments!) */}
      <section aria-label={t('캐릭터 Moments 스토리', 'Cast Moments stories')} className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="shrink-0 text-[11px] font-bold tracking-[0.2em] uppercase text-[var(--text-muted)]">MOMENTS</span>
            <span className="text-[12px] text-[var(--text-muted)] truncate">
              {t('24시간 캐스트 근황 · 눌러서 바로 답장', '24h cast updates · tap to reply')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar py-1.5 px-1 pr-4">
          {MOMENTS.map((m) => {
            const cast = getCastById(m.castId);
            const isViewed = viewedMomentIds.includes(m.castId);
            const displayName = isEn ? cast.name : cast.koName;
            return (
              <button
                key={m.castId}
                type="button"
                onClick={() => openStory(m)}
                className="shrink-0 flex flex-col items-center gap-1.5 group cursor-pointer"
              >
                <div
                  className="relative p-[2.5px] rounded-full transition-transform group-hover:scale-105"
                  style={{
                    background: isViewed
                      ? 'var(--border-strong)'
                      : `linear-gradient(135deg, ${cast.accent}, #f6f4ef 85%)`,
                  }}
                >
                  <div className="p-[2px] rounded-full bg-[var(--bg-canvas)]">
                    <img
                      src={cast.image}
                      alt={`${displayName} Moments`}
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover object-top"
                    />
                  </div>
                  {!isViewed && (
                    <span
                      aria-label={t('읽지 않은 스토리', 'Unread Moment')}
                      className="absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 ring-2 ring-[var(--bg-canvas)]"
                    />
                  )}
                </div>
                <span className="text-[11.5px] font-semibold text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] whitespace-nowrap">
                  {displayName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Story Viewer Modal */}
      {activeMoment && activeCast && activeSlide && activeSlideMeta && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={t(`${activeCast.koName} Moments 뷰어`, `${activeCast.name} Moments viewer`)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveMoment(null);
          }}
        >
          <div className="relative w-full max-w-[420px] h-[82vh] max-h-[720px] rounded-[28px] overflow-hidden border border-white/15 bg-[#0c0b10] shadow-2xl flex flex-col justify-between">
            {/* Full-Bleed 35mm Slide */}
            <img
              src={activeSlide.image}
              alt={activeSlideMeta.caption}
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-transparent to-black/92" />

            {/* Top Segmented Progress + Author Header */}
            <div className="relative z-10 p-4 space-y-3">
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${activeMoment.slides.length}, 1fr)` }}>
                {activeMoment.slides.map((_, idx) => (
                  <div key={idx} className="h-1 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: idx <= slideIdx ? '100%' : '0%',
                        backgroundColor: activeCast.accent,
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img src={activeCast.image} alt={isEn ? activeCast.name : activeCast.koName} className="w-9 h-9 rounded-full object-cover object-top border border-white/25 shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[13.5px] font-bold">
                      <span className="truncate">{activeCast.name} · {activeCast.koName}</span>
                      <BadgeCheck className="w-3.5 h-3.5 shrink-0" style={{ color: activeCast.accent }} />
                    </div>
                    <div className="text-[11px] text-white/75 truncate">
                      {activeSlideMeta.location} · {activeSlideMeta.timeAgo}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t('스토리 닫기', 'Close Moment')}
                  onClick={() => setActiveMoment(null)}
                  className="w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Middle Prev/Next Tap Controls */}
            <div className="relative z-10 flex items-center justify-between px-3">
              <button
                type="button"
                aria-label={t('이전 사진', 'Previous photo')}
                disabled={slideIdx === 0}
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                className="w-9 h-9 rounded-full bg-black/45 text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label={t('다음 사진', 'Next photo')}
                disabled={slideIdx >= activeMoment.slides.length - 1}
                onClick={() => setSlideIdx((i) => Math.min(activeMoment.slides.length - 1, i + 1))}
                className="w-9 h-9 rounded-full bg-black/45 text-white disabled:opacity-25 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom Caption + Quick Reactions + Reply Composer (Direct to /talk/:id!) */}
            <div className="relative z-10 p-4 space-y-3 text-white">
              <p className="font-serif-kr text-[15px] leading-[1.65] text-[#f6f4ef]">
                {activeSlideMeta.caption}
              </p>

              <div className="flex items-center gap-2">
                {activeMoment.quickReactions.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() =>
                      sendReplyToChat(
                        activeCast.id,
                        t(`${emoji} 방금 올린 Moments 너무 좋아요!`, `${emoji} Loved the Moment you just shared!`)
                      )
                    }
                    className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-[18px] flex items-center justify-center transition-transform hover:scale-110 cursor-pointer"
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={500}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={t(
                    `${activeCast.koName}에게 바로 DM 답장 보내기...`,
                    `Send a quick DM reply to ${activeCast.name}...`
                  )}
                  className="flex-1 min-w-0 min-h-[42px] px-4 rounded-full bg-black/55 border border-white/25 text-[13px] text-white placeholder:text-white/55 focus:outline-none focus:border-[#e3b368]"
                />
                <button
                  type="submit"
                  aria-label={t('답장 보내기', 'Send reply')}
                  className="w-10 h-10 rounded-full bg-[#f5f2eb] text-[#0a0a0d] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
