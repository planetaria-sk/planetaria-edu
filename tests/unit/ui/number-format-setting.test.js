import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';

// The visitor's choice of the number format (chore c9): kept in the browser's local storage
// under one key, the decimal point when nothing is stored or storage cannot be used.
const FILE = 'site/lib/ui/number-format-setting.js';
const load = async () => {
  expect(existsSync(join(ROOT, FILE)), FILE).toBe(true);
  return import(`../../../${FILE}`);
};

const storage = (entries = {}) => {
  const kept = new Map(Object.entries(entries));
  return {
    kept,
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => kept.set(key, String(value)),
  };
};
const refusing = () => {
  throw new Error('storage is not available');
};
const KEY = 'planetaria.number-format';

describe('the setting of the number format', () => {
  it('is kept under the stated key', async () => {
    const { NUMBER_FORMAT_KEY } = await load();
    expect(NUMBER_FORMAT_KEY).toBe(KEY);
  });

  it.each([
    ['nothing stored', {}, 'point'],
    ['the comma stored', { [KEY]: 'comma' }, 'comma'],
    ['the point stored', { [KEY]: 'point' }, 'point'],
    ['something else stored', { [KEY]: 'dots' }, 'point'],
    ['an empty entry', { [KEY]: '' }, 'point'],
  ])('reads %s', async (_, entries, expected) => {
    const { readNumberFormat } = await load();
    expect(readNumberFormat(() => storage(entries))).toBe(expected);
  });

  it('gives the default where storage is unavailable', async () => {
    const { readNumberFormat } = await load();
    expect(readNumberFormat(refusing)).toBe('point');
    expect(readNumberFormat(() => undefined)).toBe('point');
    expect(readNumberFormat(() => ({ getItem: refusing }))).toBe('point');
  });

  it('uses the storage of the browser when none is passed', async () => {
    const { readNumberFormat } = await load();
    // There is none here: the default.
    expect(readNumberFormat()).toBe('point');
  });

  it('writes a choice, which is then read back', async () => {
    const { readNumberFormat, writeNumberFormat } = await load();
    const kept = storage();
    expect(writeNumberFormat('comma', () => kept)).toBe(true);
    expect([...kept.kept]).toEqual([[KEY, 'comma']]);
    expect(readNumberFormat(() => kept)).toBe('comma');
  });

  it('says so when the choice cannot be kept', async () => {
    const { writeNumberFormat } = await load();
    expect(writeNumberFormat('comma', refusing)).toBe(false);
    expect(writeNumberFormat('comma', () => ({ setItem: refusing }))).toBe(false);
    expect(writeNumberFormat('comma')).toBe(false);
  });

  it('refuses to write a format it does not know', async () => {
    const { writeNumberFormat } = await load();
    expect(() => writeNumberFormat('dots', () => storage())).toThrow(RangeError);
  });

  it('hands a page its formatter at start', async () => {
    const { pageNumbers } = await load();
    const chosen = pageNumbers(() => storage({ [KEY]: 'comma' }));
    expect(chosen.numberFormat).toBe('comma');
    expect(chosen.formatNumber(1.5, 1)).toBe('1,5');
    expect(chosen.formatQuantity(1.5, 1, 's')).toBe('1,5 s');
    expect(pageNumbers(refusing).formatNumber(1.5, 1)).toBe('1.5');
  });
});
