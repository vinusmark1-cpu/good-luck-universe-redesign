import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowUp, ChevronDown, ChevronUp, MoreHorizontal, Sparkles, Trash2, User } from 'lucide-react';
import { toast } from 'sonner';
import { getBondStage, getCastById, STORIES } from '../data/universe';
import { useUniverseStore } from '../store/useUniverseStore';
import { VoiceWaveformPlayer } from '../components/media/VoiceWaveformPlayer';

export default function TalkRoomPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const cast = getCastById(id ?? 'seoha');
  const rawR = Number(searchParams.get('r') ?? 0);
  const roleIdx = Number.isFinite(rawR) && rawR >= 0 && rawR < cast.roles.length ? rawR : 0;
  const activeRole = cast.roles[roleIdx];
  const fromScene = searchParams.get('fromScene');

  const { threads, bonds, ensureThread, sendMessage, deleteThread } = useUniverseStore();
  const threadKey = `${cast.id}:${roleIdx}`;
  const messages = threads[threadKey] ?? [];

  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileBannerOpen, setMobileBannerOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const bondScore = bonds[cast.id] ?? 0;
  const bond = getBondStage(bondScore);

  useEffect(() => {
    ensureThread(cast.id, roleIdx);
    document.title = `${cast.koName} (${activeRole.label}) 대화방 | GOOD LUCK UNIVERSE`;
  }, [cast.id, cast.koName, roleIdx, activeRole.label, ensureThread]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, typing]);

  // If bridged from a story ending, show custom contextual prompts
  const matchedStory = STORIES.find((s) => s.id === cast.storyId);
  const matchedEnding = fromScene
    ? matchedStory?.endings.find((e) => e.key === fromScene)
    : undefined;
  const quickReplies = matchedEnding ? matchedEnding.bridgePrompts : activeRole.quickReplies;

  const handleSend = (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setInput('');
    setTyping(true);
    window.setTimeout(() => {
      const { leveledUp, newStage } = sendMessage(cast.id, roleIdx, clean);
      setTyping(false);
      if (leveledUp) {
        toast.success(`${cast.name} · 관계 단계 상승: ${newStage}`, {
          description: '나의 관계(/bonds)와 프로필에 반영되었습니다.',
        });
      }
    }, 360);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <div className="h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-6.5rem)] lg:max-w-[1140px] lg:mx-auto lg:rounded-[26px] lg:border lg:border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-hidden grid lg:grid-cols-12">
      {/* =================================================================
          LEFT 1/3 SPLIT PORTRAIT PANEL (Desktop)
          ================================================================= */}
      <aside className="hidden lg:flex lg:col-span-4 relative flex-col justify-between bg-[#0c0b10] border-r border-[var(--border-subtle)] overflow-hidden">
        <img
          src={cast.image}
          alt={`${cast.koName} 대화방 배경 포트레이트`}
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/30" />

        <div className="relative z-10 p-5 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white">
            <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]" /> LIVE · {cast.group}
          </span>
          <Link
            to={`/cast/${cast.id}`}
            className="px-3 py-1.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/15 text-[11.5px] text-white"
          >
            프로필 보기 →
          </Link>
        </div>

        <div className="relative z-10 p-5 space-y-4">
          <div>
            <div className="text-[11px] font-semibold tracking-[0.18em] uppercase" style={{ color: cast.accent }}>
              {cast.worldBrand}
            </div>
            <h1 className="text-[30px] font-extrabold text-[#f6f4ef] leading-tight">
              {cast.name} <span className="text-[16px] font-normal text-white/75">{cast.koName}</span>
            </h1>
          </div>

          {/* Live Bond Meter */}
          <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-white/12 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[12px] text-white">
              <span className="font-semibold" style={{ color: cast.accent }}>♥ {bond.label}</span>
              <span className="text-white/70 tabular-nums">{bondScore} / {bond.nextTarget}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${bond.progress}%`, backgroundColor: cast.accent }} />
            </div>
          </div>

          <VoiceWaveformPlayer
            castName={cast.koName}
            quote={cast.quote}
            accent={cast.accent}
            freqs={cast.voiceFreqs}
            label="5초 보이스 샘플"
            compact
          />
        </div>
      </aside>

      {/* =================================================================
          RIGHT 2/3 CHAT STREAM & COMPOSER
          ================================================================= */}
      <section className="lg:col-span-8 min-w-0 w-full max-w-full flex flex-col h-full min-h-0 overflow-x-hidden bg-[var(--bg-canvas)]/40 relative">
        {/* Sticky Chat Header */}
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/chat"
              aria-label="대화 목록으로 돌아가기"
              className="w-9 h-9 rounded-full hover:bg-[var(--bg-surface)] flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <img src={cast.image} alt={cast.koName} className="w-9 h-9 rounded-full object-cover object-top shrink-0" />
            <div className="min-w-0">
              <div className="text-[14.5px] font-bold truncate">
                {cast.koName} <span className="text-[12px] font-normal text-[var(--text-muted)]">({cast.name})</span>
              </div>
              <div className="text-[11.5px] text-[var(--text-muted)] truncate">
                <span style={{ color: cast.accent }}>{activeRole.label}</span> · {bond.label} · 무료 체험
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMobileBannerOpen((o) => !o)}
              aria-label="캐릭터 배너 접기/펼치기"
              className="lg:hidden w-9 h-9 rounded-full hover:bg-[var(--bg-surface)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              {mobileBannerOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              aria-label="대화 설정"
              className="w-9 h-9 rounded-full hover:bg-[var(--bg-surface)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Collapsible Cinematic Portrait Strip (Fixes benchmark hiding portrait on mobile!) */}
        {mobileBannerOpen && (
          <div className="lg:hidden relative h-24 shrink-0 overflow-hidden border-b border-[var(--border-subtle)] bg-[#0c0b10]">
            <img src={cast.heroImage ?? cast.image} alt={cast.koName} className="w-full h-full object-cover object-[70%_25%] opacity-70" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent flex items-center justify-between px-4">
              <div className="text-white">
                <div className="text-[10.5px] font-semibold tracking-[0.14em]" style={{ color: cast.accent }}>{cast.group} · ♥ {bond.label}</div>
                <div className="text-[13px] font-serif-kr mt-0.5 text-white/90 line-clamp-1">{cast.quote}</div>
              </div>
              <Link to={`/cast/${cast.id}`} className="shrink-0 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] text-white">
                프로필
              </Link>
            </div>
          </div>
        )}

        {/* Settings Popover */}
        {settingsOpen && (
          <div className="absolute top-14 right-4 z-30 w-64 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl p-3 space-y-2 text-[13px]">
            <div className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)] uppercase">관계 모드 전환</div>
            <div className="grid grid-cols-2 gap-1.5">
              {cast.roles.map((r, idx) => (
                <button
                  key={r.label}
                  type="button"
                  onClick={() => {
                    setSearchParams({ r: String(idx) }, { replace: true });
                    setSettingsOpen(false);
                  }}
                  className={`px-2.5 py-1.5 rounded-xl text-[12px] font-medium border cursor-pointer ${
                    idx === roleIdx
                      ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] border-transparent'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="h-px bg-[var(--border-subtle)] my-1" />
            <Link
              to={`/cast/${cast.id}`}
              className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-surface)]"
            >
              <User className="w-4 h-4" /> 캐릭터 프로필 보기
            </Link>
            <button
              type="button"
              onClick={() => {
                deleteThread(threadKey);
                setSettingsOpen(false);
                toast(`${cast.koName} 대화를 초기화했습니다.`);
                navigate('/chat');
              }}
              className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-red-400 hover:bg-red-500/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> 이 대화 삭제하기
            </button>
          </div>
        )}

        {/* Message Stream */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-3.5">
          <div className="text-center text-[11.5px] text-[var(--text-muted)] py-1">
            선택과 키워드에 맞춘 롤플레이 답장이 도착해요. 모든 기록은 이 브라우저에만 저장됩니다.
          </div>

          {messages.map((m) => {
            if (m.role === 'scene-bridge') {
              return (
                <div key={m.id} className="flex items-center gap-3 py-2">
                  <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold border"
                    style={{ borderColor: `${cast.accent}55`, color: cast.accent, backgroundColor: `${cast.accent}18` }}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> 스토리 이어하기 · {m.text}
                  </span>
                  <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                </div>
              );
            }

            if (m.role === 'user') {
              return (
                <div key={m.id} className="flex justify-end items-end gap-2">
                  <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">{m.time}</span>
                  <div className="max-w-[78%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-[var(--cta-bg)] text-[var(--cta-text)] text-[14px] leading-[1.6] font-medium">
                    {m.text}
                  </div>
                </div>
              );
            }

            return (
              <div key={m.id} className="flex justify-start items-end gap-2.5">
                <img src={cast.image} alt={cast.koName} className="w-8 h-8 rounded-full object-cover object-top shrink-0" />
                <div className="max-w-[78%] px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[14px] leading-[1.65]">
                  {m.text}
                </div>
                <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums">{m.time}</span>
              </div>
            );
          })}

          {typing && (
            <div className="flex items-center gap-2.5">
              <img src={cast.image} alt={cast.koName} className="w-8 h-8 rounded-full object-cover object-top shrink-0" />
              <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[13px] text-[var(--text-muted)]">
                {cast.koName}가 답장을 적고 있어요…
              </div>
            </div>
          )}
        </div>

        {/* Quick-Reply Suggestion Chips (With soft right-edge fade mask!) */}
        <div className="px-4 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 shrink-0">
          <div className="flex gap-2 overflow-x-auto no-scrollbar chip-fade-mask pr-6">
            {quickReplies.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="shrink-0 px-3.5 py-1.5 rounded-full text-[12.5px] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Rounded Composer */}
        <form onSubmit={onSubmit} className="p-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-2.5 shrink-0">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`${cast.koName}에게 메시지 보내기...`}
            className="flex-1 min-w-0 min-h-[44px] px-4 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--world-destiny)]"
          />
          <button
            type="submit"
            aria-label="메시지 전송"
            disabled={!input.trim() || typing}
            className="w-11 h-11 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        </form>
      </section>
    </div>
  );
}
