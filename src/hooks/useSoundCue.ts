import { useCallback, useRef } from 'react';
import { useUniverseStore } from '../store/useUniverseStore';

type CueType = 'dm' | 'send' | 'reward' | 'call';

export function useSoundCue() {
  const soundEnabled = useUniverseStore((s) => s.soundEnabled);
  const reducedMotion = useUniverseStore((s) => s.reducedMotion);
  const ctxRef = useRef<AudioContext | null>(null);

  return useCallback(
    (type: CueType) => {
      if (!soundEnabled || reducedMotion) return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        if (!ctxRef.current) ctxRef.current = new Ctx();
        const ctx = ctxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        const gain = ctx.createGain();
        gain.connect(ctx.destination);

        const playTone = (freq: number, startOffset: number, dur: number, vol = 0.045) => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + startOffset);
          g.gain.setValueAtTime(0.001, now + startOffset);
          g.gain.exponentialRampToValueAtTime(vol, now + startOffset + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now + startOffset);
          osc.stop(now + startOffset + dur + 0.02);
        };

        if (type === 'dm') {
          playTone(587.33, 0, 0.16, 0.035);
          playTone(880.0, 0.09, 0.24, 0.04);
        } else if (type === 'send') {
          playTone(523.25, 0, 0.1, 0.03);
        } else if (type === 'reward') {
          playTone(523.25, 0, 0.22, 0.04);
          playTone(659.25, 0.1, 0.24, 0.04);
          playTone(783.99, 0.2, 0.35, 0.05);
          playTone(1046.5, 0.3, 0.45, 0.045);
        } else if (type === 'call') {
          playTone(440, 0, 0.35, 0.035);
          playTone(554.37, 0.12, 0.4, 0.03);
        }
      } catch {
        // ignore audio autoplay restrictions
      }
    },
    [soundEnabled, reducedMotion]
  );
}
