#!/usr/bin/env node
/**
 * GOOD LUCK UNIVERSE — Zero-dependency Deploy Freeze Gate (v2.3, HIGH-02)
 *
 * Implements the EXACT same fail-closed rule as `isDeployFreezeActive()` in
 * `ops/inngest-autonomous-ops.ts`, reading the single source of truth `ops/agents-registry.json`:
 *   - Nightly freeze:  KST hours in `guardrails.deployFreezeHoursKst` (21:00–01:00)
 *   - Weekend freeze:  Friday `guardrails.fridayFreezeStartKst` (17:30) → Sunday 24:00 KST
 *   - Fail-closed:     unreadable/invalid registry or invalid date ⇒ freeze_active=true
 *
 * Usage:
 *   node scripts/check-freeze.mjs                 # evaluate "now"
 *   node scripts/check-freeze.mjs --now <ISO8601> # evaluate a specific instant (testing)
 *
 * Writes `freeze_active=true|false` and `freeze_reason=...` to $GITHUB_OUTPUT when set.
 * Always exits 0 (it is a signal, not a failure) unless writing $GITHUB_OUTPUT fails.
 */
import fs from 'node:fs';
import path from 'node:path';

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const REGISTRY_PATH = path.join(process.cwd(), 'ops', 'agents-registry.json');

function parseHhMmToMinutes(raw) {
  if (typeof raw !== 'string') return null;
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(raw.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function loadRegistry() {
  try {
    return JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  } catch {
    return null;
  }
}

function readFreezeConfig(reg) {
  const g = reg && typeof reg === 'object' ? reg.guardrails : null;
  if (!g || typeof g !== 'object') return null;
  const hours = g.deployFreezeHoursKst;
  const fridayStartMinutes = parseHhMmToMinutes(g.fridayFreezeStartKst);
  if (
    !Array.isArray(hours) ||
    !hours.every((h) => typeof h === 'number' && Number.isInteger(h) && h >= 0 && h <= 23) ||
    fridayStartMinutes === null ||
    typeof g.weekendDeployFreeze !== 'boolean'
  ) {
    return null;
  }
  return { nightlyHours: hours, fridayStartMinutes, weekend: g.weekendDeployFreeze };
}

export function evaluateFreeze(now, reg) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    return { frozen: true, reason: 'invalid_date_fail_closed' };
  }
  const cfg = readFreezeConfig(reg);
  if (!cfg) return { frozen: true, reason: 'invalid_registry_fail_closed' };

  const kst = new Date(now.getTime() + KST_OFFSET_MS);
  const hour = kst.getUTCHours();
  const minuteOfDay = hour * 60 + kst.getUTCMinutes();
  const day = kst.getUTCDay(); // 0=Sun, 5=Fri, 6=Sat

  if (cfg.weekend && (day === 6 || day === 0 || (day === 5 && minuteOfDay >= cfg.fridayStartMinutes))) {
    return { frozen: true, reason: 'weekend_freeze_fri_1730_to_sun_2400_kst' };
  }
  if (cfg.nightlyHours.includes(hour)) {
    return { frozen: true, reason: 'nightly_peak_freeze_2100_to_0100_kst' };
  }
  return { frozen: false, reason: 'safe_deploy_window' };
}

function parseNowArg(argv) {
  const idx = argv.indexOf('--now');
  if (idx < 0) return new Date();
  const raw = argv[idx + 1];
  return typeof raw === 'string' ? new Date(raw) : new Date(Number.NaN);
}

const reg = loadRegistry();
const now = parseNowArg(process.argv.slice(2));
const result = evaluateFreeze(now, reg);

const kstLabel = Number.isNaN(now.getTime())
  ? 'INVALID'
  : new Date(now.getTime() + KST_OFFSET_MS).toISOString().replace('T', ' ').slice(0, 16) + ' KST';
console.log(`KST: ${kstLabel} | Deploy Freeze: ${result.frozen ? 'ACTIVE (LOCKED)' : 'OPEN'} | reason=${result.reason}`);
if (reg && Array.isArray(reg.agents) && reg.guardrails) {
  console.log(`Loaded ${reg.agents.length} autonomous agents | Daily FinOps Cap: $${reg.guardrails.dailyFinopsCapUsd}`);
}

const outFile = process.env.GITHUB_OUTPUT;
if (outFile) {
  try {
    fs.appendFileSync(outFile, `freeze_active=${result.frozen ? 'true' : 'false'}\nfreeze_reason=${result.reason}\n`);
  } catch (err) {
    console.error(`Failed to write GITHUB_OUTPUT: ${String(err)}`);
    process.exit(1);
  }
}
