/**
 * GOOD LUCK UNIVERSE — Stage 2 Observability, Error Telemetry & FinOps Event Adapter
 * Pluggable with Sentry & PostHog when VITE_SENTRY_DSN / VITE_POSTHOG_KEY are provided,
 * while maintaining a zero-cost local diagnostic ring buffer for the /ops Control Tower.
 *
 * v2.3: collision-resistant ids via `crypto.randomUUID()` (with fallback) and bounded,
 * control-char-stripped `source` / `message` / `meta` values (log-injection & memory safety).
 */
import { FORBIDDEN_KEYS, sanitizeDisplayText } from './security';

export interface TelemetryEvent {
  id: string;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'security';
  source: string;
  message: string;
  meta?: Record<string, string | number | boolean>;
}

const MAX_BUFFER = 40;
const MAX_SOURCE_LENGTH = 64;
const MAX_MESSAGE_LENGTH = 300;
const MAX_META_KEYS = 12;
const MAX_META_VALUE_LENGTH = 120;
const LEVELS: ReadonlySet<string> = new Set(['info', 'warn', 'error', 'security']);
const eventBuffer: TelemetryEvent[] = [];

function newEventId(): string {
  try {
    const c = (globalThis as { crypto?: Crypto }).crypto;
    if (c && typeof c.randomUUID === 'function') return `evt-${c.randomUUID()}`;
  } catch {
    // fall through to non-crypto fallback
  }
  return `evt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sanitizeMeta(
  meta?: Record<string, string | number | boolean>
): Record<string, string | number | boolean> | undefined {
  if (!meta || typeof meta !== 'object') return undefined;
  const out: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const k of Object.keys(meta)) {
    if (count >= MAX_META_KEYS) break;
    if (FORBIDDEN_KEYS.has(k) || k.length > 40) continue;
    const v = meta[k];
    if (typeof v === 'string') out[k] = sanitizeDisplayText(v, MAX_META_VALUE_LENGTH);
    else if (typeof v === 'number') out[k] = Number.isFinite(v) ? v : 0;
    else if (typeof v === 'boolean') out[k] = v;
    else continue;
    count++;
  }
  return count > 0 ? out : undefined;
}

export function recordTelemetry(
  level: TelemetryEvent['level'],
  source: string,
  message: string,
  meta?: Record<string, string | number | boolean>
): TelemetryEvent {
  const evt: TelemetryEvent = {
    id: newEventId(),
    ts: new Date().toISOString(),
    level: LEVELS.has(level) ? level : 'info',
    source: sanitizeDisplayText(source, MAX_SOURCE_LENGTH) || 'unknown',
    message: sanitizeDisplayText(message, MAX_MESSAGE_LENGTH) || '(empty)',
    meta: sanitizeMeta(meta),
  };
  eventBuffer.unshift(evt);
  if (eventBuffer.length > MAX_BUFFER) eventBuffer.pop();
  return evt;
}

export function getTelemetryEvents(): TelemetryEvent[] {
  return [...eventBuffer];
}

export function getBackendReadiness() {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  return {
    supabaseConnected: Boolean(env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY),
    sentryConnected: Boolean(env.VITE_SENTRY_DSN),
    posthogConnected: Boolean(env.VITE_POSTHOG_KEY),
    mode: env.VITE_SUPABASE_URL ? 'production-backend' : 'static-prototype-safe',
  } as const;
}
