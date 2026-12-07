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
const strings = () => shownStrings('sim-022');
const s = (key) => strings()[`sim022.${key}`] ?? '';
const PAGE = 'site/simulations/cosmic-distance-ladder';

describe('policy SIM-022: page', () => {
  it('reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const f of [
      ...files,
      join(ROOT, 'site/lib/render/ladder-scene.js'),
      join(ROOT, 'site/lib/core/ladder-state.js'),
      join(ROOT, 'site/lib/physics/ladder.js'),
      join(ROOT, 'site/lib/physics/ladder-data.js'),
    ]) {
      expect(findNondeterminism(read(f)), f).toEqual([]);
      expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('is off the reserved list, linked from the home page and previewed in the README', () => {
    expect(text('site/lib/ui/reserved-list.js')).not.toContain("page('cosmic-distance-ladder'");
    expect(text('site/index.html')).toContain('href="simulations/cosmic-distance-ladder/"');
    expect(JSON.parse(text('site/locales/sk/landing.json'))['landing.link.sim022']).toBe(
      'Rebrík kozmických vzdialeností',
    );
    expect(text('README.md')).toContain(
      'http://127.0.0.1:4174/sub/path/site/simulations/cosmic-distance-ladder/',
    );
  });

  it('has its model page, indexed', () => {
    expect(text('docs/models/cosmic-distance-ladder.md')).toContain('Validation');
    expect(text('docs/models/README.md')).toContain('cosmic-distance-ladder.md');
  });

  it('no string holds an em dash', () => {
    expect(findEmDash(text('site/locales/sk/sim-022.json'))).toEqual([]);
    expect(findEmDash(text('docs/models/cosmic-distance-ladder.md'))).toEqual([]);
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-022: facts the strings must contain', () => {
  it('is titled as approved, with the two views and the reserved page named as the owner chose', () => {
    expect(s('title')).toBe('Rebrík kozmických vzdialeností');
    expect([s('view.ladder'), s('view.where')]).toEqual(['Rebrík', 'Kde ten objekt naozaj je']);
    expect(
      JSON.parse(text('site/locales/sk/reserved.json'))['reserved.crisis-in-cosmology.title'],
    ).toBe('Kríza v kozmológii');
  });

  it('says what kind of content it is', () => {
    expect(s('kind')).toMatch(/vysvetľujúca/i);
    expect(s('kind')).toMatch(/vypočítan/);
    expect(s('axis.note')).toMatch(/logaritmick/);
  });

  it('says that independent errors add as squares, that a shared error is carried whole, and which starting values are examples', () => {
    expect(s('sliders.rule')).toMatch(/druhé mocniny/);
    expect(s('explain.shared')).toMatch(/sa prenáša nahor celá/);
    expect(s('sliders.starts')).toMatch(/príklady/);
  });

  it('says the reach of a method is where it is used, not a sharp limit', () => {
    expect(s('explain.limits')).toMatch(/nie ostrá hranica/);
  });

  it('the crisis paragraph states both rates, says they disagree and claims no cause', () => {
    expect(s('crisis.text')).toMatch(/nezhodujú/);
    expect(s('crisis.text')).toMatch(/Príčina nie je známa/);
    expect(s('crisis.text')).toMatch(/nič viac/);
    expect(s('crisis.text')).toMatch(/73[.,]04.*67[.,]4/);
  });

  it('the old three steps and the horizontal ladder are gone from the page and its strings', () => {
    for (const key of Object.keys(strings())) {
      expect(key, key).not.toMatch(/^sim022\.(step|marks|arrow|closing)\./);
    }
    const page = text(`${PAGE}/main.js`) + text(`${PAGE}/index.html`);
    expect(page).not.toMatch(/step-(ladder|rungs|errors)|chooseObject|object-select/);
  });
});
