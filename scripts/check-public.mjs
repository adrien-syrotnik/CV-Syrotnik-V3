// Guard for a public repository: fails the build when private content slips in.
//  1. Forbidden terms (client names, private domains) are read from a file OUTSIDE the repo:
//     $CV_DENYLIST, else ../.private/noms-interdits.txt (one term per line, # for comments).
//     The list itself is never committed.
//  2. No em dash anywhere in the source (house style).
//  3. Without a list (CI, Docker) only the em dash check runs, with a warning.
// Usage: node scripts/check-public.mjs [--dist]   (--dist scans the built site instead of the sources)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const scanDist = process.argv.includes('--dist');
const targets = scanDist ? ['dist'] : ['src', 'public', 'scripts', 'docker', 'astro.config.mjs', 'package.json', 'Dockerfile', 'docker-compose.ovh.yml'];
const TEXT = new Set(['.astro', '.ts', '.mjs', '.js', '.json', '.yaml', '.yml', '.md', '.css', '.html', '.svg', '.txt', '.conf', '.xml', '']);
const EM_DASH = String.fromCodePoint(0x2014);

const listPath = process.env.CV_DENYLIST ?? resolve(root, '..', '.private', 'noms-interdits.txt');
let terms = [];
if (existsSync(listPath)) {
  terms = readFileSync(listPath, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => l.toLowerCase());
}
if (terms.length === 0) {
  console.warn('check-public: no forbidden terms loaded (' + listPath + '). Only the em dash check runs.');
}

const problems = [];
function walk(path) {
  const st = statSync(path, { throwIfNoEntry: false });
  if (!st) return;
  if (st.isDirectory()) {
    for (const name of readdirSync(path)) if (name !== 'node_modules' && name !== '.astro') walk(join(path, name));
    return;
  }
  const rel = path.slice(root.length + 1);
  const lower = rel.toLowerCase();
  for (const term of terms) if (lower.includes(term)) problems.push(rel + ': file name contains a forbidden term');
  if (!TEXT.has(extname(path).toLowerCase())) return;
  const lines = readFileSync(path, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const low = line.toLowerCase();
    if (line.includes(EM_DASH)) problems.push(rel + ':' + (i + 1) + ': em dash');
    for (const term of terms) if (low.includes(term)) problems.push(rel + ':' + (i + 1) + ': forbidden term');
  });
}
for (const t of targets) walk(join(root, t));

// 4. The site pages must not carry an inline executable script: nginx sends script-src 'self' without
//    'unsafe-inline'. Data blocks (JSON, JSON-LD) are fine. The demos and games (/demos/, /dl/) have their own CSP.
function walkHtml(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) {
      if (!(dir === join(root, 'dist') && (name === 'dl' || name === 'demos'))) walkHtml(p, out);
    } else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}
if (scanDist && existsSync(join(root, 'dist'))) {
  for (const p of walkHtml(join(root, 'dist'))) {
    const htmlText = readFileSync(p, 'utf8');
    for (const m of htmlText.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1];
      if (/\bsrc=/.test(attrs) || /type="application\/(ld\+)?json"/.test(attrs) || !m[2].trim()) continue;
      problems.push(p.slice(root.length + 1) + ': inline script (blocked by the CSP)');
    }
  }
}

if (problems.length) {
  console.error('check-public: ' + problems.length + ' problem(s)');
  for (const p of problems) console.error('  ' + p);
  process.exit(1);
}
console.log('check-public: ok (' + terms.length + ' forbidden terms, ' + (scanDist ? 'dist' : 'sources') + ')');
