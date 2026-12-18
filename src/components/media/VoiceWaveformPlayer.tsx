import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { toast } from 'sonner';
import { useUniverseStore } from '../../store/useUniverseStore';

interface VoiceWaveformPlayerProps {
  castName: string;
  quote: string;
  accent: string;
  freqs: number[];
  label?: string;
  compact?: boolean;
}

export function VoiceWaveformPlayer({
  castName,
  quote,
  accent,
  freqs,
  label = 'VOICE LETTER PREVIEW · 0:05',
  compact = false,
}: VoiceWaveformPlayerProps) {
  const theme = useUniverseStore((s) => s.theme);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const oscsRef = useRef<OscillatorNode[]>([]);

  const stopAudio = () => {
    setPlaying(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    oscsRef.current.forEach((o) => {
      try {
        o.stop();
      } catch {
        // ignore already stopped
      }
    });
    oscsRef.current = [];
  };

  useEffect(() => {
    stopAudio();
    setProgress(0);
    return () => stopAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [castName]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bars = compact ? 32 : 46;
    const gap = 4;
    const barW = (w - gap * (bars - 1)) / bars;
    const idleColor = theme === 'light' ? 'rgba(20,18,22,0.16)' : 'rgba(255,255,255,0.18)';
    const seedShift = castName.charCodeAt(0) % 7;

    for (let i = 0; i < bars; i++) {
      const base = Math.sin((i + seedShift * 3) * 0.72) * 0.38 + Math.cos(i * 1.3) * 0.28 + 0.52;
      const pulse = playing ? Math.sin(Date.now() * 0.01 + i * 0.55) * 0.14 : 0;
      const amp = Math.max(0.18, Math.min(0.95, base + pulse));
      const bh = amp * (h - 6);
      const x = i * (barW + gap);
      const y = (h - bh) / 2;
      ctx.fillStyle = i / bars <= progress ? accent : idleColor;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, bh, 3);
      ctx.fill();
    }
  }, [progress, playing, accent, theme, castName, compact]);

  const togglePlay = () => {
    if (playing) {
      stopAudio();
      return;
    }
    setPlaying(true);
    setProgress(0);
    toast(`${castName}의 5초 보이스 레터를 재생합니다.`);

    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        if (!audioRef.current) audioRef.current = new Ctx();
        if (audioRef.current.state === 'suspended') audioRef.current.resume();
        const now = audioRef.current.currentTime;
        const master = audioRef.current.createGain();
        master.gain.setValueAtTime(0.001, now);
        master.gain.exponentialRampToValueAtTime(0.055, now + 0.35);
        master.gain.exponentialRampToValueAtTime(0.001, now + 5.0);
        master.connect(audioRef.current.destination);
        freqs.forEach((f, idx) => {
          if (!audioRef.current) return;
          const osc = audioRef.current.createOscillator();
          osc.type = idx === 0 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(f, now);
          osc.connect(master);
          osc.start(now + idx * 0.08);
          osc.stop(now + 5.1);
          oscsRef.current.push(osc);
        });
      }
    } catch {
      // ignore blocked audio context
    }

    const start = performance.now();
    const duration = 5000;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setProgress(p);
      if (p < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        stopAudio();
        setProgress(0);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const sec = Math.floor(progress * 5);

  return (
    <div className="min-w-0 w-full max-w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 space-y-2.5">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={`${castName} 5초 보이스 미리듣기`}
          className="w-10 h-10 shrink-0 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
        >
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[var(--text-muted)] truncate">
              {label}
            </span>
            <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0 whitespace-nowrap">
              0:0{sec} / 0:05
            </span>
          </div>
          <p className="font-serif-kr text-[13px] sm:text-[14px] text-[var(--text-primary)] truncate">
            {quote}
          </p>
        </div>
      </div>
      <div className="w-full max-w-full overflow-hidden rounded-lg">
        <canvas
          ref={canvasRef}
          width={compact ? 320 : 480}
          height={compact ? 32 : 38}
          onClick={togglePlay}
          className="w-full max-w-full h-[34px] block cursor-pointer"
          aria-label="보이스 오디오 파형"
        />
      </div>
    </div>
  );
}
