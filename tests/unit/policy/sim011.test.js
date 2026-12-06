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
import { RESERVED_PAGES } from '../../../site/lib/ui/reserved-list.js';
import { jupiterSystemAt } from '../../../site/lib/physics/jupiter-moons.js';
import { timeOfDate } from '../../../site/lib/core/calendar.js';
import { shownStrings } from '../../_shared/sentences.js';

const SLUG = 'jupiter-moons';
const PAGE = `site/simulations/${SLUG}`;
const DRAWINGS = 'https://library.si.edu/digital-library/book/sidereusnuncius00gali';
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-011');
const s = (key) => strings()[`sim011.${key}`] ?? '';

describe('policy SIM-011: the page', () => {
  it('exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      expect(findNondeterminism(read(file)), file).toEqual([]);
      expect(findRootAbsoluteUrls(read(file)), file).toEqual([]);
      expect(read(file), file).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('places its labels at fixed offsets', () => {
    expect(text(`${PAGE}/main.js`)).toMatch(/placeFixed\(/);
  });

  it('is no longer reserved and stands on the home page among the simulations', () => {
    expect(RESERVED_PAGES.map((page) => page.slug)).not.toContain(SLUG);
    expect(text('site/index.html')).toContain(`href="simulations/${SLUG}/"`);
  });

  it("links an institution's copy of the drawings and embeds nothing (SIM-011.9)", () => {
    expect(text(`${PAGE}/main.js`)).toContain(DRAWINGS);
    for (const file of listFiles(join(ROOT, PAGE), ['.js', '.html', '.css'])) {
      expect(read(file), file).not.toMatch(/<(img|iframe|video)\b|url\(\s*['"]?https?:/);
    }
  });

  it('names the sources of its numbers and of the history (SIM-011.10)', () => {
    for (const url of [
      DRAWINGS,
      'https://ssd.jpl.nasa.gov/planets/approx_pos.html',
      'https://ssd.jpl.nasa.gov/sats/elem/',
      'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc',
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html',
      'https://ssd.jpl.nasa.gov/horizons/',
      'https://eclipse.gsfc.nasa.gov/SEhelp/deltat2004.html',
    ]) {
      expect(text(`${PAGE}/main.js`)).toContain(url);
    }
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-011: facts the strings must contain', () => {
  it('kind: a scientific simulation on real dates; the drawing of Jupiter an illustration', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/skutočných dátumoch/);
    expect(s('kind')).toMatch(/škvrn.*ilustrácia/);
    expect(s('kind')).toMatch(/nepočíta|nie .*vypočítan/);
  });

  it('scale and orientation near the picture (SIM-011.11), and the assumptions', () => {
    expect(s('scale')).toMatch(/v mierke/);
    expect(s('scale')).toMatch(/zväčšené/);
    expect(s('scale')).toMatch(/východ vľavo/);
    expect(s('assumptions')).toMatch(/kruho/);
    expect(s('assumptions')).toMatch(/polomer/);
    expect(s('assumptions')).toMatch(/[Tt]iene/);
  });

  it('two moons close together could look like one (SIM-011.7)', () => {
    expect(s('telescope.note')).toMatch(/malom ďalekohľade/);
    expect(s('telescope.note')).toMatch(/ako jeden/);
  });

  it('calendar, time standard, time of the night and light time (SIM-011.3, .4, .6)', () => {
    expect(s('partnote.galileo')).toMatch(/gregoriánsk/);
    expect(s('view.notebook')).toContain('17:00 UT');
    expect(s('explain.time')).toMatch(/UT/);
    expect(s('explain.time')).toMatch(/svetlo/);
    expect(s('explain.time')).toMatch(/stred.* Zeme/);
    expect(s('timescale')).toContain('1\u00a0s = {hours}\u00a0h');
  });

  it('names the months of the date control in the nominative', () => {
    expect(s('month.1')).toBe('január');
    expect(s('month.12')).toBe('december');
    expect(Object.keys(strings()).filter((k) => k.startsWith('sim011.month.'))).toHaveLength(12);
  });

  it('the accuracy of 1610 for the months that were measured', () => {
    expect(s('explain.accuracy')).toMatch(/začiatku marca 1610/);
    expect(s('explain.accuracy')).toMatch(/okraji/);
  });

  it('a row of the notebook is said to be drawn at a smaller scale (SIM-011.11)', () => {
    expect(s('view.notebook')).toMatch(/menšej mierke/);
  });

  it('the accuracy, as measured', () => {
    expect(s('explain.accuracy')).toContain('JPL Horizons');
    expect(s('explain.accuracy')).toContain('0.5');
  });

  it('what Galileo saw, concluded and published (SIM-011.10)', () => {
    expect(s('explain.galileo')).toContain('Sidereus nuncius');
    expect(s('explain.galileo')).toMatch(/Benátk/);
    expect(s('explain.galileo')).toContain('1610');
    expect(s('explain.galileo')).toMatch(/Venuša a Merkúr/);
    expect(s('explain.differences')).toMatch(/západu Slnka/);
  });

  it('a record and a comparison for each night from 7 to 15 January', () => {
    for (let day = 7; day <= 15; day++) {
      expect(s(`record.galileo.${day}`), `${day}`).toMatch(/\p{L}/u);
      expect(s(`record.compare.${day}`), `${day}`).toMatch(/\p{L}/u);
    }
    expect(s('record.galileo.9')).toMatch(/zamračen/);
    expect(s('record.galileo.14')).toMatch(/zamračen/);
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(60);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

// What the comparisons say about the computed row must be true of the model at 17:00 UT.
describe('policy SIM-011: the comparisons agree with the computed rows', () => {
  const at = (day) =>
    Object.fromEntries(
      jupiterSystemAt(timeOfDate(1610, 1, day) + 17 * 3600).moons.map((m) => [m.key, m.east]),
    );
  /** The distance of two moons on the picture, radii: east and north together. */
  const apart = (day, a, b) => {
    const { moons } = jupiterSystemAt(timeOfDate(1610, 1, day) + 17 * 3600);
    const [p, q] = [a, b].map((key) => moons.find((m) => m.key === key));
    return Math.hypot(p.east - q.east, p.north - q.north);
  };
  const east = (moons) =>
    Object.keys(moons)
      .filter((k) => moons[k] > 0)
      .sort();

  it('7: Io and Europa close together in the east', () => {
    const m = at(7);
    expect(east(m)).toEqual(['callisto', 'europa', 'io']);
    expect(apart(7, 'io', 'europa')).toBeLessThan(0.35);
  });

  it('says that two moons could look like one only for the pair of 7 January', () => {
    for (let day = 7; day <= 15; day++) {
      const merging = /splyn|jedna hviezdička/.test(s(`record.compare.${day}`));
      expect(merging, `${day}`).toBe(day === 7);
    }
  });

  it('8: three moons west, Callisto far in the east', () => {
    expect(east(at(8))).toEqual(['callisto']);
    expect(at(8).callisto).toBeGreaterThan(20);
  });

  it('10: Io just west of the disc, Europa and Ganymede within a radius in the east', () => {
    const m = at(10);
    expect(m.io).toBeLessThan(-1);
    expect(m.io).toBeGreaterThan(-1.5);
    expect(east(m)).toEqual(['callisto', 'europa', 'ganymede']);
    expect(Math.abs(apart(10, 'europa', 'ganymede') - 1)).toBeLessThan(0.1);
    expect(m.callisto).toBeGreaterThan(m.ganymede + 5);
  });

  it('11: Ganymede and Callisto east, Io and Europa close to the planet in the west', () => {
    const m = at(11);
    expect(east(m)).toEqual(['callisto', 'ganymede']);
    for (const key of ['io', 'europa']) expect(Math.abs(m[key])).toBeLessThan(1.5);
    expect(s('record.compare.11')).toMatch(/nezaznamenal/);
  });

  it('12: Io, Callisto and Ganymede east, Europa west', () => {
    const m = at(12);
    expect(east(m)).toEqual(['callisto', 'ganymede', 'io']);
    // Io and Callisto are more than a radius apart: the page must not call them close to one.
    expect(apart(12, 'io', 'callisto')).toBeGreaterThan(1);
  });

  it('13 and 15: as Galileo describes them', () => {
    expect(east(at(13))).toEqual(['europa']);
    expect(east(at(15))).toEqual([]);
    expect(s('record.compare.15')).toMatch(/tri/);
  });
});

describe('policy SIM-011: documents', () => {
  const doc = () => text('docs/models/jupiter-moons.md');

  it('the model page is complete and has no em dash', () => {
    for (const heading of [
      'Equations',
      'Assumptions',
      'Validity',
      'Limitations',
      'References',
      'Validation',
    ]) {
      expect(doc(), heading).toMatch(new RegExp(`^## .*${heading}`, 'm'));
    }
    expect(findEmDash(doc())).toEqual([]);
    expect(text('docs/models/README.md')).toContain('jupiter-moons.md');
  });

  it('what the contract leaves out is in the backlog', () => {
    expect(text('.planning/BACKLOG.md')).toMatch(/SIM-011[\s\S]{0,300}shadows/i);
  });
});
