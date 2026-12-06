import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../_helpers/scan.js';
import { PAGES, withoutNames } from '../../browser/number-format-helpers.js';
import { RESERVED_PAGES } from '../../../site/lib/ui/reserved-list.js';

// Chore c9: the number format is a setting of the visitor, so no measured value is typed into a
// sentence or written past the one formatter. What is typed and stays: names and designations
// (listed with the browser helpers), counts, years and dates, ordinals, reference marks, the one
// of a unit ("1 s =", "1 au") and the whole numbers of a formula.
const locales = readdirSync(join(ROOT, 'site/locales/sk'))
  .filter((name) => name.endsWith('.json'))
  .flatMap((name) =>
    Object.entries(JSON.parse(read(join(ROOT, 'site/locales/sk', name)))).map(([key, value]) => ({
      key,
      value: withoutNames(String(value).replace(/\{[A-Za-z0-9]+\}/g, '{}')),
    })),
  );

const UNITS =
  '%|°|″|km|ppm|mas(?!\\p{L})|µas|kpc|Mpc|pc(?!\\p{L})|mag(?!\\p{L})|d(?!\\p{L})|dní|dňa|hodín|h(?!\\p{L})|' +
  'min(?!\\p{L})|minút|s(?!\\p{L})|mesiacov|stupňov|polomer|miliárd|miliónov|mil\\.|-krát';
const QUANTITY = new RegExp(`(\\d+)[\\s\\u00A0\\u202F]?(?:${UNITS})`, 'gu');

describe('policy: no measured value is typed into a sentence', () => {
  it('no sentence holds a typed decimal number', () => {
    expect(locales.filter(({ value }) => /\d\.\d/.test(value)).map(({ key }) => key)).toEqual([]);
  });

  it('no sentence holds a typed number with a unit, the one of a unit aside', () => {
    const found = locales.flatMap(({ key, value }) =>
      [...value.matchAll(QUANTITY)]
        .filter(([, digits]) => digits !== '1')
        .map(([quantity]) => `${key}: ${quantity}`),
    );
    expect(found).toEqual([]);
  });
});

describe('policy: one formatter, with the visitor’s format', () => {
  const scripts = readdirSync(join(ROOT, 'site'), { recursive: true })
    .map(String)
    .filter((path) => path.endsWith('.js'));

  it('nothing else in the site formats numbers', () => {
    const others = scripts.filter((path) =>
      /\.toFixed\(|\.toLocaleString\(|Intl\.NumberFormat\(/.test(read(join(ROOT, 'site', path))),
    );
    expect(others).toEqual([]);
  });

  it('the proof walks every published page', () => {
    const reserved = RESERVED_PAGES.map((page) => page.slug);
    const published = readdirSync(join(ROOT, 'site/simulations')).filter(
      (slug) => !reserved.includes(slug),
    );
    expect([...PAGES].sort()).toEqual(published.sort());
  });

  it('every simulation page takes its formatter from the setting, at its start', () => {
    for (const slug of PAGES) {
      const main = read(join(ROOT, 'site/simulations', slug, 'main.js'));
      expect(main, slug).toContain('pageNumbers()');
      expect(main, slug).not.toMatch(/from '\.\.\/\.\.\/lib\/core\/format\.js'/);
    }
  });
});
