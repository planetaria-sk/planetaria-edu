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
import { SYSTEMS } from '../../../site/lib/physics/transit-systems.js';
import { shownStrings } from '../../_shared/sentences.js';

const SLUG = 'planetary-transits';
const PAGE = `site/simulations/${SLUG}`;
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-005');
const s = (key) => strings()[`sim005.${key}`] ?? '';
const doc005 = () => text('docs/models/planetary-transits.md');

describe('policy SIM-005: the page', () => {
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

  it('names the sources of its numbers (SIM-005.2)', () => {
    for (const url of [
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/',
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html',
      'https://arxiv.org/abs/1510.07674',
      'https://exoplanetarchive.ipac.caltech.edu/',
      'https://arxiv.org/abs/0801.1841',
      'https://arxiv.org/abs/2210.14901',
      'https://pmc.ncbi.nlm.nih.gov/articles/PMC4156715',
      'https://science.nasa.gov/exoplanets/super-earth/',
      'https://science.nasa.gov/exoplanet-catalog/gj-1214-b/',
    ]) {
      expect(text(`${PAGE}/main.js`)).toContain(url);
    }
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-005: facts the strings must contain', () => {
  it('names every system, its star, its planet and its note', () => {
    for (const { id, moon } of SYSTEMS) {
      for (const part of ['option', 'star', 'planet', 'note']) {
        expect(s(`${part}.${id}`), `${part}.${id}`).toMatch(/\p{L}/u);
      }
      if (moon) expect(s(`moon.${id}`)).toMatch(/mesiac/i);
    }
  });

  it('says its kind, what is to scale and what it assumes (SIM-005.9)', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/prekryt/);
    expect(s('scale')).toMatch(/mierke/);
    expect(s('scale')).toMatch(/[Vv]zdialenosť planéty od hviezdy sa nekreslí/);
    expect(s('assumptions')).toMatch(/okrajov/);
    expect(s('assumptions')).toMatch(/stred/);
  });

  it('explains ppm and the logarithmic axis (SIM-005.4, .5)', () => {
    expect(s('panel.note')).toMatch(/ppm/);
    expect(s('panel.note')).toMatch(/milión/);
    expect(s('panel.note')).toContain('0.01');
    expect(s('curve.axis.common')).toMatch(/logaritmick/);
    expect(s('curve.axis.common')).toMatch(/desaťnásob/);
    expect(s('curve.axis.enlarged')).toMatch(/[Zz]väčšen/);
    expect(s('curve.axis.enlarged')).toMatch(/lineárn/);
  });

  // The Moon's own step shows on the common axis; what it adds to the Earth's dip hardly does.
  it('claims no more of the marks of the Moon than the picture shows', () => {
    expect(s('explain.marks')).toMatch(/schodík samotného Mesiaca/);
    expect(s('explain.marks')).toMatch(/prídavok/);
  });

  it('states where the logarithmic axis ends', () => {
    expect(s('curve.axis.common')).toContain('0.0001\u00a0%');
    expect(s('curve.axis.common')).not.toMatch(/každá čiara nadol/);
  });

  it('states every chosen value on the page (SIM-005.7)', () => {
    for (const value of ['26.7°', '15', '80', '5\u00a0%', '50', '30°', '60']) {
      expect(s('explain.chosen'), value).toContain(value);
    }
    expect(s('explain.chosen')).toMatch(/nie (sú )?merania/);
  });

  it('marks the chosen values of the rings and the models (SIM-005.7)', () => {
    for (const id of ['saturn', 'saturn-rings']) {
      expect(s(`note.${id}`)).toMatch(/zvolen/);
      expect(s(`note.${id}`)).toMatch(/nie (sú )?merania/);
      expect(s(`note.${id}`)).toContain('26.7');
    }
    for (const id of ['model-moon', 'model-ring']) {
      expect(s(`option.${id}`)).toMatch(/nie je skutočn/);
      expect(s(`note.${id}`)).toMatch(/nie skutočný objekt/);
    }
  });

  // Owner, 2026-12-05: the label of the planet's own NASA page, and no claim beyond the class.
  it('labels GJ 1214 b as its NASA page does, in a group worded as the requirement', () => {
    expect(s('option.gj-1214-b')).toMatch(/podobná Neptúnu/);
    expect(s('option.gj-1214-b')).not.toMatch(/mini-Neptún/);
    expect(s('group.exo')).toMatch(/super-Zem alebo mini-Neptún/);
    expect(s('note.gj-1214-b')).toMatch(/NASA/);
    expect(s('note.gj-1214-b')).toMatch(/podobn\p{L}+ Neptúnu/u);
    expect(s('note.gj-1214-b')).toContain('2024');
    expect(s('note.gj-1214-b')).toMatch(/super-Zemí alebo mini-Neptúnov/);
    expect(s('note.gj-1214-b')).toMatch(/NASA Exoplanet Archive/);
  });

  // Owner, 2026-12-05: the planet carries the class its paper gives it, and only that.
  it('calls TOI-1075 b a super-Earth, as its paper does, and rocky only as it words it', () => {
    expect(s('option.toi-1075-b')).toBe('TOI-1075 b - super-Zem');
    expect(s('group.exo')).toMatch(/hmotná kamenná super-Zem/);
    // "the most massive and densest super-Earth with 1.6 to 2 Earth radii discovered to date";
    // the sentence stands under the module, where it takes no height from the controls.
    expect(s('explain.massive')).toContain('TOI-1075 b');
    expect(s('explain.massive')).toMatch(/najhmotnejšia a najhustejšia/);
    expect(s('explain.massive')).toContain('1.6');
    expect(s('explain.massive')).toMatch(/dovtedy/);
    expect(s('explain.massive')).toContain('2023');
    expect(s('note.toi-1075-b')).toMatch(/super-Zem/);
    // "consistent with a predominantly rocky, Earth-like composition"
    expect(s('note.toi-1075-b')).toMatch(/v súlade s prevažne kamenn/);
    expect(s('note.toi-1075-b')).toContain('2023');
  });

  it('uses no informal class name, on the page or in the requirement', () => {
    const informal = /mega[- ]?(zem|earth)/i;
    expect(Object.values(strings()).filter((v) => informal.test(v))).toEqual([]);
    const requirement = text('docs/requirements/simulations/sim-005-planetary-transits.md');
    expect(requirement).not.toMatch(informal);
    expect(requirement).toMatch(/one massive\s+rocky super-Earth/);
    expect(doc005()).not.toMatch(informal);
  });

  it('labels the duration as computed and gives the published figures (SIM-005.12)', () => {
    expect(s('panel.duration')).toMatch(/vypočítan/);
    expect(s('explain.duration')).toContain('84');
    expect(s('explain.duration')).toContain('13');
    expect(s('explain.duration')).toContain('2014');
  });

  it('groups the digits of long numbers as the number format does', () => {
    expect(Object.values(strings()).filter((v) => /\d \d{3}/.test(v))).toEqual([]);
    expect(s('note.earth-moon')).toContain('384 400');
  });

  it('has no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(80);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-005: documents', () => {
  const doc = () => text('docs/models/planetary-transits.md');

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
    expect(text('docs/models/README.md')).toContain('planetary-transits.md');
  });

  it('the page is listed in the readme, and in the changelog', () => {
    expect(text('README.md').split(SLUG).length).toBeGreaterThanOrEqual(3);
    expect(text('CHANGELOG.md')).toMatch(/SIM-005/);
  });

  it('what the contract leaves out is in the backlog', () => {
    expect(text('.planning/BACKLOG.md')).toMatch(/^## .*E1\.6/m);
    expect(text('.planning/BACKLOG.md')).toMatch(/limb darkening/i);
  });
});
