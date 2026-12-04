import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT,
  listFiles,
  read,
  findEmDash,
  findNondeterminism,
  findRootAbsoluteUrls,
} from '../_helpers/scan.js';

const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const strings = () => JSON.parse(text('site/locales/sk/sim-003.json') || '{}');
const s = (key) => strings()[`sim003.${key}`] ?? '';
const PAGE = 'site/simulations/kepler-second-law';

describe('policy SIM-003: modules and page', () => {
  it('the new modules exist', () => {
    for (const path of [
      'physics/sectors',
      'physics/area-morph',
      'core/kepler-state',
      'render/kepler-scene',
    ]) {
      expect(text(`site/lib/${path}.js`).length, path).toBeGreaterThan(1000);
    }
  });

  it('the page reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const f of files) {
      expect(findNondeterminism(read(f)), f).toEqual([]);
      expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('the README preview lists the page, from the root and under a subpath (amendment A6)', () => {
    const readme = text('README.md');
    expect(readme).toContain('http://127.0.0.1:4173/site/simulations/kepler-second-law/');
    expect(readme).toContain('http://127.0.0.1:4174/sub/path/site/simulations/kepler-second-law/');
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-003: facts the strings must contain', () => {
  it('kind line: a scientific simulation, computed; the stars are an illustration', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/vypočítan/);
    expect(s('kind')).toMatch(/ilustrácia/);
  });

  it('scale statement', () => {
    const scale = s('scale');
    expect(scale).toMatch(/Dráha/);
    expect(scale).toMatch(/ohnisku/);
    expect(scale).toMatch(/plochy .*mierke/);
    expect(scale).toMatch(/Slnko a planéta sú zväčšené/);
  });

  it('the orbit shown, its period and the unit of the areas (SIM-003.10)', () => {
    expect(s('orbit')).toContain('1\u00a0{au}');
    expect(s('orbit')).toContain('{days}\u00a0d');
    expect(s('orbit')).toContain('{squareAu}');
    expect(s('orbit')).toMatch(/Zeme od Slnka/);
  });

  it('the unit symbol is written in one place only (amendment A7)', () => {
    expect(s('unit.au')).toBe('au');
    expect(s('unit.squareAu')).toBe('{au}²');
    const others = Object.entries(strings()).filter(([key]) => key !== 'sim003.unit.au');
    expect(others.length).toBeGreaterThan(30);
    for (const [key, value] of others) {
      expect(value, key).not.toMatch(/(?<![\p{L}{])au(?![\p{L}}])/u);
    }
  });

  it('time scale, comparison, circle and assumptions', () => {
    expect(s('timescale')).toContain('1\u00a0s = {days}\u00a0d');
    expect(s('compare.button')).toBe('Porovnať');
    expect(s('compare.name').length).toBeGreaterThan(5);
    expect(s('compare.equals')).toBe('=');
    expect(s('compare.equalsLabel')).toBe('Plochy A a B sú rovnaké');
    expect(s('circle')).toMatch(/kružnica/);
    expect(s('explain.law')).toMatch(/rovnaký čas rovnako veľkú plochu/);
    expect(s('explain.speed')).toMatch(/rýchlo/);
    expect(s('explain.model')).toMatch(/zanedbáva/);
  });

  // Amendment A25: a circle has no perihelion or aphelion, and the sentence holds at e = 0.
  it('names the areas without the apsides for a circle, and speaks of an ellipse', () => {
    expect(s('panel.areaA.circle')).toBe('Plocha A');
    expect(s('panel.areaB.circle')).toBe('Plocha B');
    expect(s('explain.speed')).toMatch(
      /^Na eliptickej dráhe je spojnica blízko Slnka krátka a planéta sa pohybuje rýchlo, /,
    );
  });

  it('keeps no string of the heading and paragraphs the comparison no longer has', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    for (const key of ['heading', 'waiting', 'explain', 'stage']) {
      expect(Object.keys(strings())).not.toContain(`sim003.compare.${key}`);
    }
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-003: model page', () => {
  const page = () => text('docs/models/kepler-second-law.md');

  it('is complete, has no em dash and is indexed', () => {
    for (const heading of [
      'Equations',
      'Assumptions',
      'Validity',
      'Limitations',
      'References',
      'Validation',
      'Slovak terminology',
    ]) {
      expect(page(), heading).toMatch(new RegExp(`^## .*${heading}`, 'm'));
    }
    expect(findEmDash(page())).toEqual([]);
    expect(text('docs/models/README.md')).toContain('kepler-second-law.md');
  });

  it('cites what was opened and shows where the speed ratio comes from', () => {
    expect(page()).toContain('2026-12-03');
    expect(page()).toContain('orbital-mechanics.space');
    expect(page()).toContain('nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html');
    expect(page()).toMatch(/angular momentum/i);
  });
});
