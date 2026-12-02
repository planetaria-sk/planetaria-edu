import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import {
  ROOT,
  listFiles,
  read,
  findNondeterminism,
  findMathRandom,
  findNonRelativeImports,
  findEmDash,
} from '../_helpers/scan.js';
import config from '../../../vitest.config.js';

const physics = () => listFiles(join(ROOT, 'site/lib/physics'), ['.js']);
const siteJs = () => listFiles(join(ROOT, 'site'), ['.js']);
const MODULES = ['constants', 'kepler', 'planets', 'geometry', 'light-time', 'extrema'];

describe('policy: purity of site/lib/physics/', () => {
  it('holds the planned modules', () => {
    for (const name of MODULES) {
      expect(existsSync(join(ROOT, `site/lib/physics/${name}.js`)), name).toBe(true);
    }
  });

  it('imports only other physics modules', () => {
    for (const f of physics()) {
      const imports = [...read(f).matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
      for (const spec of imports) expect(spec, f).toMatch(/^\.\/[a-z-]+\.js$/);
      expect(findNonRelativeImports(read(f)), f).toEqual([]);
    }
  });

  it('touches no DOM, clock, randomness or locale', () => {
    expect(physics().length).toBeGreaterThanOrEqual(MODULES.length);
    for (const f of physics()) {
      const text = read(f);
      expect(findNondeterminism(text), f).toEqual([]);
      expect(findMathRandom(text), f).toEqual([]);
      expect(text, f).not.toMatch(
        /\b(document|window|navigator|fetch|requestAnimationFrame|Intl|toLocale\w*|Date)\b\s*[.(]/,
      );
    }
  });
});

describe('policy: no wall-clock read in the pages or anywhere under site/', () => {
  it('finds none', () => {
    expect(existsSync(join(ROOT, 'site/simulations/earth-mars-communication/main.js'))).toBe(true);
    for (const f of siteJs()) expect(findNondeterminism(read(f)), f).toEqual([]);
  });
});

describe('policy: no text on any canvas', () => {
  it('no fillText or strokeText anywhere under site/', () => {
    for (const f of siteJs()) expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
  });
});

describe('policy: coverage and documents of E1.1', () => {
  it('coverage requires 100% lines on site/lib/physics/ and site/lib/core/', () => {
    expect(config.test.coverage.include).toContain('site/lib/physics/**/*.js');
    expect(config.test.coverage.include).toContain('site/lib/core/**/*.js');
    expect(config.test.coverage.thresholds.lines).toBe(100);
    expect(read(join(ROOT, 'CLAUDE.md'))).toContain(
      'Vitest enforces 100% line coverage on `site/lib/physics/` and `site/lib/core/`.',
    );
  });

  it('both model pages exist, with the required parts and no em dash', () => {
    for (const name of ['kepler-orbits', 'light-time']) {
      const path = join(ROOT, `docs/models/${name}.md`);
      expect(existsSync(path), name).toBe(true);
      const text = read(path);
      for (const heading of [
        'Equations',
        'Assumptions',
        'Validity',
        'Limitations',
        'References',
        'Validation',
      ]) {
        expect(text, `${name}: ${heading}`).toMatch(new RegExp(`^## .*${heading}`, 'm'));
      }
      expect(findEmDash(text), name).toEqual([]);
    }
  });

  it('the pages workflow still publishes site/ (unchanged)', () => {
    expect(read(join(ROOT, '.github/workflows/pages.yml'))).toMatch(/path:\s*site\b/);
  });
});

// Amendments A1 and A24: what the scale statement beside the picture has to say. The wording is
// a draft for the owner's copy pass; these are the facts it binds.
describe('policy: the scale statement', () => {
  const statement = () =>
    JSON.parse(read(join(ROOT, 'site/locales/sk/sim-001.json')))['sim001.scale'];

  it('says what is to scale, what is enlarged and how the picture is viewed', () => {
    const text = statement();
    expect(text).toMatch(/Dráhy a polohy planét sú v mierke/);
    expect(text).toMatch(/Planéty sú zväčšené/);
    expect(text).toMatch(/bod uprostred je Slnko v skutočnej mierke/);
    expect(text).toMatch(/žiara okolo neho je zväčšená a neukazuje jeho veľkosť/);
    expect(text).toMatch(/Pohľad zhora na rovinu obehu Zeme/);
  });

  it('does not say the Sun is enlarged, nor call the point the core of the Sun', () => {
    const text = statement();
    expect(text).not.toMatch(/Slnko a planéty sú zväčšené/);
    expect(text).not.toMatch(/jadr/i);
  });
});

// Amendments A27 and A30: strings the owner has fixed.
describe('policy: strings of the speed control and the switched-off note', () => {
  const strings = (file) => JSON.parse(read(join(ROOT, `site/locales/sk/${file}.json`)));

  it('names the orbital speed slider and its unit', () => {
    expect(strings('sim-001')['sim001.speed']).toBe('Rýchlosť obehu');
    expect(strings('common')['units.dayPerSecond']).toBe('d/s');
  });

  it('says that the signal cannot be sent now, and how the idealised case allows it', () => {
    expect(strings('sim-001')['sim001.note.switchOff']).toBe(
      'Signál sa teraz nedá vyslať. Ak vypneš vplyv Slnka, môžeš ho vyslať ako idealizovaný prípad.',
    );
  });
});

// scientific.md section 2: a value and its unit are never separated by a line break.
describe('policy: the time-scale statement keeps each value with its unit', () => {
  const strings = () => JSON.parse(read(join(ROOT, 'site/locales/sk/sim-001.json')));

  it('joins them with no-break spaces', () => {
    expect(strings()['sim001.timescale.orbital']).toContain('1\u00a0s = {days}\u00a0d');
    expect(strings()['sim001.timescale.signal']).toContain('1\u00a0s');
    expect(strings()['sim001.timescale.signal']).toContain('{minutes}\u00a0min');
  });
});
