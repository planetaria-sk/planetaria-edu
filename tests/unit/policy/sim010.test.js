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
import { shownStrings } from '../../_shared/sentences.js';

const SLUG = 'mars-retrograde-motion';
const PAGE = `site/simulations/${SLUG}`;
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-010');
const s = (key) => strings()[`sim010.${key}`] ?? '';

describe('policy SIM-010: the page', () => {
  it('exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      expect(findNondeterminism(read(file)), file).toEqual([]);
      expect(findRootAbsoluteUrls(read(file)), file).toEqual([]);
      expect(read(file), file).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('places its labels at fixed offsets: nothing of it uses the choosing of positions', () => {
    const render = ['top-scene', 'sky-scene', 'style'].map(
      (name) => `site/lib/render/retrograde-${name}.js`,
    );
    // `fixed-label.js` re-exports `labels.js`, which since chore c6 holds fixed placement only.
    for (const path of [`${PAGE}/main.js`, ...render]) {
      expect(text(path), path).not.toBe('');
      expect(text(path), path).not.toMatch(/from '[^']*\/labels\.js'/);
    }
    expect(text(`${PAGE}/main.js`)).toMatch(/placeFixed\(/);
  });

  it('keeps the star seed of its address', () => {
    expect(text(`${PAGE}/main.js`)).toMatch(/STAR_SEED = 20261213/);
  });

  it('is no longer reserved and stands on the home page among the simulations', () => {
    expect(RESERVED_PAGES.map((page) => page.slug)).not.toContain(SLUG);
    expect(text('site/index.html')).toContain(`href="simulations/${SLUG}/"`);
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-010: facts the strings must contain', () => {
  it('kind: a scientific simulation on real dates, the stars an illustration', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/skutočných dátumoch/);
    expect(s('kind')).toMatch(/ilustrácia/);
  });

  it('scale: orbits to scale, Sun and planets enlarged, a chart with a stretched axis', () => {
    expect(s('scale')).toMatch(/v mierke/);
    expect(s('scale')).toMatch(/zväčšené/);
    expect(s('skyScale')).toMatch(/mapa smerov, nie fotografia/);
    expect(s('skyScale')).toMatch(/šírky .*3-krát/);
  });

  it('Jupiter and Saturn: enlarged symbols; why the inner planets are not seen', () => {
    expect(s('label.jupiter')).toBe('Jupiter');
    expect(s('label.saturn')).toBe('Saturn');
    expect(s('symbols')).toMatch(/zväčšené/);
    expect(s('symbols')).toMatch(/prstencov je ilustračný/);
    expect(s('innerPlanets')).toMatch(/Merkúr a Venuša/);
    expect(s('innerPlanets')).toMatch(/blízko Slnka/);
    expect(s('accuracy')).toContain('Jupiter do 0.2°');
    expect(s('accuracy')).toContain('Saturn do 0.25°');
    expect(s('accuracy')).not.toMatch(/Merkúr|Venuš/);
  });

  it('accuracy, and the equinox the longitudes are counted from (A5)', () => {
    expect(s('accuracy')).toContain('JPL Horizons');
    expect(s('accuracy')).toContain('0.07°');
    expect(s('accuracy')).toMatch(/jeden deň/);
    expect(s('frame')).toContain('J2000');
  });

  it('the motion in astronomical terms (A8), and the time scale with its unit', () => {
    expect(s('motion.direct')).toBe('priamy pohyb');
    expect(s('motion.retrograde')).toBe('spätný pohyb');
    expect(s('motion.station')).toBe('zastávka');
    expect(s('label.station1')).toBe('1. zastávka');
    expect(s('timescale')).toContain('1 s = {days} d');
  });

  it('why the motion mattered, with the sources (SIM-010.12)', () => {
    expect(s('explain.what')).toMatch(/predbieha/);
    expect(s('explain.geocentric')).toMatch(/epicykl/);
    expect(s('explain.geocentric')).toMatch(/deferent/);
    expect(s('explain.heliocentric')).toMatch(/Kopernik/);
    expect(s('explain.history')).toMatch(/nerozhodla/);
    const main = text(`${PAGE}/main.js`);
    for (const url of [
      'https://courses.ems.psu.edu/astro801/content/l2_p4.html',
      'https://physics.weber.edu/Schroeder/Ua/BeforeCopernicus.html',
      'https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/MarsLineOfSight/mars_sight.html',
    ]) {
      expect(main).toContain(url);
    }
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(40);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-010: documents', () => {
  const doc = () => text('docs/models/geocentric-directions.md');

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
    expect(text('docs/models/README.md')).toContain('geocentric-directions.md');
  });

  it('records the Horizons settings and why published dates differ (A4)', () => {
    for (const setting of [
      "CENTER='500@399'",
      "VEC_CORR='NONE'",
      'REF_PLANE=ECLIPTIC',
      'TIME_TYPE=TDB',
    ]) {
      expect(doc()).toContain(setting);
    }
    expect(doc()).toMatch(/ecliptic longitude/);
    expect(doc()).toMatch(/right\s+ascension/);
    expect(doc()).toContain('J2000');
    expect(doc()).toMatch(/after (the )?(errors|measur)/i);
    expect(doc()).toMatch(/stated accuracy/);
  });

  it('the real star catalogue is in the backlog', () => {
    expect(text('.planning/BACKLOG.md')).toMatch(/SIM-010[\s\S]{0,300}star catalogue/i);
  });
});
