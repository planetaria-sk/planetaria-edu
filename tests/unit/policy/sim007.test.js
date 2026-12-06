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
import { CHECK_STAR, lightCurveExtent } from '../../../site/lib/physics/cepheid.js';
import { BRIGHTNESS } from '../../../site/lib/core/cepheid-state.js';
import { numberFormatter } from '../../../site/lib/core/format.js';
import { shownStrings } from '../../_shared/sentences.js';

const SLUG = 'cepheids-and-distance';
const PAGE = `site/simulations/${SLUG}`;
const SOURCES = [
  'https://arxiv.org/abs/astro-ph/0612465',
  'https://arxiv.org/abs/2301.00229',
  'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=B/gcvs/gcvs_cat',
  'https://arxiv.org/abs/1408.1697',
  'https://arxiv.org/abs/2502.17438',
  'https://science.nasa.gov/missions/hubble/hubble-views-the-star-that-changed-the-universe',
];
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-007');
const s = (key) => strings()[`sim007.${key}`] ?? '';

describe('policy SIM-007: the page', () => {
  it('exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = existsSync(join(ROOT, PAGE))
      ? listFiles(join(ROOT, PAGE), ['.js', '.html', '.css'])
      : [];
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const file of files) {
      expect(findNondeterminism(read(file)), file).toEqual([]);
      expect(findRootAbsoluteUrls(read(file)), file).toEqual([]);
      expect(read(file), file).not.toMatch(/\b(fillText|strokeText)\b/);
      expect(read(file), file).not.toMatch(/<(img|iframe|video)\b|url\(\s*['"]?https?:/);
    }
    expect(text(`${PAGE}/main.js`)).toMatch(/placeFixed\(/);
  });

  it('is no longer reserved and stands on the home page among the simulations', () => {
    expect(RESERVED_PAGES.map((page) => page.slug)).not.toContain(SLUG);
    expect(text('site/index.html')).toContain(`href="simulations/${SLUG}/"`);
  });

  it('names the sources of its numbers and of its history (SIM-007.9)', () => {
    for (const url of SOURCES) expect(text(`${PAGE}/main.js`)).toContain(url);
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-007: facts the strings must contain', () => {
  it('kind, scale and assumptions', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/modelov/);
    expect(s('scale')).toMatch(/nie .*v mierke/);
    expect(s('scale')).toMatch(/rovnakú veľkosť/);
    expect(s('scale')).toMatch(/logaritmick/);
    expect(s('assumptions')).toMatch(/pás(me|mo) V/);
    expect(s('assumptions')).toMatch(/prach/);
    expect(s('assumptions')).toMatch(/jeden tvar/);
  });

  // Amended 2026-12-05 (chore c10): the swing on the screen is exaggerated, the true values are in
  // the table, and the figures of the mapping come from the model through the formatter.
  it('says that the swing on the screen is exaggerated and where the true values are (SIM-007.10)', () => {
    const { formatNumber } = numberFormatter();
    const note = s('sky.note');
    expect(note).toContain('x / (1 + x)');
    expect(note).toContain(`${formatNumber(BRIGHTNESS.half, 0)}. hviezdnej veľkosti`);
    for (const value of [BRIGHTNESS.floor, BRIGHTNESS.span, BRIGHTNESS.gain]) {
      expect(note).toContain(formatNumber(value, 2));
    }
    expect(note).toMatch(/[Oo]brazovka nedokáže/);
    expect(note).toMatch(/prehnan/);
    expect(note).toMatch(/tabuľke/);
    expect(note).not.toMatch(/\{[a-z]+\}/);
  });

  it('speaks of pulsation and says which way the magnitudes run', () => {
    expect(s('explain.heading')).toMatch(/pulzovania/);
    expect(s('explain.faint')).toMatch(/väčšie číslo[^.]*slabš/);
    expect(s('explain.law')).toMatch(/umocnen/);
    expect(s('explain.hubble')).toMatch(/galaxi(a|u|ou)/);
    expect(s('explain.hubble')).not.toMatch(/dvojnásob/);
    expect(s('chart.extrapolated')).toMatch(/približne/);
  });

  it('types no figure of the model differently from the model', () => {
    const { brightest, faintest } = lightCurveExtent();
    expect(s('explain.shape')).toContain(`${(faintest - brightest).toFixed(2)} mag`);
    const extinction = CHECK_STAR.reddening * CHECK_STAR.totalToSelective;
    expect(s('explain.check')).toContain(`${extinction.toFixed(2)} mag`);
  });

  it('why faintness alone says nothing about distance (SIM-007.9)', () => {
    expect(s('explain.faint')).toMatch(/blízko/);
    expect(s('explain.faint')).toMatch(/ďaleko/);
  });

  it('quotes the calibration: band, coefficients, scatter, sample (SIM-007.4)', () => {
    const quoted = s('explain.calibration');
    for (const figure of ['−4.05', '0.02', '2.43', '0.12', '0.10', '3.7', '35.6', '0.4']) {
      expect(quoted, figure).toContain(figure);
    }
    expect(quoted).toMatch(/pásme V/);
    expect(quoted).toContain('2007');
    expect(quoted).toMatch(/desiat/);
    expect(quoted).toMatch(/kovovos/);
    expect(s('explain.extinction')).toMatch(/zanedbáva/);
  });

  // Formulas are words of the page, not code.
  it('writes no formula with an underscore or a caret', () => {
    for (const [key, text] of Object.entries(strings())) {
      expect(text, key).not.toMatch(/[_^]/);
    }
  });

  it('says that one shape of light curve serves every period (SIM-007.3)', () => {
    expect(s('explain.shape')).toContain('U Aql');
    expect(s('explain.shape')).toMatch(/pri každej perióde/);
    expect(s('explain.shape')).toContain('2023');
  });

  it('Leavitt and Hubble (SIM-007.9)', () => {
    for (const fact of ['1912', '25', 'Magellan'])
      expect(s('explain.leavitt'), fact).toContain(fact);
    for (const fact of ['1923', 'Androm', '31.4']) {
      expect(s('explain.hubble'), fact).toContain(fact);
    }
  });

  it('the measured star: its distance by the model is filled in, not written', () => {
    expect(s('explain.check')).toContain('RS Puppis');
    expect(s('explain.check')).toContain('{found}');
    expect(s('explain.check')).toContain('1\u202f910');
    expect(s('explain.check')).toContain('80');
    expect(s('explain.check')).toContain('2014');
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(50);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-007: the map of three places (owner, 2026-12-06)', () => {
  it('names the three places, the Sun and the control that puts B in one of them', () => {
    expect(s('label.observer')).toBe('Slnko');
    expect(s('label.milkyWay')).toBe('Mliečna cesta');
    expect(s('label.smc')).toMatch(/Magellanov/);
    expect(s('label.andromeda')).toMatch(/Androm/);
    expect(s('place.label')).toMatch(/B/);
    for (const place of ['milkyWay', 'smc', 'andromeda']) expect(s(`place.${place}`)).not.toBe('');
  });

  it('states on the picture that the scale is logarithmic and that the galaxies are illustrations', () => {
    expect(s('map.unit')).toMatch(/kpc/);
    expect(s('map.unit')).toMatch(/log/);
    expect(s('space.note')).toMatch(/logaritmick/);
    expect(s('space.note')).toMatch(/ilustráci/);
    expect(s('space.note')).toMatch(/nie fotografie/);
    expect(s('stage.space')).toMatch(/Magellanov/);
  });

  it('puts Leavitts situation in the SMALL Magellanic Cloud, as the history says, not the Large one', () => {
    for (const key of ['label.smc', 'place.smc', 'preset.smc', 'stage.space', 'explain.places']) {
      expect(s(key), key).toMatch(/Malé Magellanovo|Malom Magellanovom/);
      expect(s(key), key).not.toMatch(/Veľk|Large|LMC/);
    }
    expect(s('explain.leavitt')).toMatch(/Malom Magellanovom mračne/);
    expect(s('explain.leavitt')).not.toMatch(/Magellanových mračnách/);
  });

  it('has the new presets and the row of how many times fainter B is', () => {
    expect(s('preset.smc')).toMatch(/Magellanov/);
    expect(s('preset.andromeda')).toMatch(/Androm/);
    expect(s('preset.v1')).toBe('Hubblova hviezda V1');
    expect(s('ratio.fainter')).toMatch(/jasnejšia/);
  });

  it('quotes each distance with its uncertainty as published, and the source of each', () => {
    const places = s('explain.places');
    expect(places).toContain('62.44');
    expect(places).toContain('0.47');
    expect(places).toContain('0.81');
    expect(places).toContain('765');
    expect(places).toContain('28');
    expect(places).toMatch(/8\D?178/);
    expect(places).toContain('13');
    expect(places).toContain('22');
    for (const who of ['Graczyk', 'Riess', 'GRAVITY']) expect(places, who).toContain(who);
    expect(places).toMatch(/ilustráci/);
  });

  it('adds the two or three sentences: Leavitt at one distance, Hubble far outside the Galaxy', () => {
    const leavitt = s('explain.leavitt');
    expect(leavitt).toMatch(/jednej vzdialenosti|rovnako vzdialen/);
    expect(leavitt).toMatch(/preset|nastavenie/i);
    const hubble = s('explain.hubble');
    expect(hubble).toMatch(/mimo|za hranicami/);
    expect(hubble).toMatch(/krát slabšia/);
    expect(hubble).toContain('V1');
    // Two or three sentences were added to the two paragraphs together.
    const count = (text) => text.split(/(?<=[.!?])\s+/).length;
    expect(count(leavitt) + count(hubble)).toBeLessThanOrEqual(7);
  });

  it('lists the sources it opened for the three distances', () => {
    for (const key of ['graczyk', 'riess', 'gravity']) expect(s(`source.${key}`), key).not.toBe('');
  });
});

describe('policy SIM-007: documents', () => {
  const doc = () => text('docs/models/cepheid-distance.md');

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
    expect(text('docs/models/README.md')).toContain('cepheid-distance.md');
  });

  it('states the convention of the phases and the source that settles it', () => {
    const page = text('docs/models/cepheid-distance.md').replace(/\s+/g, ' ');
    for (const part of ['1412.4891', '3.292', '5.910', 'Berdnikov', '(k - 1) pi / 2', '46 %']) {
      expect(page, part).toContain(part);
    }
    expect(page).not.toMatch(/reading of the source made here/);
  });

  it('records that the circular of 1912 was asked for and did not open', () => {
    const page = text('docs/models/cepheid-distance.md').replace(/\s+/g, ' ');
    expect(page).toContain('1912HarCi.173....1L');
    expect(page).toContain('HTTP 202');
  });

  it('keeps the weak points of the pictures in the backlog', () => {
    const backlog = text('.planning/BACKLOG.md').replace(/\s+/g, ' ');
    expect(backlog).toMatch(/narrow windows the chart/);
    expect(backlog).toMatch(/pulsation of the points on the sky/);
    expect(backlog).not.toMatch(/Why: a reading made in this project/);
  });

  it('records the Slovak terms of the page', () => {
    expect(text('docs/models/cepheid-distance.md')).toContain('## Slovak terminology');
  });

  it('lists the sources with the date they were opened', () => {
    for (const name of ['0612465', '2301.00229', '1408.1697', '2502.17438', 'B/gcvs']) {
      expect(doc(), name).toContain(name);
    }
    expect(doc()).toMatch(/opened\s+2026-12-05/);
  });

  it('states how the shape series is read and what it was checked against', () => {
    expect(doc()).toMatch(/sine series/);
    expect(doc()).toMatch(/cosine/);
  });

  it('the page is listed in the readme', () => {
    expect(text('README.md').split(SLUG).length).toBeGreaterThanOrEqual(3);
  });

  it('what the contract leaves out is in the backlog', () => {
    expect(text('.planning/BACKLOG.md')).toMatch(/^## .*E1\.7/m);
    expect(text('.planning/BACKLOG.md')).toMatch(/Leavitt mode/i);
  });
});
