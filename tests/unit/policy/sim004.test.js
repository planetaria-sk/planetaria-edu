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
const strings = () => shownStrings('sim-004');
const s = (key) => strings()[`sim004.${key}`] ?? '';
const PAGE = 'site/simulations/newton-cannon';

describe('policy SIM-004: page', () => {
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
    expect(text('site/lib/ui/reserved-list.js')).not.toContain('newton-cannon');
    expect(text(`${PAGE}/main.js`)).toContain('STAR_SEED = 20261205');
  });

  it('the README preview lists the page, from the root and under a subpath', () => {
    const readme = text('README.md');
    expect(readme).toContain('http://127.0.0.1:4173/site/simulations/newton-cannon/');
    expect(readme).toContain('http://127.0.0.1:4174/sub/path/site/simulations/newton-cannon/');
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-004: facts the strings must contain', () => {
  it('kind: a scientific simulation; mountain, cannon and stars are an illustration', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/vypočítan/);
    expect(s('kind')).toMatch(/[Hh]ora.*delo.*ilustrácia/);
  });

  it('scale: the mountain is not to scale, the launch altitude, the close-up (SIM-004.2)', () => {
    expect(s('scale')).toMatch(/[Hh]ora nie je v mierke/);
    expect(s('scale')).toContain('{altitude}\u00a0km');
    expect(s('scale')).toContain('{factor}');
    expect(s('scale')).toMatch(/[Vv]ýrez.*výšky.*natiahnuté/);
    expect(s('scale')).not.toMatch(/rovnakej mierke/);
  });

  // Chore c8: the close-up has two scales, and says so beside itself.
  it('close-up: the factor of its heights and the height of the mountain (SIM-004.8)', () => {
    expect(s('label.stretch')).toMatch(/[Vv]ýšky.*natiahnuté \{factor\}-krát/);
    expect(s('label.stretch')).toMatch(/vzdialenost/);
    expect(s('label.height')).toBe('{altitude}\u00a0km');
  });

  it('the flat-Earth mark: both distances, and why the real flight is longer', () => {
    expect(s('label.flat')).toMatch(/[Gg]uľatá Zem.*\{round\}\u00a0km/);
    expect(s('label.flat')).toMatch(/[Pp]lochá Zem.*\{flat\}\u00a0km/);
    expect(s('note.flat')).toMatch(/dlhš.*lebo.*Zem/);
    expect(s('note.flat')).toContain('{round}\u00a0s');
    expect(s('note.flat')).toContain('{flat}\u00a0s');
    // One sentence.
    expect(s('note.flat').match(/\.(\s|$)/g)).toHaveLength(1);
  });

  it('the car: a ball dropped from the same height falls as long', () => {
    expect(s('note.car')).toContain('{altitude}\u00a0km');
    expect(s('note.car')).toContain('{time}\u00a0s');
    expect(s('note.car')).toMatch(/pad/);
  });

  it('types no distance and no time of a fall: the model computes them', () => {
    const typed = /\b(20\.[26]|68\.[67]|76\.[01]|22\.4)/;
    expect(JSON.stringify(strings())).not.toMatch(typed);
    expect(text(`${PAGE}/main.js`)).not.toMatch(typed);
  });

  it('assumptions and the speed of sound with its source (SIM-004.7, .10)', () => {
    expect(s('assumptions')).toMatch(/guľa/);
    expect(s('assumptions')).toMatch(/bez atmosféry/);
    expect(s('assumptions')).toMatch(/neotáča/);
    expect(s('assumptions')).toContain('{radius}\u00a0km');
    expect(s('assumptions')).toContain('{sound}\u00a0m/s');
    expect(s('assumptions')).toContain('U.S. Standard Atmosphere, 1976');
    // Names the presets the page has, and no button it lacks.
    expect(s('assumptions')).toMatch(/Mach 3 a Mach 10/);
    expect(s('assumptions')).not.toMatch(/Mach [15]\b/);
  });

  it('the requirement gives the period at the surface that its own formula gives', () => {
    const requirement = text('docs/requirements/simulations/sim-004-newton-cannon.md');
    expect(requirement).toMatch(/circular orbit at the surface \| about 84\.3 min/);
  });

  it('the Moon does not need escape speed; an escape path continues', () => {
    expect(s('moon')).toMatch(/Mesiac/);
    expect(s('moon')).toMatch(/únikov/);
    expect(s('escape')).toMatch(/pokračuje/);
    expect(s('label.continues')).toMatch(/pokračuje/);
  });

  it('the hyperbola has a speed the learner can fire (SIM-004.5)', () => {
    expect(s('explain.speeds')).toMatch(/13\u00a0km\/s.*hyperbol/);
  });

  it('both time scales are written as such', () => {
    expect(s('timescale.fall')).toContain('1\u00a0s = {seconds}\u00a0s');
    expect(s('timescale.orbit')).toContain('1\u00a0s = {minutes}\u00a0min');
  });

  it('the idea: an orbit is a fall that keeps missing the ground', () => {
    expect(s('explain.idea')).toMatch(/Newton/);
    expect(s('explain.idea')).toMatch(/pád.*míňa/);
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-004: model page', () => {
  const page = () => text('docs/models/newton-cannon.md');

  it('records the mountain of 2 km, Mach 3 and 10, and the two scales of the close-up', () => {
    expect(page()).toMatch(/[Ll]aunch altitude 2 km/);
    expect(page()).toMatch(/Mach 3.*Mach 10|Mach 10.*Mach 3/s);
    expect(page()).toMatch(/flat Earth/);
    expect(page()).toMatch(/stretched/);
    expect(page()).not.toMatch(/Mach [15]\b[^.]*6125/);
  });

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
    expect(text('docs/models/README.md')).toContain('newton-cannon.md');
  });

  it('cites what was opened', () => {
    for (const cited of [
      '2026-12-04',
      'nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html',
      'ssd.jpl.nasa.gov/astro_par.html',
      'ntrs.nasa.gov/citations/19770009539',
      'nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
    ]) {
      expect(page()).toContain(cited);
    }
  });
});
