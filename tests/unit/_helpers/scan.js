import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';

export const ROOT = new URL('../../../', import.meta.url).pathname;

/** All files under dir (absolute) with one of the extensions, sorted. */
export function listFiles(dir, exts) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (name === 'node_modules' || name === 'screenshots') continue;
    if (statSync(p).isDirectory()) out.push(...listFiles(p, exts));
    else if (exts.includes(extname(p))) out.push(p);
  }
  return out;
}

export const read = (p) => readFileSync(p, 'utf8');

/** Wall-clock time and unseeded randomness. `new Date()` with no argument reads the clock. */
export function findNondeterminism(text) {
  const re = /\bMath\.random\b|\bDate\.now\b|\bperformance\.now\b|\bnew\s+Date\s*\(\s*\)/g;
  return text.match(re) ?? [];
}

/** Math.random is forbidden everywhere under site/, not only in lib/. */
export function findMathRandom(text) {
  return text.match(/\bMath\.random\b/g) ?? [];
}

/** Module specifiers that are not relative paths: bare packages, URLs, root-absolute. */
export function findNonRelativeImports(text) {
  const out = [];
  const re =
    /\b(?:import|export)\s[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]|\bimport\s*['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const m of text.matchAll(re)) {
    const spec = m[1] ?? m[2] ?? m[3];
    if (!spec.startsWith('./') && !spec.startsWith('../')) out.push(spec);
  }
  return out;
}

/** URLs that start at the host root and so break under a repository subpath. */
export function findRootAbsoluteUrls(text) {
  const res = [
    /\b(?:src|href|action|poster)\s*=\s*["']\/(?!\/)/g,
    /url\(\s*["']?\/(?!\/)/g,
    /\bfrom\s*["']\//g,
    /\bimport\s*\(?\s*["']\//g,
    /\bfetch\(\s*["'`]\//g,
    /new\s+URL\(\s*["'`]\//g,
  ];
  return res.flatMap((re) => text.match(re) ?? []);
}

/** External resources a page would load at runtime (CDN, font host, analytics). */
export function findExternalResources(text) {
  const res = [
    /<(?:script|link|img|iframe)\b[^>]*\b(?:src|href)\s*=\s*["']https?:\/\//gi,
    /url\(\s*["']?https?:\/\//gi,
    /@import\s+["']https?:\/\//gi,
  ];
  return res.flatMap((re) => text.match(re) ?? []);
}

export function findEmDash(text) {
  return text.match(/\u2014/g) ?? [];
}
