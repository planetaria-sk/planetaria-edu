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
import { shownStrings } from '../../_shared/sentences.js';

const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-008');
const s = (key) => strings()[`sim008.${key}`] ?? '';
const PAGE = 'site/simulations/gravitational-lens';

describe('policy SIM-008: page', () => {
  it('reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = existsSync(join(ROOT, PAGE))
      ? listFiles(join(ROOT, PAGE), ['.js', '.html', '.css'])
      : [];
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const f of files) {
      expect(findNondeterminism(read(f)), f).toEqual([]);
      expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('is off the reserved list and keeps its star field', () => {
    expect(text('site/lib/ui/reserved-list.js')).not.toContain('gravitational-lens');
    expect(text(`${PAGE}/main.js`)).toContain('STAR_SEED = 20261209');
  });

  it('the README preview lists the page, from the root and under a subpath', () => {
    const readme = text('README.md');
    expect(readme).toContain('http://127.0.0.1:4173/site/simulations/gravitational-lens/');
    expect(readme).toContain('http://127.0.0.1:4174/sub/path/site/simulations/gravitational-lens/');
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-008: facts the strings must contain', () => {
  it('kind: a scientific simulation in the thin-lens approximation', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/tenk/);
    expect(s('kind')).toMatch(/vypočítan/);
  });

  it('scale: exaggerated angles, compressed distances, wide bend, a schematic (SIM-008.5, .9)', () => {
    expect(s('scale')).toContain('{factor}');
    expect(s('scale')).toMatch(/uhly zväčšené/);
    expect(s('scale')).toMatch(/vzdialenosti/);
    expect(s('scale')).toMatch(/ohyb.*širš/);
    expect(s('scale')).toMatch(/schéma.*nie.*snímka/);
  });

  it('every preset: a real galaxy or cluster is no point mass and looks more complicated', () => {
    expect(s('real')).toMatch(/galaxia/);
    expect(s('real')).toMatch(/kopa/);
    expect(s('real')).toMatch(/nie je bodov/);
    expect(s('real')).toMatch(/zložitejš/);
  });

  it('the two lines are paths from the centre of the source, in this plane', () => {
    expect(s('legend')).toMatch(/stredu zdroja/);
    expect(s('legend')).toMatch(/prstenec/);
  });

  it('claims no more than the sources: images of a star lens are usually not resolved', () => {
    expect(s('note.star')).toMatch(/zvyčajne/);
  });

  it('says where the lens is drawn, and how uncertain the masses of the far presets are', () => {
    expect(s('scale')).toMatch(/v polovici/);
    expect(s('note.galaxy')).toMatch(/12\u00a0%/);
    expect(s('note.cluster')).toMatch(/14\u00a0%/);
  });

  it('the idea: mass bends light, several images, arcs and the ring', () => {
    expect(s('explain.idea')).toMatch(/[Hh]mota/);
    expect(s('explain.idea')).toMatch(/oblúk/);
    expect(s('explain.ring')).toMatch(/prstenc/);
    expect(s('explain.model')).toContain('θE');
  });

  it('the time of the sweep is not a real one; the Refsdal page is an illustration', () => {
    expect(s('timescale')).toContain('{seconds}\u00a0s');
    expect(s('timescale')).toMatch(/nie je to skutočn/);
    expect(s('refsdal.link')).toMatch(/ilustrácia/);
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(35);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-008: model page', () => {
  const page = () => text('docs/models/point-lens.md');

  it('is complete, has no em dash and is indexed', () => {
    for (const heading of [
      'Equations',
      'Assumptions',
      'Drawing',
      'Validity',
      'Limitations',
      'References',
      'Validation',
      'Slovak terminology',
    ]) {
      expect(page(), heading).toMatch(new RegExp(`^## .*${heading}`, 'm'));
    }
    expect(findEmDash(page())).toEqual([]);
    expect(text('docs/models/README.md')).toContain('point-lens.md');
  });

  it('gives each tolerance its reason, and the validity in the radii of each lens', () => {
    expect(page()).toMatch(/\| Tolerance \| Reason \|/);
    expect(page()).toContain('4 Einstein radii of the lightest');
    expect(page()).toContain('far from the lens');
    expect(page()).toContain('1.86 +- 0.23');
    expect(page()).toContain('1.91 +- 0.27');
  });

  it('cites what was opened', () => {
    for (const cited of [
      '2026-12-04',
      'astro-ph/9606001',
      '1403.7377',
      '1002.0332',
      '1605.03938',
      'astro-ph/0612165',
      '1005.0398',
      'astro-ph/9905116',
      '1510.06262',
    ]) {
      expect(page()).toContain(cited);
    }
  });
});
