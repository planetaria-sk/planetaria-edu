import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { formatDate } from '../../../site/lib/i18n/date.js';
import { createI18n } from '../../../site/lib/i18n/i18n.js';
import { ROOT, read } from '../_helpers/scan.js';

async function slovak() {
  const i18n = createI18n({
    fetchFn: async () => ({
      ok: true,
      status: 200,
      json: async () => JSON.parse(read(join(ROOT, 'site/locales/sk/common.json'))),
    }),
  });
  await i18n.load('common');
  return i18n.t;
}

// Slovak dates use the genitive of the month name. No-break spaces keep a date on one line.
const GENITIVE = [
  'januára',
  'februára',
  'marca',
  'apríla',
  'mája',
  'júna',
  'júla',
  'augusta',
  'septembra',
  'októbra',
  'novembra',
  'decembra',
];

describe('Slovak date from the locale file', () => {
  it('composes day, month name and year, with no thousands separator in the year', async () => {
    const t = await slovak();
    expect(formatDate({ year: 2027, month: 1, day: 1 }, t)).toBe('1.\u00a0januára\u00a02027');
  });

  it('has the right form of all twelve months', async () => {
    const t = await slovak();
    GENITIVE.forEach((name, i) => {
      expect(formatDate({ year: 2000, month: i + 1, day: 15 }, t)).toBe(
        `15.\u00a0${name}\u00a02000`,
      );
    });
  });

  it('rejects a month or day out of range', async () => {
    const t = await slovak();
    for (const bad of [
      { year: 2000, month: 0, day: 1 },
      { year: 2000, month: 13, day: 1 },
      { year: 2000, month: 1, day: 0 },
      { year: 2000, month: 1, day: 32 },
      { year: 2000.5, month: 1, day: 1 },
    ]) {
      expect(() => formatDate(bad, t)).toThrow(RangeError);
    }
  });

  it('uses neither Intl nor the platform date classes', () => {
    const source = read(join(ROOT, 'site/lib/i18n/date.js'));
    expect(source).not.toMatch(/\bIntl\b|toLocale|\bDate\b\s*[.(]/);
  });
});
