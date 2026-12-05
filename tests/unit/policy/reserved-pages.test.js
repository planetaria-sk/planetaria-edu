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
// epic E2.4 the page on galaxy rotation curves. Epic E1.5 published the one on
// Newton's cannon, epic E2.1 the one on the gravitational lens, and epic E1.7 the one on
// Cepheids.
const WITH_SKY = [
  'earth-mars-communication',
  'hohmann-transfer',
  'kepler-second-law',
  'newton-cannon',
  'supernova-refsdal',
  'gravitational-lens',
  'geocentric-heliocentric',
  'mars-retrograde-motion',
];
// The page on image cut-outs shows a real picture: it has no star field and so no seed. The page
// on Jupiter's moons has none either: a drawn star beside the planet would pass for a moon. The
// page on rotation curves draws the stars of its galaxy, not a star field behind the scene. The
// page on Cepheids has none: its sky holds the two model stars and nothing else.
const PUBLISHED = [
  ...WITH_SKY,
  'image-cutouts',
  'jupiter-moons',
  'galaxy-rotation-curves',
  'cepheids-and-distance',
];
const RESERVED = [
  ['planetary-transits', 'Prechody planét'],
  ['star-field-transits', 'Od hviezdneho poľa k exoplanéte'],
];
const SLUGS = RESERVED.map(([slug]) => slug);

const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const strings = (name) => JSON.parse(text(`site/locales/sk/${name}.json`) || '{}');
const entry = (slug) => RESERVED_PAGES.find((page) => page.slug === slug);
const description = (slug) => strings('reserved')[`reserved.${slug}.description`] ?? '';

describe('policy: the addresses of the simulations', () => {
  it('site/simulations/ holds exactly the fourteen directories, each with a page', () => {
    const found = readdirSync(join(ROOT, 'site/simulations')).sort();
    expect(found).toEqual([...PUBLISHED, ...SLUGS].sort());
    for (const slug of found) {
      expect(text(`site/simulations/${slug}/index.html`), slug).not.toBe('');
    }
  });
});

describe('policy: the list of reserved pages', () => {
  it('has the two addresses in the order of the home page', () => {
    expect(RESERVED_PAGES.map((page) => page.slug)).toEqual(SLUGS);
  });

  it('gives every page its own sky, also unlike the published ones', () => {
    const published = WITH_SKY.map((slug) =>
      Number(text(`site/simulations/${slug}/main.js`).match(/STAR_SEED = (\d+)/)?.[1]),
    );
    expect(published.every(Number.isInteger)).toBe(true);
    const seeds = RESERVED_PAGES.map((page) => page.seed);
    expect(seeds).toHaveLength(2);
    expect(seeds.every(Number.isInteger)).toBe(true);
    expect(new Set([...seeds, ...published]).size).toBe(10);
  });

  it('keeps strings for the reserved pages only', () => {
    const named = Object.keys(strings('reserved'))
      .map((key) => key.match(/^reserved\.(.+)\.(title|description)$/)?.[1])
      .filter(Boolean);
    expect([...new Set(named)].sort()).toEqual([...SLUGS].sort());
  });

  it.each(SLUGS)('%s has every string it names', (slug) => {
    expect(entry(slug)?.titleKey).toBe(`reserved.${slug}.title`);
    expect(entry(slug)?.descriptionKey).toBe(`reserved.${slug}.description`);
    for (const key of [`reserved.${slug}.title`, `reserved.${slug}.description`]) {
      expect(strings('reserved')[key], key).toMatch(/\p{L}/u);
    }
  });
});

describe('policy: the approved copy', () => {
  it.each(RESERVED)('%s is titled as approved', (slug, title) => {
    expect(strings('reserved')[`reserved.${slug}.title`]).toBe(title);
  });

  it.each(SLUGS)('%s: two or three sentences, no digit, no em dash', (slug) => {
    const sentences = description(slug).split(/(?<=\.)\s+/);
    expect(sentences.length).toBeGreaterThanOrEqual(2);
    expect(sentences.length).toBeLessThanOrEqual(3);
    expect(description(slug)).toMatch(/\.$/);
    expect(description(slug)).not.toMatch(/\d/);
    expect(findEmDash(description(slug))).toEqual([]);
  });

  // A5. Slovak second person: a verb ending in -áš, -íš, -ieš or -eš, or a pronoun.
  it.each(SLUGS)('%s addresses nobody', (slug) => {
    expect(description(slug)).not.toBe('');
    expect(description(slug)).not.toMatch(/(?:áš|íš|ieš|eš)(?!\p{L})/u);
    expect(description(slug)).not.toMatch(
      /(?<!\p{L})(?:ty|ti|ťa|tvoj\p{L}*|vy|vám|vás)(?!\p{L})/iu,
    );
  });

  it('star-field-transits is described in the approved words', () => {
    expect(description('star-field-transits')).toBe(
      'Ďalekohľad TESS sleduje naraz tisíce hviezd. Simulácia ukáže na skutočnej snímke ' +
        'hviezdneho poľa, ako sa hľadajú hviezdy, ktorých jas opakovane nepatrne klesne, a ako ' +
        'sa ich jasnosť zaznamenáva do svetelnej krivky. Pravidelne sa opakujúce poklesy môžu ' +
        'prezradiť planétu.',
    );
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

describe('policy: each reserved directory', () => {
  it.each(SLUGS)('%s is one minimal page of the shared module', (slug) => {
    const dir = join(ROOT, 'site/simulations', slug);
    expect(existsSync(dir) ? readdirSync(dir) : []).toEqual(['index.html']);
    const html = text(`site/simulations/${slug}/index.html`);
    expect(html).toContain(`<main class="sim" data-reserved="${slug}"></main>`);
    expect(html).toContain('<title></title>');
    expect(html).toContain('href="../../lib/ui/base.css"');
    expect(html).toContain('href="../../lib/ui/reserved-page.css"');
    expect(html).toContain('src="../../lib/ui/reserved-page.js"');
    expect(html.split('\n').length).toBeLessThanOrEqual(16);
  });
});
