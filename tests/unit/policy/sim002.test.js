import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { existsSync } from 'node:fs';
import {
  ROOT,
  listFiles,
  read,
  findEmDash,
  findNondeterminism,
  findRootAbsoluteUrls,
} from '../_helpers/scan.js';
import { shownStrings } from '../../_shared/sentences.js';

const MODULES = ['lambert', 'two-body', 'launch-windows', 'launch-window-table'];
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-002');
const s = (key) => strings()[`sim002.${key}`] ?? '';

describe('policy SIM-002: modules and page', () => {
  it('the new physics modules exist and hold code', () => {
    for (const name of MODULES) {
      expect(text(`site/lib/physics/${name}.js`).length, name).toBeGreaterThan(200);
    }
  });

  it('the page exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const dir = join(ROOT, 'site/simulations/hohmann-transfer');
    expect(existsSync(dir)).toBe(true);
    const files = listFiles(dir, ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const f of files) {
      expect(findNondeterminism(read(f)), f).toEqual([]);
      expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('the generator script is committed', () => {
    expect(text('scripts/generate-launch-windows.js').length).toBeGreaterThan(200);
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-002: facts the strings must contain', () => {
  it('kind line: a scientific simulation of an idealised flight', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/idealizovan/);
  });

  it('scale statement', () => {
    const scale = s('scale');
    expect(scale).toMatch(/Dráhy .*v mierke/);
    expect(scale).toMatch(/Planéty a loď sú zväčšené/);
    expect(scale).toMatch(/Slnko v skutočnej mierke/);
    expect(scale).toMatch(/žiara .*zväčšená/);
    expect(scale).toMatch(/Pohľad zhora na rovinu obehu Zeme/);
    expect(scale).toMatch(/sklon .*Marsu/);
  });

  it('what a launch window is and why it recurs about every 26 months', () => {
    expect(s('window.what')).toMatch(/[Šš]tartovacie okno/);
    expect(s('window.what')).toMatch(/26\u00a0mesiacov/);
  });

  it('how low-energy is measured and where the limit lies (SIM-002.12)', () => {
    const note = s('window.limit');
    expect(note).toMatch(/voči Zemi/);
    expect(note).toMatch(/voči Marsu/);
    expect(note).toMatch(/\{limit\}\u00a0km\/s/);
    expect(note).not.toMatch(/\d/); // the number comes from the model
  });

  it('the idealised statement (SIM-002.11)', () => {
    const note = s('idealised');
    expect(note).toMatch(/gravitáci/);
    expect(note).toMatch(/motor/);
    expect(note).toMatch(/[Ss]kutočné lety/);
    expect(note).toMatch(/posádk/);
    expect(note).toMatch(/energ/);
  });

  // A9
  it('the windows are wider than one mission launch period, and how the limit was set', () => {
    const note = s('window.wider');
    expect(note).toMatch(/širšie/);
    expect(note).toMatch(/raket/);
    expect(note).toMatch(/miest\p{L}* pristátia/u);
    expect(note).toMatch(/príletu/);
    expect(note).toMatch(/Hranic/);
  });

  it('time scales, each value kept with its unit (A7)', () => {
    expect(s('timescale.orbital')).toContain('1\u00a0s = {days}\u00a0d');
    expect(s('timescale.waiting')).toContain('1\u00a0s = {days}\u00a0d');
    expect(s('timescale.orbital')).toMatch(/let/i);
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-002: model pages', () => {
  const page = (name) => text(`docs/models/${name}.md`);
  const HEADINGS = [
    'Equations',
    'Assumptions',
    'Validity',
    'Limitations',
    'References',
    'Validation',
  ];

  it.each(['lambert-transfer', 'launch-windows'])('%s is complete and has no em dash', (name) => {
    for (const heading of HEADINGS) {
      expect(page(name), heading).toMatch(new RegExp(`^## .*${heading}`, 'm'));
    }
    expect(findEmDash(page(name))).toEqual([]);
  });

  it('the Lambert page cites the example as an online reference (A1)', () => {
    const doc = page('lambert-transfer');
    expect(doc).toContain('http://www.braeunig.us/space/problem.htm');
    expect(doc).toMatch(/online\s+reference, not a textbook/);
    expect(doc).toMatch(/handbook[\s\S]{0,200}stronger/i);
    expect(doc).toContain('2026-12-03');
  });

  it('the window page states the calibration, the checks and the findings (A3, A9, A10)', () => {
    const doc = page('launch-windows');
    expect(doc).toContain('7.7 km/s');
    expect(doc).toMatch(/calibrat/i);
    expect(doc).toMatch(/independent/i);
    expect(doc).toMatch(/wider than/i);
    expect(doc).toContain('3.03');
    // A17: why a ship in front of the Sun counts as disrupted too.
    expect(doc.replace(/\s+/g, ' ')).toMatch(/antenna points at the Sun either way/i);
    expect(doc).toMatch(/after (the )?prototype/i);
  });

  it('the models index lists both', () => {
    expect(text('docs/models/README.md')).toContain('lambert-transfer.md');
    expect(text('docs/models/README.md')).toContain('launch-windows.md');
  });
});
