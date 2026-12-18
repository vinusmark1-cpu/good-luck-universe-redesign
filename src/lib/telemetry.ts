/**
 * GOOD LUCK UNIVERSE — Stage 2 Observability, Error Telemetry & FinOps Event Adapter
 * Pluggable with Sentry & PostHog when VITE_SENTRY_DSN / VITE_POSTHOG_KEY are provided,
 * while maintaining a zero-cost local diagnostic ring buffer for the /ops Control Tower.
 */

export interface TelemetryEvent {
  id: string;
  ts: string;
  level: 'info' | 'warn' | 'error' | 'security';
  source: string;
  message: string;
  meta?: Record<string, string | number | boolean>;
}

const MAX_BUFFER = 40;
const eventBuffer: TelemetryEvent[] = [];

export function recordTelemetry(
  level: TelemetryEvent['level'],
  source: string,
  message: string,
  meta?: Record<string, string | number | boolean>
): TelemetryEvent {
  const evt: TelemetryEvent = {
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ts: new Date().toISOString(),
    level,
    source,
    message,
    meta,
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
