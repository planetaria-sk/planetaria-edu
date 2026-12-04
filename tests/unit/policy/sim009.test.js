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

const SLUG = 'geocentric-heliocentric';
const PAGE = `site/simulations/${SLUG}`;
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const strings = () => JSON.parse(text('site/locales/sk/sim-009.json') || '{}');
const s = (key) => strings()[`sim009.${key}`] ?? '';

describe('policy SIM-009: the page', () => {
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
    const render = [
      ...['orbit-scene', 'sky-scene', 'style', 'venus-scene'].map((name) => `models-${name}`),
      'venus-telescope',
    ].map((name) => `site/lib/render/${name}.js`);
    for (const path of [`${PAGE}/main.js`, ...render]) {
      expect(text(path), path).not.toBe('');
      expect(text(path), path).not.toMatch(/from '[^']*\/labels\.js'/);
    }
    expect(text(`${PAGE}/main.js`)).toMatch(/placeFixed\(/);
  });

  // i18n standard, rule 2: sentences are never assembled from translated fragments in code.
  it('names its pictures with whole strings of the locale', () => {
    expect(s('aria.picture')).toBe('{view}: {picture}');
    expect(s('aria.strip')).toBe('{view}: fázy počas jedného cyklu, {days}');
    expect(text(`${PAGE}/main.js`)).not.toMatch(/\}: \$\{/);
  });

  it('keeps the star seed of its address', () => {
    expect(text(`${PAGE}/main.js`)).toMatch(/STAR_SEED = 20261210/);
  });

  it('is no longer reserved and stands on the home page among the simulations', () => {
    expect(RESERVED_PAGES.map((page) => page.slug)).not.toContain(SLUG);
    expect(text('site/index.html')).toContain(`href="simulations/${SLUG}/"`);
    expect(text('site/locales/sk/landing.json')).toContain('"landing.link.sim009"');
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-009: facts the strings of the Mars scene must contain', () => {
  it('kind: a scientific simulation of two simplified models, not a reconstruction', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia dvoch zjednodušených modelov/);
    expect(s('kind')).toMatch(/Nie je to rekonštrukcia/);
    expect(s('kind')).toMatch(/Ptolemaia/);
    expect(s('kind')).toMatch(/ilustrácia/);
  });

  it('scale and simplifications near the picture (SIM-009.8)', () => {
    expect(s('scale.mars')).toMatch(/kruhové, v jednej rovine/);
    expect(s('scale.mars')).toMatch(/rovnomerný/);
    expect(s('scale.mars')).toMatch(/v mierke/);
    expect(s('scale.mars')).toMatch(/zväčšené/);
    expect(s('scale.mars')).toMatch(/mapa smerov, nie fotografia/);
    expect(s('ellipses')).toMatch(/elipsy/);
    expect(s('sky.note')).toMatch(/výška znamená čas/);
  });

  it('the motion in astronomical terms (A5), and the time scale with its unit', () => {
    expect(s('motion.direct')).toBe('priamy pohyb');
    expect(s('motion.retrograde')).toBe('spätný pohyb');
    expect(s('motion.station')).toBe('zastávka');
    expect(s('timescale')).toContain('1\u00a0s = {days}\u00a0d');
  });

  // A26: the heading promises only what the paragraphs of its scene say.
  it('heads the explanation of each scene', () => {
    expect(s('explain.heading')).toBe('Čo vysvetlí slučku');
    expect(s('explain.headingVenus')).toBe('Čo ukazujú fázy Venuše');
  });

  it('claims no more than SIM-009.9, with the sources', () => {
    expect(s('explain.geocentric')).toMatch(/epicykel/);
    expect(s('explain.geocentric')).toMatch(/deferent/);
    expect(s('explain.geocentric')).toMatch(/ďalšie úpravy/);
    expect(s('explain.copernicus')).toMatch(/Slnko do stredu, ale dráhy nechal kruhové/);
    expect(s('explain.same')).toMatch(/rovnaký smer/);
    expect(s('explain.same')).toMatch(/naozaj pohybuje/);
    const main = text(`${PAGE}/main.js`);
    for (const url of [
      'https://physics.weber.edu/Schroeder/Ua/BeforeCopernicus.html',
      'https://courses.ems.psu.edu/astro801/content/l2_p4.html',
      'https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/MarsLineOfSight/mars_sight.html',
    ]) {
      expect(main).toContain(url);
    }
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-009: facts the strings of the Venus scene must contain', () => {
  it('scale honesty near the picture (SIM-009.19)', () => {
    expect(s('scale.venus')).toMatch(/kruhové, v jednej rovine/);
    expect(s('scale.venus')).toMatch(/zväčšené/);
    expect(s('scale.venus')).toMatch(/oveľa väčšie, než sa javia, v jednej spoločnej mierke/);
    expect(s('strip.note')).toMatch(/jednu veľkosť/);
    expect(s('venus.orientation')).toMatch(/Sever je hore, východ vľavo/);
    expect(s('venus.reflect')).toMatch(/odráža/);
    expect(s('venus.glare')).toMatch(/model/);
  });

  it('one value of apparent size, and what the deferent decides (SIM-009.14, .15)', () => {
    expect(s('panel.size')).toBe('Zdanlivá veľkosť');
    expect(s('venus.sizeNote')).toMatch(/rovnako/);
    expect(s('venus.sizeNote')).toMatch(/vo fázach/);
    expect(s('venus.deferent')).toMatch(/polovicu polomeru/);
    expect(s('venus.deferent')).toMatch(/nikdy neprekročí polovicu/);
  });

  it('claims about the observation no more than SIM-009.17 and .18', () => {
    expect(s('observed.phases')).toMatch(/1610/);
    expect(s('observed.letter')).toMatch(/1611/);
    expect(s('explain.settled')).toMatch(/vyvrátilo Ptolemaiovo usporiadanie Venuše/);
    expect(s('explain.settled')).toMatch(/nedokázalo, že sa Zem pohybuje/);
    expect(s('explain.settled')).toMatch(/Tycha Braheho/);
    const main = text(`${PAGE}/main.js`);
    for (const host of ['museogalileo.it', 'imss.fi.it', 'physics.unlv.edu', 'mhs.ox.ac.uk']) {
      expect(main).toContain(host);
    }
    expect(text(`${PAGE}/main.js`)).toContain('exhibits.lib.lehigh.edu');
  });
});

// A24: each description agrees with what its page shows, opened 2026-12-04. No institution or
// author is named that the page itself does not show.
describe('policy SIM-009: descriptions of the sources', () => {
  it.each([
    ['weberState', /^Daniel V\. Schroeder, Understanding Astronomy: .*pred Kopernikom/],
    [
      'pennState',
      /^Penn State University, .*ASTRO 801 \(Christopher Palma\): heliocentrický model/,
    ],
    ['virginia', /^Line of Sight from Earth to Mars /],
    ['museo', /^Museo Galileo: fázy Venuše/],
    ['imss', /^Museo Galileo, Florencia: .*fázy Venuše .*prešmyčk/],
    ['unlv', /^David Jeffery: fázy Venuše .*Ptolemaiovej a Kopernikovej/],
    ['oxford', /^Images of Tycho Brahe, obrázok 44: Tychonova sústava/],
  ])('%s', (key, shown) => {
    expect(s(`source.${key}`)).toMatch(shown);
    expect(s(`source.${key}`)).toMatch(/, po anglicky$/);
  });
});

describe('policy SIM-009: documents', () => {
  const doc = () => text('docs/models/circular-models.md');

  it('the model page is complete, cites the real values and has no em dash', () => {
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
    expect(doc()).toContain('geocentric-directions.md');
    expect(doc()).toContain('JPL Horizons');
    expect(findEmDash(doc())).toEqual([]);
    expect(text('docs/models/README.md')).toContain('circular-models.md');
  });
});
