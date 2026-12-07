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
import { DAY_STEPS } from '../../../site/lib/core/day-view.js';

const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const strings = JSON.parse(text('site/locales/sk/sim-014.json') || '{}');
const s = (key) => strings[`sim014.${key}`] ?? '';

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-014, revision 3, part 1: facts the strings must contain', () => {
  it('the kind of content: computed angles, composed picture, illustrated landscape', () => {
    expect(s('kind')).toMatch(/vypočítané/);
    expect(s('kind')).toMatch(/Obrázok so štyrmi Mesiacmi je zložený/);
    expect(s('kind')).toMatch(/ilustrácia/);
    expect(s('composed')).toMatch(/Zložený obrázok/);
  });

  it('what is enlarged, and the assumptions', () => {
    expect(s('scale')).toMatch(/nakreslené oveľa väčšie/);
    expect(s('enlarged')).toContain('{factor}');
    expect(s('assumptions')).toMatch(/ekliptike/);
    expect(s('assumptions')).toMatch(/ovzduš/);
    expect(s('assumptions')).toMatch(/schematické/);
  });

  it('a button, a title and a text for every step', () => {
    for (const step of DAY_STEPS) {
      for (const part of ['button', 'title', 'text']) {
        expect(s(`step.${step}.${part}`), `${step} ${part}`).not.toBe('');
      }
    }
  });

  it('names the four units and the phases as the owner approved them', () => {
    expect(s('panel.mas')).toMatch(/milisekundy/);
    expect([0, 1, 2, 3, 4].map((i) => s(`phase.${i}`))).toEqual([
      'nov',
      'dorastajúci kosáčik',
      'prvá štvrť',
      'dorastajúci Mesiac',
      'spln',
    ]);
  });

  it('shows no measured value as a typed number: every number is a placeholder', () => {
    for (const key of ['time', 'enlarged', 'phase.age.0', 'mark.front']) {
      expect(s(key), key).toMatch(/\{\w+\}/);
    }
  });

  it('ends with a link to the parallax page, as a normal link, and has no em dash', () => {
    expect(s('title')).toBe('Uhly na oblohe');
    expect(s('parallax.link')).toBe('Paralaxa hviezd');
    expect(findEmDash(text('site/locales/sk/sim-014.json'))).toEqual([]);
    expect(text('site/simulations/angles-on-the-sky/index.html')).toContain(
      'href="../stellar-parallax/"',
    );
  });
});

describe('policy SIM-014: page, data and model page', () => {
  const PAGE = 'site/simulations/angles-on-the-sky';

  it('reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const f of files) {
      expect(findNondeterminism(read(f)), f).toEqual([]);
      expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('is not on the reserved list, and the README preview lists it', () => {
    expect(text('site/lib/ui/reserved-list.js')).not.toContain('angles-on-the-sky');
    const readme = text('README.md');
    expect(readme).toContain('http://127.0.0.1:4173/site/simulations/angles-on-the-sky/');
    expect(readme).toContain('http://127.0.0.1:4174/sub/path/site/simulations/angles-on-the-sky/');
  });

  it('keeps one catalogue, the HYG extract, with its registry record and licence', () => {
    expect(existsSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'))).toBe(true);
    expect(existsSync(join(ROOT, 'site/assets/data/hipparcos-bright.json'))).toBe(false);
    expect(existsSync(join(ROOT, 'assets/registry/esa-hipparcos-bright.json'))).toBe(false);
    const record = text('assets/registry/hyg-bright-extract.json');
    expect(record).toContain('CC BY-SA 4.0');
    expect(record).toContain('5ca9431ff364c8002a4a3efa91b2b9296746aea1543374db4cb6b4fab049d601');
    expect(text('assets/registry/README.md')).toContain('hyg-bright-extract.json');
  });

  it('the model page says what is neglected, cites what was opened and is indexed', () => {
    const page = text('docs/models/sky-angles.md');
    for (const heading of ['Equations', 'Assumptions', 'Validation', 'Slovak terminology']) {
      expect(page, heading).toMatch(new RegExp(`^## .*${heading}`, 'm'));
    }
    expect(page).toMatch(/tilt of the Moon's orbit to the ecliptic is neglected/);
    for (const cited of ['HYG', 'CC BY-SA 4.0', 'faq/GAST', 'orthographic', 'synodic']) {
      expect(page, cited).toContain(cited);
    }
    expect(findEmDash(page)).toEqual([]);
    expect(text('docs/models/README.md')).toContain('sky-angles.md');
  });
});
