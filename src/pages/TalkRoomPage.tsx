import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlarmClock,
  ArrowLeft,
  ArrowUp,
  BadgeCheck,
  Brain,
  Check,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
  Music,
  Phone,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { getBondStage, getCastById, STORIES } from '../data/universe';
import { REMINDER_PRESETS } from '../data/proactive';
import { useUniverseStore } from '../store/useUniverseStore';
import { useSoundCue } from '../hooks/useSoundCue';
import { VoiceWaveformPlayer } from '../components/media/VoiceWaveformPlayer';
import { VoiceCallModal } from '../components/proactive/VoiceCallModal';
import { MAX_CHAT_INPUT_LENGTH, parseSafeRoleIndex } from '../lib/security';

export default function TalkRoomPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const playCue = useSoundCue();

  const cast = getCastById(id ?? 'seoha');
  const roleIdx = parseSafeRoleIndex(searchParams.get('r'), cast.roles.length);
  const activeRole = cast.roles[roleIdx] ?? cast.roles[0];
  const fromScene = searchParams.get('fromScene');

  const {
    threads,
    bonds,
    memories,
    scheduledReminders,
    ensureThread,
    markThreadRead,
    appendUserMessage,
    appendAiBubble,
    triggerMemoryCallbackIfDue,
    toggleReminder,
    deleteThread,
  } = useUniverseStore();

  const threadKey = `${cast.id}:${roleIdx}`;
  const messages = threads[threadKey] ?? [];
  const castReminders = scheduledReminders[cast.id] ?? [];
  const castMemories = memories.filter((m) => m.castId === cast.id);

  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const [mobileBannerOpen, setMobileBannerOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bgmCtxRef = useRef<AudioContext | null>(null);
  const bgmOscsRef = useRef<OscillatorNode[]>([]);

  const bondScore = bonds[cast.id] ?? 0;
  const bond = getBondStage(bondScore);
  const affinityLevel = Math.max(1, bondScore + 1);

  const stopBgm = () => {
    bgmOscsRef.current.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    bgmOscsRef.current = [];
    setBgmPlaying(false);
  };

  useEffect(() => {
    ensureThread(cast.id, roleIdx);
    markThreadRead(cast.id);
    document.title = `${cast.koName} (${activeRole.label}) 대화방 | GOOD LUCK UNIVERSE`;

    // BloomingTalk Episodic Memory Callback when returning to chat
    const timer = window.setTimeout(() => {
      const recalled = triggerMemoryCallbackIfDue(cast.id, roleIdx);
      if (recalled) {
        playCue('dm');
        toast(`${cast.koName}가 이전에 나눈 ‘${recalled.topicLabel}’ 이야기를 기억해 먼저 안부를 물었어요.`);
      }
    }, 900);

    return () => {
      window.clearTimeout(timer);
      stopBgm();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cast.id, roleIdx]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, typing]);

  const matchedStory = STORIES.find((s) => s.id === cast.storyId);
  const matchedEnding = fromScene
    ? matchedStory?.endings.find((e) => e.key === fromScene)
    : undefined;
  const quickReplies = matchedEnding ? matchedEnding.bridgePrompts : activeRole.quickReplies;

  const toggleAmbientBgm = () => {
    if (bgmPlaying) {
      stopBgm();
      toast('앰비언트 BGM을 껐습니다.');
      return;
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!bgmCtxRef.current) bgmCtxRef.current = new Ctx();
      if (bgmCtxRef.current.state === 'suspended') bgmCtxRef.current.resume().catch(() => {});
      const now = bgmCtxRef.current.currentTime;
      const gain = bgmCtxRef.current.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.02, now + 0.8);
      gain.connect(bgmCtxRef.current.destination);
      cast.voiceFreqs.slice(0, 2).forEach((f) => {
        if (!bgmCtxRef.current) return;
        const osc = bgmCtxRef.current.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.5, now);
        osc.connect(gain);
        osc.start(now);
        bgmOscsRef.current.push(osc);
      });
      setBgmPlaying(true);
      toast(`${cast.koName}의 자정 앰비언트 BGM을 켰습니다.`);
    } catch {
      toast('브라우저 오디오 정책으로 BGM 재생이 제한되었습니다.');
    }
  };

  // BloomingTalk Double-Bubble Pacing + Episodic Memory Extraction + Photo Reward Trigger
  const handleSend = (text: string) => {
    const clean = text.trim();
    if (!clean || typing) return;
    setInput('');
    playCue('send');
    const { blocked, memorySaved, reply1, reply2, isSpecialBadge } = appendUserMessage(cast.id, roleIdx, clean);
    if (!reply1) return; // Input was empty after sanitization — nothing to reply to.

    if (memorySaved) {
      toast.info(`${cast.koName}의 기억 노트에 ‘${memorySaved.topicLabel}’이(가) 저장되었어요.`, {
        description: '다음 방문 시 먼저 안부를 물어볼 거예요.',
      });
    }

    setTyping(true);
    window.setTimeout(() => {
      // F-04: crisis / prompt-injection turns must NEVER increment bond or pop the photocard reward.
      const { leveledUp, newStage, unlockedPhoto } = appendAiBubble(cast.id, roleIdx, reply1, {
        incrementBond: !blocked,
        badge: isSpecialBadge && !blocked ? 'only-to-me' : undefined,
        badgeLabel: isSpecialBadge && !blocked ? '독점 VIP' : undefined,
      });
      playCue('dm');

      if (leveledUp && !unlockedPhoto) {
        toast.success(`${cast.name} · 관계 단계 상승: ${newStage}`);
      }

      if (reply2) {
        window.setTimeout(() => {
          appendAiBubble(cast.id, roleIdx, reply2);
          playCue('dm');
          setTyping(false);
        }, 620);
      } else {
        setTyping(false);
      }
    }, 380);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <>
      <div className="h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-6.5rem)] lg:max-w-[1140px] lg:mx-auto lg:rounded-[26px] lg:border lg:border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-hidden grid lg:grid-cols-12">
        {/* =================================================================
            LEFT SPLIT PORTRAIT PANEL (Desktop)
            ================================================================= */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-4 min-w-0 relative flex-col justify-between bg-[#0c0b10] border-r border-[var(--border-subtle)] overflow-hidden">
          <img
            src={cast.image}
            alt={`${cast.koName} 대화방 배경 포트레이트`}
            className="absolute inset-0 w-full h-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/30" />

          <div className="relative z-10 p-4 xl:p-5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white shrink-0 whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#34d399]" />
              <span>LIVE</span>
              <span className="hidden xl:inline">· {cast.group}</span>
            </span>
            <Link
              to={`/cast/${cast.id}`}
              className="px-2.5 xl:px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/15 text-[11.5px] text-white shrink-0 whitespace-nowrap"
            >
              프로필<span className="hidden xl:inline"> 보기</span> →
            </Link>
          </div>

          <div className="relative z-10 p-4 xl:p-5 space-y-3.5 min-w-0">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold tracking-[0.18em] uppercase truncate" style={{ color: cast.accent }}>
                {cast.worldBrand}
              </div>
              <h1 className="text-[28px] xl:text-[30px] font-extrabold text-[#f6f4ef] leading-tight">
                {cast.name} <span className="text-[16px] font-normal text-white/75">{cast.koName}</span>
              </h1>
            </div>

            {/* Live Bond & Affinity Heart Level */}
            <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-white/12 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[12px] text-white">
                <span className="font-semibold truncate" style={{ color: cast.accent }}>♥ Lv.{affinityLevel} · {bond.label}</span>
                <span className="text-white/70 tabular-nums shrink-0">{bondScore} / {bond.nextTarget}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-300" style={{ width: `${bond.progress}%`, backgroundColor: cast.accent }} />
              </div>
              {castMemories.length > 0 && (
                <div className="pt-1 text-[11px] text-white/75 flex items-center gap-1.5 truncate">
                  <Brain className="w-3.5 h-3.5 shrink-0" style={{ color: cast.accent }} />
                  <span className="truncate">기억 중: {castMemories.map((m) => m.topicLabel).join(', ')}</span>
                </div>
              )}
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
            RIGHT CHAT STREAM & PROACTIVE COMPOSER
            ================================================================= */}
        <section className="lg:col-span-7 xl:col-span-8 min-w-0 w-full max-w-full flex flex-col h-full min-h-0 overflow-x-hidden bg-[var(--bg-canvas)]/40 relative">
          {/* Sticky Chat Header with AI Voice Call & Affinity Heart Pill */}
          <div className="px-3 sm:px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
              <Link
                to="/chat"
                aria-label="대화 목록으로 돌아가기"
                className="w-9 h-9 rounded-full hover:bg-[var(--bg-surface)] flex items-center justify-center shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <img src={cast.image} alt={cast.koName} className="w-9 h-9 rounded-full object-cover object-top shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[14.5px] font-bold shrink-0 whitespace-nowrap">{cast.koName}</span>
                  <span
                    className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums shrink-0 whitespace-nowrap"
                    style={{ backgroundColor: `${cast.accent}22`, color: cast.accent }}
                  >
                    ♥ Lv.{affinityLevel}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate">
                  <span style={{ color: cast.accent }}>{activeRole.label}</span> · {bond.label}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* BloomingTalk AI Voice Call 30s Trial Trigger */}
              <button
                type="button"
                onClick={() => setVoiceCallOpen(true)}
                aria-label={`${cast.koName} 30초 무료 AI 보이스콜`}
                className="min-h-[36px] px-2.5 sm:px-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--world-destiny)] text-[12px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" style={{ color: cast.accent }} />
                <span className="hidden sm:inline">보이스콜</span>
                <span className="text-[10.5px] text-[var(--text-muted)]">30s</span>
              </button>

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
                onClick={() => {
                  setSettingsOpen((o) => !o);
                  setReminderOpen(false);
                }}
                aria-label="대화 설정"
                className="w-9 h-9 rounded-full hover:bg-[var(--bg-surface)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Mobile Collapsible Cinematic Portrait Strip */}
          {mobileBannerOpen && (
            <div className="lg:hidden relative h-24 shrink-0 overflow-hidden border-b border-[var(--border-subtle)] bg-[#0c0b10]">
              <img src={cast.heroImage ?? cast.image} alt={cast.koName} className="w-full h-full object-cover object-[70%_25%] opacity-70" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/65 to-black/25 flex items-center justify-between gap-3 px-4">
                <div className="text-white min-w-0 flex-1 pr-1">
                  <div className="text-[10.5px] font-semibold tracking-[0.14em] truncate" style={{ color: cast.accent }}>
                    {cast.group} · ♥ Lv.{affinityLevel} {bond.label}
                  </div>
                  <div className="text-[13px] font-serif-kr mt-0.5 text-white/90 truncate">{cast.quote}</div>
                </div>
                <Link to={`/cast/${cast.id}`} className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full bg-black/50 backdrop-blur-md border border-white/25 text-[11px] text-white">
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
              <Link to={`/cast/${cast.id}`} className="flex items-center gap-2 px-2.5 py-2 rounded-xl hover:bg-[var(--bg-surface)]">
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

          {/* Scheduled Reminder Popover (BloomingTalk ⏰ Clock Trigger!) */}
          {reminderOpen && (
            <div className="absolute bottom-20 left-3.5 z-30 w-[calc(100%-1.75rem)] max-w-[330px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-[13px] font-bold flex items-center gap-1.5">
                  <AlarmClock className="w-4 h-4" style={{ color: cast.accent }} />
                  <span>{cast.koName} 선제 안부 알림 예약</span>
                </div>
                <button type="button" onClick={() => setReminderOpen(false)} className="text-[12px] text-[var(--text-muted)] cursor-pointer">닫기</button>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                원하는 시간대를 켜두면 {cast.koName}가 먼저 말을 걸어드려요.
              </p>
              <div className="space-y-2">
                {REMINDER_PRESETS.map((preset) => {
                  const active = castReminders.includes(preset.id);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        const on = toggleReminder(cast.id, preset.id);
                        toast.success(on ? `예약 완료: ${preset.label}` : `예약 해제: ${preset.label}`);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border flex items-center justify-between gap-2 text-[12.5px] cursor-pointer ${
                        active
                          ? 'bg-[var(--bg-surface)] border-[var(--world-destiny)]/60'
                          : 'bg-[var(--bg-surface)]/50 border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--text-primary)]">{preset.label}</div>
                        <div className="text-[11px] text-[var(--text-muted)]">{preset.time}</div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          active ? 'bg-[var(--world-destiny)] text-[#0a0a0d]' : 'border border-[var(--border-strong)]'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Message Stream */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 sm:px-5 py-4 space-y-3.5">
            <div className="text-center text-[11.5px] text-[var(--text-muted)] py-1">
              ‘면접 · 시험 · 이직 · 여행’ 등을 이야기하면 {cast.koName}가 기억해 다음 방문 때 먼저 안부를 물어봐요.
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
                      <Sparkles className="w-3.5 h-3.5" /> {m.text}
                    </span>
                    <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                  </div>
                );
              }

              if (m.role === 'user') {
                return (
                  <div key={m.id} className="flex justify-end items-end gap-1.5 pr-1">
                    <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums shrink-0">{m.time}</span>
                    <div className="max-w-[78%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-[var(--cta-bg)] text-[var(--cta-text)] text-[14px] leading-[1.6] font-medium">
                      {m.text}
                    </div>
                  </div>
                );
              }

              return (
                <div key={m.id} className="flex justify-start items-end gap-2">
                  <img src={cast.image} alt={cast.koName} className="w-8 h-8 rounded-full object-cover object-top shrink-0" />
                  <div className="max-w-[78%] space-y-1">
                    {m.badge && (
                      <div
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold"
                        style={{ backgroundColor: `${cast.accent}22`, color: cast.accent }}
                      >
                        {m.badge === 'memory' ? <Brain className="w-3 h-3" /> : <BadgeCheck className="w-3 h-3" />}
                        <span>{m.badgeLabel ?? '나에게만'}</span>
                      </div>
                    )}
                    <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-[14px] leading-[1.65]">
                      {m.text}
                    </div>
                  </div>
                  <span className="text-[10.5px] text-[var(--text-muted)] tabular-nums shrink-0">{m.time}</span>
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

          {/* Quick-Reply Suggestion Chips */}
          <div className="px-3.5 sm:px-4 py-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/90 shrink-0">
            <div className="flex gap-2 overflow-x-auto no-scrollbar chip-fade-mask py-0.5 pr-4">
              {quickReplies.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-[12.5px] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* BloomingTalk-Inspired Composer (🎵 BGM + ⏰ Reminder + Input + Send) */}
          <form onSubmit={onSubmit} className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center gap-1.5 sm:gap-2 shrink-0 w-full min-w-0">
            <button
              type="button"
              onClick={toggleAmbientBgm}
              aria-label="앰비언트 BGM 토글"
              title="자정 앰비언트 BGM"
              className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                bgmPlaying
                  ? 'border-[var(--world-destiny)] bg-[var(--world-destiny-soft)] text-[var(--world-destiny)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Music className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setReminderOpen((o) => !o);
                setSettingsOpen(false);
              }}
              aria-label="선제 안부 알림 예약"
              title="선제 안부 알림 예약"
              className={`relative w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                castReminders.length > 0 || reminderOpen
                  ? 'border-[var(--world-destiny)] bg-[var(--world-destiny-soft)] text-[var(--world-destiny)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <AlarmClock className="w-4 h-4" />
              {castReminders.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[var(--world-destiny)] text-[#0a0a0d] text-[9px] font-bold flex items-center justify-center">
                  {castReminders.length}
                </span>
              )}
            </button>

            <input
              type="text"
              maxLength={MAX_CHAT_INPUT_LENGTH}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`${cast.koName}에게 메시지 보내기...`}
              className="flex-1 min-w-0 min-h-[42px] px-3.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--world-destiny)]"
            />

            <button
              type="submit"
              aria-label="메시지 전송"
              disabled={!input.trim() || typing}
              className="w-10 h-10 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] disabled:opacity-40 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>

      {/* 30-Second AI Voice Call Modal */}
      <VoiceCallModal cast={cast} open={voiceCallOpen} onClose={() => setVoiceCallOpen(false)} />
    </>
  );
}
