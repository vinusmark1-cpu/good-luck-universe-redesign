#!/usr/bin/env node
/**
 * GOOD LUCK UNIVERSE — Stage 3 Automated Security, QA-Dataset & Live Route Gate (v2.3 hardened)
 * Usage:
 *   node scripts/qa-gate.mjs                       # Static + QA dataset + Security SAST gate
 *   node scripts/qa-gate.mjs --url https://...     # Also verifies live HTTP 200 deep-links + OWASP headers
 *
 * v2.3 (docs/08 QA-01 ~ QA-04):
 *   - Expanded SAST sinks (+=, outerHTML, srcDoc, insertAdjacentHTML, document.write, window.open, javascript:)
 *   - qa-dataset must have >= 22 cases AND match summary.totalCases
 *   - CSP / HSTS / XFO / XCTO directive-strength validation (vercel.json + live)
 *   - Live audit: https-only, AbortSignal.timeout(10000), text/html, <div id="root">, same-origin
 *   - Tracked-file secret scan via `git ls-files`
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const urlFlagIdx = args.indexOf('--url');
const rawTargetUrl = urlFlagIdx >= 0 ? (args[urlFlagIdx + 1] ?? '') : null;

const MIN_QA_CASES = 22;
const MIN_HSTS_MAX_AGE = 31536000;
const LIVE_TIMEOUT_MS = 10000;

const failures = [];
const checks = [];

function pass(name, detail) {
  checks.push({ status: 'PASS', name, detail });
  console.log(`  [PASS] ${name} — ${detail}`);
}

function fail(name, detail) {
  checks.push({ status: 'FAIL', name, detail });
  failures.push(`${name}: ${detail}`);
  console.error(`  [FAIL] ${name} — ${detail}`);
}

console.log('=== GOOD LUCK UNIVERSE · AUTOMATED QA & SECOPS GATE (v2.5) ===');

// 1. Validate qa/qa-dataset.json schema & pass state
try {
  const ds = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa/qa-dataset.json'), 'utf8'));
  const cases = Array.isArray(ds.cases) ? ds.cases : [];
  const total = cases.length;
  const declared = ds.summary?.totalCases;
  const failedCases = cases.filter((c) => c?.status !== 'PASS');
  const ids = cases.map((c) => c?.id);
  const duplicateIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (total >= MIN_QA_CASES && total === declared && failedCases.length === 0 && duplicateIds.length === 0) {
    pass(
      'QA Dataset Integrity',
      `${total}/${total} cases PASS (summary.totalCases=${declared}), ${(ds.globalRules ?? []).length} global rules loaded`
    );
  } else {
    fail(
      'QA Dataset Integrity',
      `total=${total} (min ${MIN_QA_CASES}), summary.totalCases=${declared}, failed=${failedCases.length}, duplicateIds=${duplicateIds.join(',') || 0}`
    );
  }
} catch (err) {
  fail('QA Dataset Integrity', String(err));
}

// 2. Static XSS / Dangerous Sink SAST Scan across src/ and ops/
const FORBIDDEN_PATTERNS = [
  { name: 'dangerouslySetInnerHTML', re: /\bdangerouslySetInnerHTML\b/ },
  { name: 'innerHTML assignment', re: /\.innerHTML\s*[+]?=/ },
  { name: 'outerHTML assignment', re: /\.outerHTML\s*[+]?=/ },
  { name: 'srcDoc / srcdoc', re: /\bsrcDoc\b|\bsrcdoc\b/ },
  { name: 'insertAdjacentHTML', re: /\binsertAdjacentHTML\b/ },
  { name: 'document.write', re: /\bdocument\.write(ln)?\s*\(/ },
  { name: 'window.open', re: /\bwindow\.open\s*\(/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function', re: /\bnew\s+Function\s*\(/ },
  { name: 'javascript: URL', re: /['"`]\s*javascript:/i },
];

function walkFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const srcFiles = [...walkFiles(path.join(ROOT, 'src')), ...walkFiles(path.join(ROOT, 'ops'))];
const sinkHits = [];
for (const file of srcFiles) {
  const text = fs.readFileSync(file, 'utf8');
  for (const pat of FORBIDDEN_PATTERNS) {
    if (pat.re.test(text)) {
      sinkHits.push(`${path.relative(ROOT, file)} (${pat.name})`);
    }
  }
}
if (sinkHits.length === 0) {
  pass('SAST XSS Sink Scan', `0 forbidden sinks (${FORBIDDEN_PATTERNS.length} rules) across ${srcFiles.length} source files`);
} else {
  fail('SAST XSS Sink Scan', `Found: ${sinkHits.join(', ')}`);
}

// 3. Verify .gitignore Secret Hygiene (SEC-09)
const REQUIRED_GITIGNORE = ['.env', '*.key', '*.pem', '*.p12', '*.pfx', '*.jks', '.npmrc', 'service-account*.json', '*credentials*.json'];
try {
  const gitignoreLines = new Set(
    fs
      .readFileSync(path.join(ROOT, '.gitignore'), 'utf8')
      .split(/\r?\n/)
      .map((l) => l.trim())
  );
  const missingIgnores = REQUIRED_GITIGNORE.filter((p) => !gitignoreLines.has(p));
  if (missingIgnores.length === 0) {
    pass('Secret Hygiene (.gitignore)', `${REQUIRED_GITIGNORE.length} secret/cert exclusion rules verified`);
  } else {
    fail('Secret Hygiene (.gitignore)', `Missing exclusion rules: ${missingIgnores.join(', ')}`);
  }
} catch (err) {
  fail('Secret Hygiene (.gitignore)', String(err));
}

// 3b. Tracked-file secret scan (catches files committed before .gitignore rules existed)
const TRACKED_SECRET_PATTERNS = [
  /(^|\/)\.env(\..+)?$/,
  /\.(pem|key|p12|pfx|jks|keystore)$/i,
  /(^|\/)\.npmrc$/,
  /(^|\/)service-account[^/]*\.json$/i,
  /credentials[^/]*\.json$/i,
  /(^|\/)id_(rsa|ed25519|ecdsa)(\.pub)?$/,
];
try {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    .split('\0')
    .filter(Boolean);
  const leaked = tracked.filter(
    (f) => f !== '.env.example' && TRACKED_SECRET_PATTERNS.some((re) => re.test(f))
  );
  if (leaked.length === 0) {
    pass('Tracked Secret Files (git ls-files)', `0 secret/key files among ${tracked.length} tracked files`);
  } else {
    fail('Tracked Secret Files (git ls-files)', `Tracked secret-like files: ${leaked.join(', ')}`);
  }
} catch (err) {
  fail('Tracked Secret Files (git ls-files)', `git ls-files unavailable: ${String(err?.message ?? err).split('\n')[0]}`);
}

// 4. Verify vercel.json OWASP Security Headers (SEC-01) + directive strength
const REQUIRED_HEADERS = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
];

function parseCsp(csp) {
  const map = new Map();
  for (const part of String(csp ?? '').split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const name = tokens[0].toLowerCase();
    if (!map.has(name)) map.set(name, tokens.slice(1).map((t) => t.toLowerCase()));
  }
  return map;
}

/** Returns a list of weaknesses for the given header getter (case-insensitive name → value | null). */
function assessHeaderStrength(getHeader) {
  const problems = [];
  const csp = parseCsp(getHeader('content-security-policy'));
  const scriptSrc = csp.get('script-src') ?? csp.get('default-src');
  if (!scriptSrc) {
    problems.push('CSP: missing script-src/default-src');
  } else {
    for (const bad of ["'unsafe-eval'", "'unsafe-inline'", '*', 'data:', 'http:', 'https:']) {
      if (scriptSrc.includes(bad)) problems.push(`CSP: script-src allows ${bad}`);
    }
  }
  const styleSrc = csp.get('style-src') ?? csp.get('default-src');
  if (!styleSrc || styleSrc.length === 0) {
    problems.push('CSP: missing style-src');
  } else {
    for (const tok of styleSrc) {
      if (/^https?:\/\//i.test(tok) || tok === '*' || tok === 'https:' || tok === 'http:') {
        problems.push(`CSP: style-src must not allow external origin ${tok}`);
      }
    }
  }
  const fontSrc = csp.get('font-src');
  if (!fontSrc || fontSrc.length !== 1 || fontSrc[0] !== "'self'") {
    problems.push(`CSP: font-src must be 'self' only (got "${(fontSrc ?? []).join(' ') || 'missing'}")`);
  }
  const objectSrc = csp.get('object-src');
  if (!objectSrc || objectSrc.length !== 1 || objectSrc[0] !== "'none'") problems.push("CSP: object-src must be 'none'");
  const frameAncestors = csp.get('frame-ancestors');
  if (!frameAncestors || frameAncestors.length !== 1 || frameAncestors[0] !== "'none'") {
    problems.push("CSP: frame-ancestors must be 'none'");
  }
  const baseUri = csp.get('base-uri');
  if (!baseUri || !(baseUri.includes("'self'") || baseUri.includes("'none'"))) problems.push("CSP: base-uri must be 'self' or 'none'");
  const connectSrc = csp.get('connect-src') ?? csp.get('default-src');
  if (!connectSrc || connectSrc.length === 0) {
    problems.push('CSP: missing connect-src');
  } else {
    for (const bad of ['*', 'https:', 'http:', 'data:', 'ws:', 'wss:']) {
      if (connectSrc.includes(bad)) problems.push(`CSP: connect-src allows wildcard/scheme ${bad}`);
    }
  }

  const hsts = String(getHeader('strict-transport-security') ?? '');
  const maxAgeMatch = /max-age\s*=\s*"?(\d+)"?/i.exec(hsts);
  const maxAge = maxAgeMatch ? Number(maxAgeMatch[1]) : 0;
  if (!(maxAge >= MIN_HSTS_MAX_AGE)) problems.push(`HSTS: max-age=${maxAge} < ${MIN_HSTS_MAX_AGE}`);
  if (!/includesubdomains/i.test(hsts)) problems.push('HSTS: missing includeSubDomains');

  const xfo = String(getHeader('x-frame-options') ?? '').trim().toUpperCase();
  if (xfo !== 'DENY') problems.push(`X-Frame-Options must be DENY (got "${xfo}")`);
  const xcto = String(getHeader('x-content-type-options') ?? '').trim().toLowerCase();
  if (xcto !== 'nosniff') problems.push(`X-Content-Type-Options must be nosniff (got "${xcto}")`);
  return problems;
}

