import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Sparkles, X } from 'lucide-react';
import { CASTS, getBondStage, getCastById } from '../../data/universe';
import { useUniverseStore } from '../../store/useUniverseStore';
import { useSoundCue } from '../../hooks/useSoundCue';
import { TiltCard } from '../media/TiltCard';

export function PhotoCollectedModal() {
  const { pendingRewardCastId, dismissRewardModal, bonds, reducedMotion } = useUniverseStore();
  const playCue = useSoundCue();

  useEffect(() => {
    if (!pendingRewardCastId) return;
    playCue('reward');
    if (!reducedMotion) {
      confetti({
        particleCount: 55,
        spread: 68,
        origin: { y: 0.55 },
        colors: ['#e3b368', '#e9a1ba', '#d8b58d', '#f6f4ef'],
      });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissRewardModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pendingRewardCastId, reducedMotion, dismissRewardModal, playCue]);

  if (!pendingRewardCastId) return null;

  const cast = getCastById(pendingRewardCastId);
  const bond = getBondStage(bonds[cast.id] ?? 1);
  const neighbors = CASTS.filter((c) => c.id !== cast.id).slice(0, 2);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/78 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="스페셜 포토카드 획득"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismissRewardModal();
      }}
    >
      <div className="relative w-full max-w-[440px] rounded-[28px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-6 md:p-7 text-center space-y-6 shadow-2xl">
        <button
          type="button"
          aria-label="보상 모달 닫기"
          onClick={dismissRewardModal}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* BloomingTalk-style 3 Fanned Photocard Showcase */}
        <div className="relative h-[220px] flex items-center justify-center pt-3">
          <div className="w-[110px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 opacity-60 -rotate-12 -mr-8 shadow-lg">
            <img src={neighbors[0].image} alt="" className="w-full h-full object-cover object-top" />
          </div>
          <TiltCard
            spotColor={`${cast.accent}55`}
            className="relative z-10 w-[144px] aspect-[3/4] rounded-2xl overflow-hidden border-2 shadow-2xl"
            style={{ borderColor: cast.accent }}
          >
            <img src={cast.image} alt={`${cast.koName} 스페셜 포토카드`} className="w-full h-full object-cover object-top" />
            <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/90 to-transparent text-left">
              <div className="text-[9.5px] tracking-[0.16em] uppercase font-bold" style={{ color: cast.accent }}>
                SPECIAL EDITION
              </div>
              <div className="text-[13px] font-extrabold text-white">{cast.name}</div>
            </div>
          </TiltCard>
          <div className="w-[110px] aspect-[3/4] rounded-2xl overflow-hidden border border-white/15 opacity-60 rotate-12 -ml-8 shadow-lg">
            <img src={neighbors[1].image} alt="" className="w-full h-full object-cover object-top" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-bold" style={{ backgroundColor: `${cast.accent}22`, color: cast.accent }}>
            <Sparkles className="w-3.5 h-3.5" /> Photo Collected
          </div>
          <h2 className="text-[22px] font-extrabold">스페셜 3D 포토카드를 획득했어요!</h2>
          <p className="text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
            <strong>{cast.koName}</strong>와의 관계가 <strong>‘{bond.label}’</strong> 단계에 도달해 한정판 35mm 포토카드가 앨범에 추가되었습니다.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <Link
            to="/contents/photocard-best-10"
            onClick={dismissRewardModal}
            className="shimmer-btn btn-ivory w-full min-h-[46px] rounded-full text-[14px] font-semibold inline-flex items-center justify-center"
          >
            3D 포토카드 앨범 열기 →
          </Link>
          <button
            type="button"
            onClick={dismissRewardModal}
            className="text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text-primary)] py-1.5 cursor-pointer"
          >
            계속 대화하기
          </button>
        </div>
      </div>
    </div>
  );
}
