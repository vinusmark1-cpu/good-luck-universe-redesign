import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Mic, MicOff, PhoneOff, Volume2, VolumeX } from 'lucide-react';
import { CastMember } from '../../data/universe';
import { VOICE_CALL_SCRIPTS } from '../../data/proactive';
import { useSoundCue } from '../../hooks/useSoundCue';

interface VoiceCallModalProps {
  cast: CastMember;
  open: boolean;
  onClose: () => void;
}

const FREE_TRIAL_SEC = 30;

export function VoiceCallModal({ cast, open, onClose }: VoiceCallModalProps) {
  const playCue = useSoundCue();
  const [elapsed, setElapsed] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOff, setSpeakerOff] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);

  const stopAmbient = () => {
    oscsRef.current.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    oscsRef.current = [];
  };

  useEffect(() => {
    if (!open) {
      stopAmbient();
      setElapsed(0);
      return;
    }

    playCue('call');

    const interval = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev >= FREE_TRIAL_SEC) {
          stopAmbient();
          return FREE_TRIAL_SEC;
        }
        return prev + 1;
      });
    }, 1000);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('keydown', onKey);
      stopAmbient();
    };
  }, [open, onClose, playCue]);

  // Subtle ambient warm voice pad while connected and speaker is on
  useEffect(() => {
    if (!open || speakerOff || elapsed >= FREE_TRIAL_SEC) {
      stopAmbient();
      return;
    }
    if (elapsed === 1) {
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        if (!audioRef.current) audioRef.current = new Ctx();
        if (audioRef.current.state === 'suspended') audioRef.current.resume().catch(() => {});
        const now = audioRef.current.currentTime;
        const master = audioRef.current.createGain();
        master.gain.setValueAtTime(0.001, now);
        master.gain.exponentialRampToValueAtTime(0.025, now + 1.0);
        master.connect(audioRef.current.destination);
        cast.voiceFreqs.slice(0, 2).forEach((f) => {
          if (!audioRef.current) return;
          const osc = audioRef.current.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f * 0.5, now);
          osc.connect(master);
          osc.start(now);
          oscsRef.current.push(osc);
        });
      } catch {
        // ignore audio errors
      }
    }
  }, [open, speakerOff, elapsed, cast.voiceFreqs]);

  if (!open) return null;

  const remaining = Math.max(0, FREE_TRIAL_SEC - elapsed);
  const ended = remaining === 0;
  const scripts = VOICE_CALL_SCRIPTS[cast.id] ?? VOICE_CALL_SCRIPTS.seoha;
  const lineIdx = Math.min(scripts.length - 1, Math.floor(elapsed / 6));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/88 backdrop-blur-lg flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${cast.koName} AI 보이스콜`}
    >
      <div className="relative w-full max-w-[400px] h-[84vh] max-h-[720px] rounded-[32px] overflow-hidden border border-white/15 bg-[#0c0b10] shadow-2xl flex flex-col justify-between text-white">
        {/* Fullscreen 35mm Cinematic Portrait */}
        <img
          src={cast.image}
          alt={`${cast.koName} AI 보이스콜`}
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/25 to-black/95" />

        {/* Top Dual Translucent HUD Cards (BloomingTalk AI VOICE CALL signature!) */}
        <div className="relative z-10 p-4 space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-black/50 backdrop-blur-md border border-white/15 p-3">
              <div className="text-[10.5px] text-white/70">통화 시간</div>
              <div className="mt-0.5 text-[20px] font-extrabold tabular-nums">
                {elapsed}<span className="text-[12px] font-normal ml-0.5">초</span>
              </div>
              <div className="text-[10.5px] text-white/60 mt-0.5">
                {ended ? '무료 체험 종료' : '실시간 AI 음성 연결'}
              </div>
            </div>

            <div className="rounded-2xl bg-black/50 backdrop-blur-md border border-white/15 p-3 flex flex-col justify-between">
              <div>
                <div className="text-[10.5px] text-white/70">남은 무료 시간</div>
                <div className="mt-0.5 text-[20px] font-extrabold tabular-nums" style={{ color: remaining <= 10 ? '#f87171' : cast.accent }}>
                  {remaining}<span className="text-[12px] font-normal ml-0.5">초</span>
                </div>
              </div>
              <Link
                to="/membership"
                onClick={onClose}
                className="mt-1 inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#f5f2eb] text-[#0a0a0d] w-fit"
              >
                구독하기 ›
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Spoken Subtitle, Live Equalizer & Call Controls */}
        <div className="relative z-10 p-6 space-y-5 text-center">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold tracking-[0.2em] uppercase" style={{ color: cast.accent }}>
              {cast.group} · AI VOICE CALL
            </div>
            <h2 className="text-[28px] font-extrabold tracking-[-0.02em]">
              {cast.name} <span className="text-[16px] font-normal text-white/75">{cast.koName}</span>
            </h2>
          </div>

          {!ended ? (
            <>
              {/* Live Voice Equalizer Bars */}
              <div className="flex items-end justify-center gap-1.5 h-8" aria-hidden="true">
                {[0.4, 0.9, 0.6, 1, 0.75, 0.5, 0.85, 0.45, 0.7].map((h, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full transition-all duration-300"
                    style={{
                      height: speakerOff ? '6px' : `${Math.max(20, ((h * 100 + ((elapsed + i) % 3) * 18) % 100))}%`,
                      backgroundColor: cast.accent,
                    }}
                  />
                ))}
              </div>

              {/* Real-time Korean Voice Subtitle */}
              <div className="rounded-2xl bg-black/55 backdrop-blur-md border border-white/12 px-4 py-3.5">
                <p className="font-serif-kr text-[14.5px] leading-[1.65] text-[#f6f4ef]">
                  “{scripts[lineIdx]}”
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-5 pt-1">
                <button
                  type="button"
                  aria-label={muted ? '마이크 켜기' : '마이크 끄기'}
                  onClick={() => setMuted((m) => !m)}
                  className={`w-12 h-12 rounded-full border flex items-center justify-center cursor-pointer ${
                    muted ? 'bg-white text-[#0a0a0d] border-white' : 'bg-white/15 border-white/20 text-white'
                  }`}
                >
                  {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <button
                  type="button"
                  aria-label="통화 종료"
                  onClick={onClose}
                  className="w-16 h-16 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow-xl cursor-pointer"
                >
                  <PhoneOff className="w-6 h-6" />
                </button>

                <button
                  type="button"
                  aria-label={speakerOff ? '스피커 켜기' : '스피커 끄기'}
                  onClick={() => setSpeakerOff((s) => !s)}
                  className={`w-12 h-12 rounded-full border flex items-center justify-center cursor-pointer ${
                    speakerOff ? 'bg-white text-[#0a0a0d] border-white' : 'bg-white/15 border-white/20 text-white'
                  }`}
                >
                  {speakerOff ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
              </div>
            </>
          ) : (
            <div className="rounded-2xl bg-black/75 backdrop-blur-md border border-white/20 p-5 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-bold" style={{ color: cast.accent }}>
                <Crown className="w-4 h-4" /> 30초 무료 보이스콜 체험 완료
              </div>
              <p className="text-[13.5px] text-white/85 leading-relaxed">
                {cast.koName}와의 음성 통화를 시간 제한 없이 이어가고 매달 보이스 레터 8회를 받아보세요.
              </p>
              <div className="flex flex-col gap-2">
                <Link
                  to="/membership"
                  onClick={onClose}
                  className="btn-ivory w-full min-h-[44px] rounded-full text-[13.5px] font-bold inline-flex items-center justify-center"
                >
                  프리미엄 멤버십으로 이어가기 →
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-[12.5px] text-white/65 hover:text-white py-1.5 cursor-pointer"
                >
                  채팅방으로 돌아가기
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
