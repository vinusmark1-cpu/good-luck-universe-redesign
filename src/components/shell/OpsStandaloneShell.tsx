import React, { useEffect } from 'react';
import { Moon, ShieldCheck, Sun } from 'lucide-react';
import { toast } from 'sonner';
import { useUniverseStore } from '../../store/useUniverseStore';

interface OpsStandaloneShellProps {
  children: React.ReactNode;
}

/**
 * IMP-02: Minimal standalone shell for the isolated `ops.<domain>` subdomain build
 * (`VITE_APP_MODE=ops`). Contains zero consumer marketing navigation, drawers, or promo banners.
 */
export function OpsStandaloneShell({ children }: OpsStandaloneShellProps) {
  const { theme, lang, reducedMotion, toggleTheme, toggleLang } = useUniverseStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.lang = lang;
    if (reducedMotion) {
      document.documentElement.setAttribute('data-motion', 'reduced');
    } else {
      document.documentElement.removeAttribute('data-motion');
    }
  }, [theme, lang, reducedMotion]);

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <header className="sticky top-0 z-40 surface-glass border-b border-[var(--border-subtle)]">
        <div className="max-w-[1320px] mx-auto px-4 md:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl flex items-center justify-center border border-emerald-500/40 bg-emerald-500/10 text-emerald-400 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <div className="leading-none min-w-0">
              <div className="font-serif-kr text-[13px] font-bold tracking-[0.16em] uppercase truncate">
                GOOD LUCK · OPS
              </div>
              <div className="text-[10px] tracking-[0.18em] uppercase text-[var(--text-muted)] mt-0.5 truncate">
                ISOLATED CONTROL TOWER
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 text-[11px] font-semibold whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Zero-Trust · Cloudflare Access MFA
            </span>
            <button
              type="button"
              onClick={() => {
                toggleLang();
                toast(lang === 'ko' ? 'Switched Ops Console to English.' : '관제탑 언어를 한국어로 전환했습니다.');
              }}
              className="h-9 px-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] text-[12px] font-semibold text-[var(--text-secondary)] flex items-center cursor-pointer whitespace-nowrap"
            >
              {lang.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)] flex items-center justify-center text-[var(--text-secondary)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-8">
        {children}
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60">
        <div className="max-w-[1320px] mx-auto px-4 md:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px] text-[var(--text-muted)]">
          <span>GOOD LUCK UNIVERSE · Autonomous Ops Control Tower (Isolated Subdomain Build)</span>
          <span className="font-mono">X-Robots-Tag: noindex, nofollow · IMP-02</span>
        </div>
      </footer>
    </div>
  );
}
