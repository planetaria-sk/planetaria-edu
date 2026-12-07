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
  it('is titled as approved', () => {
    expect(s('title')).toBe('Rebrík kozmických vzdialeností');
  });

  it('says what kind of content it is and what is not to scale', () => {
    expect(s('kind')).toMatch(/vysvetľujúca/i);
    expect(s('kind')).toMatch(/vypočítan/);
    expect(s('scale')).toMatch(/logaritmick/);
    expect(s('scale')).toMatch(/nie ostré hranice/);
    expect(s('scale')).toMatch(/nie kresby v mierke/);
  });

  it('says near the sliders that independent errors add as squares', () => {
    expect(s('sliders.hint')).toMatch(/druhé mocniny/);
  });

  it('says below that a shared error is carried whole, and which starting values are examples', () => {
    expect(s('explain.shared')).toMatch(/prenáša sa nahor celá/);
    expect(s('explain.start')).toMatch(/príklad/);
    // One line near the sliders, since the figures there look like published ones.
    expect(s('sliders.starts')).toMatch(/príklady/);
    expect(s('sliders.starts').length).toBeLessThan(90);
  });

  it('the page has three steps, with the names the owner chose', () => {
    expect([s('step.ladder'), s('step.rungs'), s('step.errors')]).toEqual([
      'Rebrík',
      'Priečky',
      'Chyby',
    ]);
  });

  it('the sentence on the marks of the instruments is its own, for the step of the rungs', () => {
    expect(s('marks')).toMatch(/Hipparcos/);
  });

  it('closes with both rates, and claims no cause', () => {
    expect(s('closing.statement')).toMatch(/nezhodujú/);
    expect(s('closing.statement')).toMatch(/Príčina nie je známa/);
    expect(s('closing.statement')).toMatch(/nič viac/);
    expect(s('explain.sources')).toMatch(/osem percent/);
  });

  it('names the link of radar to parallax: one astronomical unit', () => {
    expect(s('arrow')).toBe('základňa paralaxy: 1 au'.replace(' ', ' '));
  });
});
