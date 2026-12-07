import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, findEmDash } from '../_helpers/scan.js';
import { RESERVED_PAGES } from '../../../site/lib/ui/reserved-list.js';

// The addresses of all simulations are permanent (chore c2, approved by the owner 2026-12-03):
// a directory is never renamed or removed. The reserved ones are listed in the order the home
// page shows them, with their approved titles; chore c3 added the page on the motion of Mars.
// Epic E1.3 published the page on Supernova Refsdal, epic E1.4 the page on Kepler's second law,
// epic E2.7 the one on the motion of Mars; epic E2.8 added the address on image cut-outs
// (approved by the owner 2026-12-04) and published it. Epic E2.9 reserved the one on transits in
// a star field (approved by the owner 2026-12-04, with its title and description). Epic E2.2
// published the page on the two models. Epic E2.3 published the page on Jupiter's moons, and
// epic E2.4 the page on galaxy rotation curves. Epic E1.5 published the one on Newton's cannon,
// epic E2.1 the one on the gravitational lens, epic E2.9 the page on transits in a star field,
// epic E1.6 the one on planetary transits and epic E1.7 the one on Cepheids. Epic E2.6 published
// the page on stellar parallax (address approved by the owner 2026-12-05) and reserved the one on
// angles on the sky, with its title (approved by the owner 2026-12-05).
// Epic E2.5 published the page on angles on the sky. Epic M2-10 (SIM-022) reserved the address on
// the crisis in cosmology, with its title (approved by the owner 2026-12-07).
const WITH_SKY = [
  'earth-mars-communication',
  'hohmann-transfer',
  'kepler-second-law',
  'newton-cannon',
  'supernova-refsdal',
  'gravitational-lens',
  'geocentric-heliocentric',
  'mars-retrograde-motion',
  'stellar-parallax',
];
// The page on image cut-outs and the page on transits in a star field show a real picture: they
// have no drawn sky and so no seed of one. The page on Jupiter's moons has none either: a drawn
// star beside the planet would pass for a moon. The page on rotation curves draws the stars of
// its galaxy, not a star field behind the scene. The picture of the page on planetary transits
// is the star itself, and the sky of the page on Cepheids holds the two model stars alone. The
// page on angles shows catalogue stars on its charts, and draws no star field of a seed.
const PUBLISHED = [
  ...WITH_SKY,
  'image-cutouts',
  'jupiter-moons',
  'galaxy-rotation-curves',
  'planetary-transits',
  'star-field-transits',
  'cepheids-and-distance',
  'angles-on-the-sky',
  'cosmic-distance-ladder',
];
/** @type {[string, string][]} The reserved addresses with their approved titles. */
const RESERVED = [['crisis-in-cosmology', 'Kríza v kozmológii']];
const SLUGS = RESERVED.map(([slug]) => slug);

const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const strings = (name) => JSON.parse(text(`site/locales/sk/${name}.json`) || '{}');
const description = (slug) => strings('reserved')[`reserved.${slug}.description`] ?? '';

describe('policy: the addresses of the simulations', () => {
  it('site/simulations/ holds exactly the published directories and the reserved ones, each with a page', () => {
    const found = readdirSync(join(ROOT, 'site/simulations')).sort();
    expect(found).toEqual([...PUBLISHED, ...SLUGS].sort());
    for (const slug of found) {
      expect(text(`site/simulations/${slug}/index.html`), slug).not.toBe('');
    }
  });
});

describe('policy: the list of reserved pages', () => {
  it('has the listed addresses in the order of the home page', () => {
    expect(RESERVED_PAGES.map((page) => page.slug)).toEqual(SLUGS);
  });

  it('gives every page its own sky, also unlike the published ones', () => {
    const published = WITH_SKY.map((slug) =>
      Number(text(`site/simulations/${slug}/main.js`).match(/STAR_SEED = (\d+)/)?.[1]),
    );
    expect(published.every(Number.isInteger)).toBe(true);
    const seeds = RESERVED_PAGES.map((page) => page.seed);
    expect(seeds).toHaveLength(RESERVED.length);
    expect(seeds.every(Number.isInteger)).toBe(true);
    expect(new Set([...seeds, ...published]).size).toBe(RESERVED.length + WITH_SKY.length);
  });

  it('keeps strings for the reserved pages only', () => {
    const named = Object.keys(strings('reserved'))
      .map((key) => key.match(/^reserved\.(.+)\.(title|description)$/)?.[1])
      .filter(Boolean);
    expect([...new Set(named)].sort()).toEqual([...SLUGS].sort());
  });

  it('every listed page has every string it names', () => {
    for (const { slug, titleKey, descriptionKey } of RESERVED_PAGES) {
      expect(titleKey).toBe(`reserved.${slug}.title`);
      expect(descriptionKey).toBe(`reserved.${slug}.description`);
      for (const key of [titleKey, descriptionKey]) {
        expect(strings('reserved')[key], key).toMatch(/\p{L}/u);
      }
    }
  });
});