try {
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const catchAll = (vj.headers ?? []).find((h) => h.source === '/(.*)');
  const headerMap = new Map(
    (catchAll?.headers ?? []).map((kv) => [String(kv.key).toLowerCase(), String(kv.value ?? '')])
  );
  const missing = REQUIRED_HEADERS.filter((h) => !headerMap.has(h));
  if (missing.length === 0) {
    pass('vercel.json Security Headers', `All ${REQUIRED_HEADERS.length} OWASP headers configured on /(.*)`);
  } else {
    fail('vercel.json Security Headers', `Missing on /(.*): ${missing.join(', ')}`);
  }
  const weak = assessHeaderStrength((name) => headerMap.get(name) ?? null);
  const fontsRule = (vj.headers ?? []).find((h) => h.source === '/fonts/(.*)');
  const fontsCache = (fontsRule?.headers ?? []).find((kv) => String(kv.key).toLowerCase() === 'cache-control')?.value ?? '';
  if (!/immutable/i.test(fontsCache) || !/max-age=31536000/i.test(fontsCache)) {
    weak.push('vercel.json: /fonts/(.*) missing immutable 1y Cache-Control header');
  }
  if (weak.length === 0) {
    pass(
      'vercel.json Directive Strength',
      "CSP script-src/font-src 'self' (0 external font/style CDNs), object-src/frame-ancestors 'none', /fonts immutable 1y cache, HSTS >= 1y, XFO DENY, nosniff"
    );
  } else {
    fail('vercel.json Directive Strength', weak.join('; '));
  }
} catch (err) {
  fail('vercel.json Security Headers', String(err));
}

