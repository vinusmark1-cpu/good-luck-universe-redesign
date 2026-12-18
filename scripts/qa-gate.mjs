#!/usr/bin/env node
/**
 * GOOD LUCK UNIVERSE — Stage 3 Automated Security, QA-Dataset & Live Route Gate
 * Usage:
 *   node scripts/qa-gate.mjs                       # Static + QA dataset + Security SAST gate
 *   node scripts/qa-gate.mjs --url https://...     # Also verifies live HTTP 200 deep-links + OWASP headers
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const urlFlagIdx = args.indexOf('--url');
const targetUrl = urlFlagIdx >= 0 ? args[urlFlagIdx + 1]?.replace(/\/$/, '') : null;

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

console.log('=== GOOD LUCK UNIVERSE · AUTOMATED QA & SECOPS GATE ===');

// 1. Validate qa/qa-dataset.json schema & pass state
try {
  const ds = JSON.parse(fs.readFileSync(path.join(ROOT, 'qa/qa-dataset.json'), 'utf8'));
  const total = ds.cases?.length ?? 0;
  const failedCases = (ds.cases ?? []).filter((c) => c.status !== 'PASS');
  if (total >= 18 && failedCases.length === 0) {
    pass('QA Dataset Integrity', `${total}/${total} cases PASS, ${(ds.globalRules ?? []).length} global rules loaded`);
  } else {
    fail('QA Dataset Integrity', `total=${total}, failed=${failedCases.length}`);
  }
} catch (err) {
  fail('QA Dataset Integrity', String(err));
}

// 2. Static XSS / Dangerous Sink SAST Scan across src/
const FORBIDDEN_PATTERNS = [
  { name: 'dangerouslySetInnerHTML', re: /\bdangerouslySetInnerHTML\b/ },
  { name: 'innerHTML', re: /\.innerHTML\s*=/ },
  { name: 'eval()', re: /\beval\s*\(/ },
  { name: 'new Function', re: /\bnew\s+Function\s*\(/ },
  { name: 'javascript: URL', re: /['"]javascript:/i },
];

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const srcFiles = walkFiles(path.join(ROOT, 'src'));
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
  pass('SAST XSS Sink Scan', `0 forbidden sinks across ${srcFiles.length} source files`);
} else {
  fail('SAST XSS Sink Scan', `Found: ${sinkHits.join(', ')}`);
}

// 3. Verify .gitignore Secret Hygiene (SEC-09)
const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
if (/^\.env$/m.test(gitignore) && /^\*\.key$/m.test(gitignore)) {
  pass('Secret Hygiene (.gitignore)', '.env* and *.key exclusions verified');
} else {
  fail('Secret Hygiene (.gitignore)', 'Missing .env or *.key exclusion rules');
}

// 4. Verify vercel.json OWASP Security Headers (SEC-01)
const REQUIRED_HEADERS = [
  'content-security-policy',
  'strict-transport-security',
  'x-content-type-options',
  'x-frame-options',
  'referrer-policy',
  'permissions-policy',
  'cross-origin-opener-policy',
];
try {
  const vj = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const defined = new Set(
    (vj.headers ?? [])
      .flatMap((h) => h.headers ?? [])
      .map((kv) => String(kv.key).toLowerCase())
  );
  const missing = REQUIRED_HEADERS.filter((h) => !defined.has(h));
  if (missing.length === 0) {
    pass('vercel.json Security Headers', `All ${REQUIRED_HEADERS.length} OWASP headers configured`);
  } else {
    fail('vercel.json Security Headers', `Missing: ${missing.join(', ')}`);
  }
} catch (err) {
  fail('vercel.json Security Headers', String(err));
}

// 5. Verify index.html SRI Integrity (SEC-04) & Open Graph SEO
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (indexHtml.includes('integrity="sha384-') && indexHtml.includes('property="og:image"')) {
  pass('index.html SRI & Open Graph', 'SHA-384 SRI integrity + OG/Twitter tags present');
} else {
  fail('index.html SRI & Open Graph', 'Missing SRI integrity or Open Graph metadata');
}

// 6. Optional Live Production Deep-Link 200 & HTTP Header Audit
if (targetUrl) {
  console.log(`\n--- Live Production Audit: ${targetUrl} ---`);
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

  const rootRes = await fetch(`${targetUrl}/`, { redirect: 'follow' });
  const missingLiveHeaders = REQUIRED_HEADERS.filter((h) => !rootRes.headers.get(h));
  if (rootRes.status === 200 && missingLiveHeaders.length === 0) {
    pass('Live HTTP Security Headers', `All ${REQUIRED_HEADERS.length} OWASP headers active on production`);
  } else {
    fail('Live HTTP Security Headers', `status=${rootRes.status}, missing=${missingLiveHeaders.join(', ')}`);
  }

  const badRoutes = [];
  for (const r of LIVE_ROUTES) {
    const res = await fetch(`${targetUrl}${r}`, { redirect: 'follow' });
    if (res.status !== 200) badRoutes.push(`${r} (${res.status})`);
  }
  if (badRoutes.length === 0) {
    pass('Live SPA Deep-Link Routing', `All ${LIVE_ROUTES.length}/${LIVE_ROUTES.length} routes returned HTTP 200`);
  } else {
    fail('Live SPA Deep-Link Routing', `Non-200 routes: ${badRoutes.join(', ')}`);
  }
}

console.log(`\n=== SUMMARY: ${checks.length - failures.length}/${checks.length} PASSED ===`);
if (failures.length > 0) {
  process.exit(1);
}
