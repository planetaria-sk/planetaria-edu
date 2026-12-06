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

const SLUG = 'galaxy-rotation-curves';
const PAGE = `site/simulations/${SLUG}`;
const PAPER = 'https://articles.adsabs.harvard.edu/pdf/1985ApJ...295..305V';
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-012');
const s = (key) => strings()[`sim012.${key}`] ?? '';

describe('policy SIM-012: the page', () => {
  it('exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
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

  it('names the sources of its numbers and of its history (SIM-012.10)', () => {
    for (const url of [
      PAPER,
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
      'https://science.nasa.gov/dark-matter/',
      'https://home.cern/science/physics/dark-matter',
      'https://arxiv.org/abs/1510.06262',
      'https://dlmf.nist.gov/10.32',
      'https://science.nasa.gov/sun/facts/',
    ]) {
      expect(text(`${PAGE}/main.js`)).toContain(url);
    }
  });

  it('shows no measured point: no table of the measurements is in the site', () => {
    for (const file of listFiles(join(ROOT, 'site'), ['.js', '.json'])) {
      expect(read(file), file).not.toMatch(/55\s*,\s*92\s*,\s*110\s*,\s*123/);
    }
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-012: facts the strings must contain', () => {
  it('kind and scale: a model, a schematic galaxy, stars that are an illustration', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/model/);
    expect(s('scale')).toMatch(/schém/);
    expect(s('scale')).toMatch(/nie sú .*skutočné hviezdy/);
    expect(s('scale')).toMatch(/ilustrácia/);
    expect(s('galaxy.note')).toMatch(/[Šš]pirálové ramená.*nekresl/);
    expect(s('assumptions')).toMatch(/disk/);
    expect(s('assumptions')).toMatch(/halo/);
    expect(s('assumptions')).toMatch(/9\.2|30/);
  });

  it('the observed curve is called a published fit, never measurements (SIM-012.5)', () => {
    expect(s('curve.fit')).toMatch(/publikovaný model/);
    expect(s('curve.fit')).toMatch(/preložený/);
    expect(s('legend')).toMatch(/nie sú to namerané body/);
    expect(s('explain.fit')).toContain('1985');
    expect(s('explain.fit')).toMatch(/podmienky/);
  });

  // The mark under the slider is drawn at its middle; an arrow inside the text would point beside it.
  it('marks the documented amount without an arrow in the words', () => {
    expect(s('dark.mark')).not.toMatch(/▲/);
    expect(s('dark.mark')).toMatch(/publikovan/);
  });

  it('who measured, what it shows and what it does not (SIM-012.10)', () => {
    for (const name of ['Freeman', 'Rubin', 'Bosma', 'Begeman', 'van Albada']) {
      expect(s('explain.history'), name).toContain(name);
    }
    expect(s('explain.evidence')).toMatch(/dôkaz/);
    expect(s('explain.evidence')).toMatch(/priamo.*(nezachytil|nepozoroval)/);
    expect(s('explain.unknown')).toMatch(/nevie|nezhodujú|neznám/);
  });

  it('says how much of the mass of the Solar System the Sun holds, as sourced', () => {
    expect(s('solar.note')).toContain('99.8');
  });

  // Only what was read: the sources give the initials, not the first name.
  it('names Freeman as the source does', () => {
    expect(s('explain.history')).toMatch(/K\.\s?C\.\s?Freeman/);
  });

  // The paper allows a heavier disc, only with a halo it calls implausible.
  it('does not call the disc the heaviest the observations allow', () => {
    expect(s('explain.model')).not.toMatch(/najťažší disk, aký pozorovania pripúšťajú/);
    expect(s('explain.model')).toMatch(/vierohodn/);
  });

  it('tells what the circles of the galaxy view are, and which marker is the chosen one', () => {
    expect(s('galaxy.note')).toMatch(/10,\s20\s?a\s30/);
    expect(s('galaxy.note')).toMatch(/krúžk/);
  });

  // The only support read for the other theories is a mention of work of 1983.
  it('speaks of other theories of gravity as proposed, not as present research', () => {
    expect(s('explain.unknown')).not.toMatch(/skúmajú/);
    expect(s('explain.unknown')).toMatch(/1983/);
  });

  it('the documented amount is one of the fits the data allow', () => {
    expect(s('explain.model')).toMatch(/ľahš/);
    expect(s('explain.model')).toMatch(/štvor|4/);
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(50);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-012: documents', () => {
  const doc = () => text('docs/models/galaxy-rotation.md');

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
    expect(text('docs/models/README.md')).toContain('galaxy-rotation.md');
  });

  it('lists the source of the disc formula as opened, with its address and date', () => {
    expect(doc()).toMatch(
      /K\. C\. Freeman[\s\S]{0,300}1970ApJ\.\.\.160\.\.811F,\s+opened\s+2026-12-04/,
    );
    expect(doc()).not.toContain('UNVERIFIED');
  });

  it('states how the model agrees with the measured curve, as the owner accepted it', () => {
    expect(doc()).toMatch(/within\s+the\s+published\s+uncertainties/);
    for (const figure of [/8\.1 km\/s/, /0\.88/, /23\s+of\s+28/, /26\s+within\s+two/, /2\.1/]) {
      expect(doc()).toMatch(figure);
    }
  });

  it('the page is listed in the readme', () => {
    expect(text('README.md').split(SLUG).length).toBeGreaterThanOrEqual(3);
  });

  it('has a heading of its own in the backlog', () => {
    expect(text('.planning/BACKLOG.md')).toMatch(/^## .*E2\.4/m);
  });

  it('what the contract leaves out is in the backlog', () => {
    expect(text('.planning/BACKLOG.md')).toMatch(/SIM-012[\s\S]{0,300}other galaxies/i);
  });
});