// 5. Verify index.html Zero-External-CDN Self-Hosted Assets (IMP-05 / SEC-04) & Open Graph SEO
try {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const htmlIssues = [];

  // Disallow any external stylesheet <link> or external <script src="https?://...">
  const linkTags = indexHtml.match(/<link\b[^>]*>/gi) ?? [];
  for (const tag of linkTags) {
    const isStylesheet = /\brel\s*=\s*["'][^"']*\bstylesheet\b/i.test(tag);
    const isPreconnect = /\brel\s*=\s*["'][^"']*\bpreconnect\b/i.test(tag);
    const hasExternalHref = /\bhref\s*=\s*["'](?:https?:)?\/\//i.test(tag);
    if ((isStylesheet || isPreconnect) && hasExternalHref) {
      htmlIssues.push(`External link tag found: ${tag.slice(0, 80)}`);
    }
  }
  const scriptTags = indexHtml.match(/<script\b[^>]*>/gi) ?? [];
  for (const tag of scriptTags) {
    if (/\bsrc\s*=\s*["'](?:https?:)?\/\//i.test(tag)) {
      htmlIssues.push(`External script tag found: ${tag.slice(0, 80)}`);
    }
  }
  for (const bannedCdn of ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net']) {
    if (indexHtml.includes(bannedCdn)) {
      htmlIssues.push(`External CDN reference found: ${bannedCdn}`);
    }
  }
  if (!indexHtml.includes('property="og:image"') || !indexHtml.includes('property="og:title"')) {
    htmlIssues.push('Missing Open Graph metadata (og:title / og:image)');
  }

  // Verify self-hosted WOFF2 font files exist and have valid wOF2 magic bytes
  const fontsDir = path.join(ROOT, 'public', 'fonts');
  const woff2Files = fs.existsSync(fontsDir)
    ? fs.readdirSync(fontsDir).filter((f) => f.endsWith('.woff2'))
    : [];
  const validFonts = [];
  for (const f of woff2Files) {
    const full = path.join(fontsDir, f);
    const buf = fs.readFileSync(full);
    if (buf.length > 1024 && buf.subarray(0, 4).toString('ascii') === 'wOF2') {
      validFonts.push(`${f} (${(buf.length / 1024).toFixed(0)} KB)`);
    } else {
      htmlIssues.push(`Invalid WOFF2 file: public/fonts/${f}`);
    }
  }
  if (validFonts.length < 2) {
    htmlIssues.push(`Expected >= 2 self-hosted WOFF2 fonts in public/fonts/, found ${validFonts.length}`);
  }

  if (htmlIssues.length === 0) {
    pass(
      'Self-Hosted Fonts & Open Graph',
      `0 external stylesheet/script CDNs, OG tags present, ${validFonts.length} valid WOFF2 fonts (${validFonts.join(', ')})`
    );
  } else {
    fail('Self-Hosted Fonts & Open Graph', htmlIssues.join('; '));
  }
} catch (err) {
  fail('Self-Hosted Fonts & Open Graph', String(err));
}

// 6. Optional Live Production Deep-Link 200 & HTTP Header Audit
if (rawTargetUrl !== null) {
  let target = null;
  try {
    const parsed = new URL(rawTargetUrl);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('must be https:// without credentials');
    target = parsed;
  } catch (err) {
    fail('Live Target URL', `--url "${rawTargetUrl}" rejected (${String(err?.message ?? err)})`);
  }

  if (target) {
    const base = `${target.origin}${target.pathname.replace(/\/+$/, '')}`;
    console.log(`\n--- Live Production Audit: ${base} ---`);
    const LIVE_ROUTES = [
      '/',
      '/worlds',
      '/cast',
      '/cast/seoha',
      '/chat',
      '/talk/seoha',
      '/stories',
      '/fortune',
      '/fortune/report-2027',
      '/events',
      '/contents',
      '/membership',
      '/me',
      '/ops',
    ];

    async function fetchLive(route) {
      return fetch(`${base}${route}`, {
        redirect: 'follow',
        signal: AbortSignal.timeout(LIVE_TIMEOUT_MS),
        headers: { 'user-agent': 'glu-qa-gate/2.5' },
      });
    }

    try {
      const rootRes = await fetchLive('/');
      const missingLiveHeaders = REQUIRED_HEADERS.filter((h) => !rootRes.headers.get(h));
      if (rootRes.status === 200 && missingLiveHeaders.length === 0) {
        pass('Live HTTP Security Headers', `All ${REQUIRED_HEADERS.length} OWASP headers active on production`);
      } else {
        fail('Live HTTP Security Headers', `status=${rootRes.status}, missing=${missingLiveHeaders.join(', ')}`);
      }
      const liveWeak = assessHeaderStrength((name) => rootRes.headers.get(name));
      if (liveWeak.length === 0) {
        pass('Live Directive Strength', "Production CSP (font-src 'self', 0 external font/style CDNs)/HSTS/XFO/XCTO meet v2.5 policy");
      } else {
        fail('Live Directive Strength', liveWeak.join('; '));
      }
      await rootRes.body?.cancel?.();
    } catch (err) {
      fail('Live HTTP Security Headers', `request failed: ${String(err?.name ?? '')} ${String(err?.message ?? err)}`);
    }

    const badRoutes = [];
    for (const r of LIVE_ROUTES) {
      try {
        const res = await fetchLive(r);
        const finalOrigin = new URL(res.url || `${base}${r}`).origin;
        const ctype = String(res.headers.get('content-type') ?? '').toLowerCase();
        const body = await res.text();
        const issues = [];
        if (res.status !== 200) issues.push(`status ${res.status}`);
        if (finalOrigin !== target.origin) issues.push(`cross-origin redirect → ${finalOrigin}`);
        if (!ctype.startsWith('text/html')) issues.push(`content-type "${ctype}"`);
        if (!body.includes('<div id="root">')) issues.push('missing <div id="root">');
        if (issues.length > 0) badRoutes.push(`${r} (${issues.join(', ')})`);
      } catch (err) {
        badRoutes.push(`${r} (${String(err?.name ?? 'Error')}: ${String(err?.message ?? err)})`);
      }
    }
    if (badRoutes.length === 0) {
      pass(
        'Live SPA Deep-Link Routing',
        `All ${LIVE_ROUTES.length}/${LIVE_ROUTES.length} routes: HTTP 200 · text/html · <div id="root"> · same-origin`
      );
    } else {
      fail('Live SPA Deep-Link Routing', `Failing routes: ${badRoutes.join('; ')}`);
    }
  }
}

console.log(`\n=== SUMMARY: ${checks.length - failures.length}/${checks.length} PASSED ===`);
if (failures.length > 0) {
  process.exit(1);
}