describe('policy: the approved copy', () => {
  it('every reserved page is titled as approved', () => {
    for (const [slug, title] of RESERVED) {
      expect(strings('reserved')[`reserved.${slug}.title`]).toBe(title);
    }
  });

  const ONE_SENTENCE = [];

  it('every description: its sentences, no digit, no em dash, addressing nobody', () => {
    for (const slug of SLUGS) {
      const sentences = description(slug).split(/(?<=\.)\s+/);
      const one = ONE_SENTENCE.includes(slug);
      expect(sentences.length, slug).toBeGreaterThanOrEqual(one ? 1 : 2);
      expect(sentences.length, slug).toBeLessThanOrEqual(one ? 1 : 3);
      expect(description(slug)).toMatch(/\.$/);
      expect(description(slug)).not.toMatch(/\d/);
      expect(findEmDash(description(slug))).toEqual([]);
      // A5. Slovak second person: a verb ending in -áš, -íš, -ieš or -eš, or a pronoun.
      expect(description(slug)).not.toMatch(/(?:áš|íš|ieš|eš)(?!\p{L})/u);
      expect(description(slug)).not.toMatch(
        /(?<!\p{L})(?:ty|ti|ťa|tvoj\p{L}*|vy|vám|vás)(?!\p{L})/iu,
      );
    }
  });

  it('the notice, the headings and the other new strings', () => {
    expect(strings('reserved')).toMatchObject({
      'reserved.notice.heading': 'Pripravujeme',
      'reserved.notice.text': 'Na tejto simulácii ešte pracujeme.',
      'reserved.stage': 'Ilustračné hviezdne pozadie',
      'reserved.links': 'Ďalšie stránky',
      'reserved.link.home': 'Úvodná stránka',
    });
    expect(strings('landing')).toMatchObject({
      'landing.group.published': 'Simulácie',
      'landing.group.reserved': 'Pripravujeme',
    });
  });
});

/** What keeps the directory of a listed address from being the one minimal page it must be. */
function faultsOf(slug) {
  const dir = join(ROOT, 'site/simulations', slug);
  if (!existsSync(dir)) return ['no directory'];
  const html = text(`site/simulations/${slug}/index.html`);
  const wanted = [
    `<main class="sim" data-reserved="${slug}"></main>`,
    '<title></title>',
    'href="../../lib/ui/base.css"',
    'href="../../lib/ui/reserved-page.css"',
    'src="../../lib/ui/reserved-page.js"',
  ];
  const faults = wanted.filter((part) => !html.includes(part));
  if (readdirSync(dir).join() !== 'index.html') faults.push('more than the page');
  if (html.split('\n').length > 16) faults.push('more than 16 lines');
  return faults;
}

describe('policy: each reserved directory', () => {
  it('every listed address is one minimal page of the shared module', () => {
    for (const { slug } of RESERVED_PAGES) expect(faultsOf(slug), slug).toEqual([]);
  });

  // With the list empty, the check above passes over nothing: that it would catch a listed page
  // that is missing, or one that is not the minimal page, is shown here.
  it('would catch a listed page that is missing or not the minimal page', () => {
    expect(faultsOf('a-page-to-come')).toEqual(['no directory']);
    expect(faultsOf('hohmann-transfer')).toContain('src="../../lib/ui/reserved-page.js"');
  });

  it('keeps the mechanism and its page for the next reserved address', () => {
    for (const file of ['reserved-list.js', 'reserved-page.js', 'reserved-page.css']) {
      expect(text(`site/lib/ui/${file}`), file).not.toBe('');
    }
  });
});

describe('policy: the published pages', () => {
  it('the home page links every one', () => {
    const home = text('site/index.html');
    for (const slug of PUBLISHED) expect(home, slug).toContain(`href="simulations/${slug}/"`);
    expect(PUBLISHED).toHaveLength(17);
  });

  it('the README lists every one, and previews it from the root and under a subpath', () => {
    const readme = text('README.md');
    for (const slug of PUBLISHED) {
      expect(readme, slug).toContain(`(\`site/simulations/${slug}/\`)`);
      expect(readme, slug).toContain(`http://127.0.0.1:4173/site/simulations/${slug}/`);
      expect(readme, slug).toContain(`http://127.0.0.1:4174/sub/path/site/simulations/${slug}/`);
    }
  });
});
