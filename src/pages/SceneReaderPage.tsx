import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, MessageCircle, RotateCcw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { getCastById, STORIES, StoryEnding } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';

export default function SceneReaderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const story = STORIES.find((s) => s.id === id) ?? STORIES[0];
  const cast = getCastById(story.castId);

  const { unlockEnding, injectSceneBridge } = useUniverseStore();
  const [stepIdx, setStepIdx] = useState(0);
  const [ending, setEnding] = useState<StoryEnding | null>(null);

  useEffect(() => {
    setStepIdx(0);
    setEnding(null);
    document.title = `${story.title} | GOOD LUCK UNIVERSE`;
  }, [story]);

  const currentStep = story.steps[stepIdx];

  const handleChoice = (choice: { label: string; endingKey?: string }) => {
    if (choice.endingKey) {
      const found = story.endings.find((e) => e.key === choice.endingKey) ?? story.endings[0];
      setEnding(found);
      unlockEnding(story.id, found.key);
      toast.success(`결말 해금: ${found.title}`, {
        description: '이제 채팅방에서 이 장면의 여운을 이어갈 수 있어요.',
      });
    } else if (stepIdx + 1 < story.steps.length) {
      setStepIdx((i) => i + 1);
    }
  };

  const handleContinueInChat = () => {
    if (!ending) return;
    injectSceneBridge(cast.id, 0, ending);
    navigate(`/talk/${cast.id}?r=0&fromScene=${ending.key}`);
  };

  return (
    <div className="max-w-[760px] mx-auto space-y-6">
      <div className="surface-card rounded-[28px] overflow-hidden shadow-2xl">
        {/* Widescreen Header Art with Floating Controls */}
        <div className="relative aspect-[16/9] bg-[#0c0b10] overflow-hidden">
          <img src={story.image} alt={story.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111116] via-black/35 to-black/35" />

          <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
            <Link
              to="/stories"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[12.5px] text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> 스토리
            </Link>
            <span className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[12px] text-white/90">
              {story.location} · {story.time}
            </span>
          </div>

          <div className="absolute bottom-4 left-6 right-6">
            <div className="text-[11px] font-semibold tracking-[0.16em] uppercase" style={{ color: cast.accent }}>
              {story.roleTag}
            </div>
            <h1 className="mt-1 text-[24px] md:text-[30px] font-extrabold text-[#f6f4ef]">{story.title}</h1>
          </div>
        </div>

        {/* 3-Segment Progress Bar */}
        <div className="px-6 pt-5">
          <div className="grid grid-cols-3 gap-2" aria-label="스토리 진행 단계">
            {story.steps.map((_, idx) => {
              const filled = ending !== null || idx <= stepIdx;
              return (
                <div key={idx} className="h-1.5 rounded-full bg-[var(--bg-surface)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: filled ? '100%' : '0%', backgroundColor: cast.accent }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Body: Active Step OR Ending Screen */}
        <div className="p-6 md:p-8 space-y-6">
          {!ending ? (
            <>
              <p className="font-serif-kr text-[16px] leading-[1.85] text-[var(--text-secondary)]">
                {currentStep.narration}
              </p>

              {/* Character Dialogue Bubble */}
              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <img src={cast.image} alt={cast.koName} className="w-11 h-11 rounded-full object-cover object-top shrink-0" />
                <div className="space-y-1">
                  <div className="text-[12px] font-bold" style={{ color: cast.accent }}>{cast.koName} ({cast.name})</div>
                  <p className="text-[15px] leading-[1.7] text-[var(--text-primary)]">{currentStep.dialogue}</p>
                </div>
              </div>

              {/* Choices */}
              <div className="space-y-2.5 pt-2">
                {currentStep.choices.map((ch) => (
                  <button
                    key={ch.label}
                    type="button"
                    onClick={() => handleChoice(ch)}
                    className="w-full text-left px-5 py-4 rounded-2xl bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] flex items-center justify-between gap-3 transition-all cursor-pointer group"
                  >
                    <span className="text-[14.5px] font-medium text-[var(--text-primary)]">{ch.label}</span>
                    <ChevronRight className="w-4 h-4 text-[var(--text-muted)] group-hover:translate-x-1 transition-transform shrink-0" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-6 text-center py-3">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-bold" style={{ backgroundColor: `${cast.accent}22`, color: cast.accent }}>
                <Sparkles className="w-3.5 h-3.5" /> ENDING UNLOCKED
              </div>
              <div className="space-y-2">
                <h2 className="font-serif-kr text-[26px] md:text-[30px] font-bold">{ending.title}</h2>
                <p className="text-[14.5px] text-[var(--text-secondary)] max-w-[480px] mx-auto leading-[1.7]">
                  {ending.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleContinueInChat}
                  className="shimmer-btn btn-ivory min-h-[48px] px-6 rounded-full text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>이 여운 그대로 {cast.koName}와 대화 이어하기 →</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStepIdx(0);
                    setEnding(null);
                  }}
                  className="btn-ghost min-h-[48px] px-5 rounded-full text-[14px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> 다른 결말 보기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
