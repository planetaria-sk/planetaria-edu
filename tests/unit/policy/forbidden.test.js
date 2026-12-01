import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import {
  ROOT,
  listFiles,
  read,
  findNondeterminism,
  findMathRandom,
  findNonRelativeImports,
  findRootAbsoluteUrls,
  findExternalResources,
  findEmDash,
} from '../_helpers/scan.js';

const siteFiles = listFiles(join(ROOT, 'site'), ['.js', '.html', '.css', '.json']);
const libFiles = listFiles(join(ROOT, 'site/lib'), ['.js']);
const pageFiles = [
  ...siteFiles,
  ...listFiles(join(ROOT, 'tests/showcase'), ['.js', '.html', '.css', '.json']),
];
const proseAndCode = [
  ...siteFiles,
  ...listFiles(join(ROOT, 'tests'), ['.js', '.html', '.css', '.json']),
  ...listFiles(join(ROOT, 'scripts'), ['.sh']),
  ...['README.md', 'CHANGELOG.md', 'package.json', '.github/workflows/ci.yml'].map((f) =>
    join(ROOT, f),
  ),
];

describe('policy: the scans themselves', () => {
  it('see the files they are meant to scan', () => {
    expect(libFiles.length).toBeGreaterThanOrEqual(8);
    expect(pageFiles.some((f) => f.endsWith('tests/showcase/index.html'))).toBe(true);
  });

  it('detect planted violations', () => {
    expect(findNondeterminism('const t = Date.now();')).toHaveLength(1);
    expect(findNondeterminism('x = performance.now()')).toHaveLength(1);
    expect(findNondeterminism('x = new Date()')).toHaveLength(1);
    expect(findMathRandom('Math.random()')).toHaveLength(1);
    expect(findNonRelativeImports(`import x from 'lodash';`)).toEqual(['lodash']);
    expect(findNonRelativeImports(`import 'https://cdn.example/x.js';`)).toHaveLength(1);
    expect(findNonRelativeImports(`const m = await import('/lib/x.js');`)).toHaveLength(1);
    expect(findNonRelativeImports(`export { a } from "pkg";`)).toEqual(['pkg']);
    expect(findRootAbsoluteUrls('<img src="/assets/a.png">')).toHaveLength(1);
    expect(findRootAbsoluteUrls('a{background:url(/img/a.png)}')).toHaveLength(1);
    expect(findRootAbsoluteUrls(`fetch('/locales/sk/common.json')`)).toHaveLength(1);
    expect(findRootAbsoluteUrls('<a href="/">home</a>')).toHaveLength(1);
    expect(findExternalResources('<script src="https://cdn.example/a.js"></script>')).toHaveLength(
      1,
    );
    expect(findExternalResources('a{src:url(https://fonts.example/f.woff2)}')).toHaveLength(1);
    expect(findEmDash('a \u2014 b')).toHaveLength(1);
  });

  it('do not flag clean input', () => {
    expect(findNondeterminism('clock.advance(dt); new Date(0);')).toEqual([]);
    expect(findNonRelativeImports(`import { a } from './a.js'; import b from "../b.js";`)).toEqual(
      [],
    );
    expect(
      findRootAbsoluteUrls('<a href="../x/">x</a> <img src="a.png"> url(./a.png) // comment'),
    ).toEqual([]);
    expect(
      findExternalResources('<a href="https://example.org">a link, not a resource</a>'),
    ).toEqual([]);
    expect(findEmDash('a - b, c \u2013 d')).toEqual([]);
  });
});

describe('policy: determinism (CLAUDE.md, contract)', () => {
  it('Math.random occurs nowhere in site/', () => {
    for (const f of siteFiles) expect(findMathRandom(read(f)), f).toEqual([]);
  });

  it('Date.now, performance.now and new Date() do not occur in site/lib/', () => {
    for (const f of libFiles) expect(findNondeterminism(read(f)), f).toEqual([]);
  });
});

describe('policy: zero runtime dependencies and subpath safety', () => {
  it('every import under site/ and the showcase is a relative path', () => {
    for (const f of pageFiles.filter((p) => p.endsWith('.js'))) {
      expect(findNonRelativeImports(read(f)), f).toEqual([]);
    }
  });

  it('no root-absolute URL in site/ or the showcase', () => {
    for (const f of pageFiles) expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
  });

  it('no external runtime resource in site/ or the showcase', () => {
    for (const f of pageFiles) expect(findExternalResources(read(f)), f).toEqual([]);
  });
});

describe('policy: language (owner rule)', () => {
  it('no em dash in the files this chore creates or changes', () => {
    for (const f of proseAndCode) expect(findEmDash(read(f)), f).toEqual([]);
  });
});
