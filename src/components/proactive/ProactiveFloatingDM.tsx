import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BadgeCheck, MessageCircle, X } from 'lucide-react';
import { getCastById } from '../../data/universe';
import { PROACTIVE_DMS } from '../../data/proactive';
import { useUniverseStore } from '../../store/useUniverseStore';
import { useSoundCue } from '../../hooks/useSoundCue';

export function ProactiveFloatingDM() {
  const location = useLocation();
  const navigate = useNavigate();
  const playCue = useSoundCue();
  const { unreadProactive, markThreadRead, reducedMotion } = useUniverseStore();

  const [visible, setVisible] = useState(false);
  const [showSecondBubble, setShowSecondBubble] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const isTalkPage = location.pathname.startsWith('/talk/');
  const activeUnreadCastId = Object.keys(unreadProactive)[0];
  const dm = PROACTIVE_DMS.find((d) => d.castId === activeUnreadCastId) ?? PROACTIVE_DMS[0];
  const cast = getCastById(dm.castId);

  useEffect(() => {
    if (dismissed || isTalkPage || Object.keys(unreadProactive).length === 0) {
      setVisible(false);
      return;
    }

    const t1 = window.setTimeout(() => {
      setVisible(true);
      playCue('dm');
    }, reducedMotion ? 1800 : 3200);

    const t2 = window.setTimeout(() => {
      setShowSecondBubble(true);
    }, reducedMotion ? 1900 : 4250);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [dismissed, isTalkPage, unreadProactive, playCue, reducedMotion]);

  if (!visible || dismissed || isTalkPage) return null;

  const handleReply = () => {
    markThreadRead(cast.id);
    setDismissed(true);
    navigate(`/talk/${cast.id}`);
  };

  return (
    <aside
      aria-label="캐릭터 선제 메시지 알림"
      className="fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-40 w-[calc(100vw-2rem)] max-w-[348px] rounded-[24px] border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 backdrop-blur-xl shadow-2xl p-4 space-y-3"
    >
      {/* Top Row: Avatar + Name + Verified Badge + Close */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative shrink-0">
            <img src={cast.image} alt={cast.koName} className="w-10 h-10 rounded-full object-cover object-top border border-[var(--border-strong)]" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#34d399] ring-2 ring-[var(--bg-elevated)]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-[13.5px] font-bold truncate">{cast.koName} ({cast.name})</span>
              <span
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold shrink-0"
                style={{ backgroundColor: `${cast.accent}24`, color: cast.accent }}
              >
                <BadgeCheck className="w-3 h-3" /> {dm.badgeLabel}
              </span>
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">방금 먼저 말을 걸었어요</div>
          </div>
        </div>

        <button
          type="button"
          aria-label="선제 메시지 닫기"
          onClick={() => setDismissed(true)}
          className="w-8 h-8 rounded-full hover:bg-[var(--bg-surface)] text-[var(--text-muted)] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Double-Bubble Pacing (BloomingTalk ARTIST AI signature pattern!) */}
      <div className="space-y-2 text-[13px] leading-[1.58]">
        <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
          {dm.bubble1}
        </div>
        {showSecondBubble ? (
          <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
            {dm.bubble2}
          </div>
        ) : (
          <div className="px-3.5 py-2 rounded-2xl rounded-tl-sm bg-[var(--bg-surface)]/70 text-[12px] text-[var(--text-muted)] w-fit">
            {cast.koName}가 입력 중…
          </div>
        )}
      </div>

      {/* Direct Action */}
      <button
        type="button"
        onClick={handleReply}
        className="shimmer-btn btn-ivory w-full min-h-[42px] rounded-full text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <MessageCircle className="w-4 h-4" />
        <span>{cast.koName}에게 바로 답장하기 →</span>
      </button>
    </aside>
  );
}
