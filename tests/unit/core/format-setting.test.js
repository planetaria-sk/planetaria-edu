import { describe, it, expect } from 'vitest';
import * as format from '../../../site/lib/core/format.js';

// The two formats of the scientific standard, section 2, item 4 (owner, 2026-12-05). The
// expected strings are written out by hand.
const { formatNumber, formatQuantity } = format;

const SEP = ' ';
const NBSP = ' ';
const MINUS = '−';
const comma = { format: 'comma' };
const point = { format: 'point' };

describe('format: the two formats', () => {
  it('names them, the decimal point first and the default', () => {
    expect(format.NUMBER_FORMATS).toEqual(['point', 'comma']);
    expect(format.DEFAULT_NUMBER_FORMAT).toBe('point');
  });

  it.each([
    ['an integer', 42, 0, '42', '42'],
    ['decimals', 3.14159, 3, '3.142', '3,142'],
    ['trailing zeros', 5, 2, '5.00', '5,00'],
    ['a negative number', -0.5, 1, `${MINUS}0.5`, `${MINUS}0,5`],
    ['four digits, grouped', 1234, 0, `1${SEP}234`, `1${SEP}234`],
    [
      'grouping beside decimals',
      -1234567.891,
      3,
      `${MINUS}1${SEP}234${SEP}567.891`,
      `${MINUS}1${SEP}234${SEP}567,891`,
    ],
    ['a value that rounds to zero', -0.004, 2, '0.00', '0,00'],
    ['a carry', 999.995, 2, `1${SEP}000.00`, `1${SEP}000,00`],
    ['a very small value, without an exponent', 1.5e-7, 8, '0.00000015', '0,00000015'],
  ])('%s', (_, value, decimals, withPoint, withComma) => {
    expect(formatNumber(value, decimals)).toBe(withPoint);
    expect(formatNumber(value, decimals, point)).toBe(withPoint);
    expect(formatNumber(value, decimals, comma)).toBe(withComma);
  });

  it('a very large value is expanded in both', () => {
    const grouped = `1${SEP}000${SEP}000${SEP}000${SEP}000${SEP}000${SEP}000${SEP}000`;
    expect(formatNumber(1e21, 0, comma)).toBe(grouped);
    expect(formatNumber(1e21, 1, comma)).toBe(`${grouped},0`);
  });

  it('values with units and percentages', () => {
    expect(formatQuantity(12.5, 1, 'km', comma)).toBe(`12,5${NBSP}km`);
    expect(formatQuantity(12.5, 1, 'km')).toBe(`12.5${NBSP}km`);
    expect(formatQuantity(0.0001, 4, '%', comma)).toBe(`0,0001${NBSP}%`);
    expect(formatQuantity(99.8, 1, '', comma)).toBe('99,8');
  });

  it('the two ends of a range, each through the formatter', () => {
    const range = [3.7, 35.6].map((end) => formatNumber(end, 1, comma));
    expect(range).toEqual(['3,7', '35,6']);
  });

  it('refuses a format it does not know', () => {
    for (const bad of ['dot', ',', '', null]) {
      expect(() => formatNumber(1, 0, { format: bad })).toThrow(RangeError);
      expect(() => format.numberFormatter(bad)).toThrow(RangeError);
    }
  });

  it('with the comma, no value of 10000 holds a point, and each reads as the other does', () => {
    let s = 98765;
    const next = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 10000; i++) {
      const value = (next() - 0.5) * 10 ** Math.floor(next() * 14);
      const decimals = Math.floor(next() * 6);
      const out = formatNumber(value, decimals, comma);
      expect(out).not.toContain('.');
      expect(out.replace(',', '.')).toBe(formatNumber(value, decimals));
    }
  });
});

describe('format: a formatter of one setting', () => {
  it('gives both functions with the format already passed', () => {
    const numbers = format.numberFormatter('comma');
    expect(numbers.formatNumber(2.5, 1)).toBe('2,5');
    expect(numbers.formatQuantity(2.5, 1, 's')).toBe(`2,5${NBSP}s`);
    expect(format.numberFormatter().formatNumber(2.5, 1)).toBe('2.5');
  });
});
