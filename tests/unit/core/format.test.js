import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatNumber, formatQuantity } from '../../../site/lib/core/format.js';

const SEP = ' '; // narrow no-break space: thousands separator (scientific.md section 2)
const NBSP = ' '; // no-break space: between value and unit
const MINUS = '−'; // proper minus sign (owner decision, STOP 1)

afterEach(() => vi.restoreAllMocks());

describe('format: grouping', () => {
  it('groups four-digit integers', () => {
    expect(formatNumber(1234, 0)).toBe(`1${SEP}234`);
  });

  it('groups a seven-digit number and leaves the decimals ungrouped', () => {
    expect(formatNumber(1234567.891, 3)).toBe(`1${SEP}234${SEP}567.891`);
  });

  it('never groups digits after the decimal point', () => {
    expect(formatNumber(0.123456, 6)).toBe('0.123456');
    expect(formatNumber(1.234567891, 9)).toBe('1.234567891');
  });

  it('does not group below four integer digits', () => {
    expect(formatNumber(999, 0)).toBe('999');
    expect(formatNumber(0, 0)).toBe('0');
  });

  it('groups in threes counted from the decimal point leftward', () => {
    expect(formatNumber(12345, 0)).toBe(`12${SEP}345`);
    expect(formatNumber(123456, 0)).toBe(`123${SEP}456`);
    expect(formatNumber(100000, 0)).toBe(`100${SEP}000`);
  });

  it('expands very large values instead of using exponent notation', () => {
    expect(formatNumber(1e21, 0)).toBe(
      `1${SEP}000${SEP}000${SEP}000${SEP}000${SEP}000${SEP}000${SEP}000`,
    );
  });

  it('expands very small values instead of using exponent notation', () => {
    expect(formatNumber(1.5e-7, 8)).toBe('0.00000015');
    expect(formatNumber(1.5e-7, 2)).toBe('0.00');
  });
});

describe('format: exact characters', () => {
  it('the thousands separator is exactly U+202F: no comma, no U+0020, no U+00A0', () => {
    const out = formatNumber(1234567, 0);
    expect(out).toBe('1\u202F234\u202F567');
    const nonDigits = [...out].filter((ch) => !/\d/.test(ch)).map((ch) => ch.codePointAt(0));
    expect(nonDigits).toEqual([0x202f, 0x202f]);
    expect(out).not.toContain(',');
    expect(out).not.toContain(' ');
    expect(out).not.toContain(NBSP);
  });

  it('the decimal mark is exactly U+002E', () => {
    const out = formatNumber(1.5, 1);
    expect(out.codePointAt(1)).toBe(0x2e);
  });

  it('a negative number starts with U+2212, never a hyphen-minus', () => {
    const out = formatNumber(-1234.5, 1);
    expect(out).toBe(`${MINUS}1${SEP}234.5`);
    expect(out.codePointAt(0)).toBe(0x2212);
    expect(out).not.toContain('-');
  });
});

describe('format: decimals and rounding', () => {
  it('pads with zeros to the requested number of decimals', () => {
    expect(formatNumber(5, 2)).toBe('5.00');
    expect(formatNumber(1.5, 3)).toBe('1.500');
  });

  it('0 decimals gives no decimal mark', () => {
    expect(formatNumber(12.4, 0)).toBe('12');
  });

  // Rounding is half away from zero, applied to the shortest round-trip decimal string.
  // Reference values are decimal arithmetic worked by hand (0.125 -> 0.13, not 0.12).
  it('rounds half away from zero', () => {
    expect(formatNumber(2.5, 0)).toBe('3');
    expect(formatNumber(-2.5, 0)).toBe(`${MINUS}3`);
    expect(formatNumber(0.5, 0)).toBe('1');
    expect(formatNumber(0.125, 2)).toBe('0.13');
    expect(formatNumber(-0.125, 2)).toBe(`${MINUS}0.13`);
  });

  it('rounds the shortest decimal representation, so 1.005 gives 1.01 (toFixed gives 1.00)', () => {
    expect(formatNumber(1.005, 2)).toBe('1.01');
    expect(formatNumber(2.675, 2)).toBe('2.68');
  });

  it('rounds below half down', () => {
    expect(formatNumber(1.004, 2)).toBe('1.00');
    expect(formatNumber(-1.004, 2)).toBe(`${MINUS}1.00`);
  });

  it('carries across digit groups', () => {
    expect(formatNumber(999999.5, 0)).toBe(`1${SEP}000${SEP}000`);
    expect(formatNumber(0.999, 2)).toBe('1.00');
    expect(formatNumber(9.995, 2)).toBe('10.00');
  });
});

describe('format: zero and sign', () => {
  it('a value that rounds to zero shows no minus sign', () => {
    expect(formatNumber(-0.004, 2)).toBe('0.00');
    expect(formatNumber(-0.4, 0)).toBe('0');
  });

  it('negative zero shows no minus sign', () => {
    expect(formatNumber(-0, 0)).toBe('0');
    expect(formatNumber(-0, 2)).toBe('0.00');
  });
});

describe('format: value with unit', () => {
  it('joins value and unit with U+00A0', () => {
    expect(formatQuantity(1234, 0, 'km')).toBe(`1${SEP}234${NBSP}km`);
  });

  it('an empty or missing unit gives no trailing space', () => {
    expect(formatQuantity(5, 1, '')).toBe('5.0');
    expect(formatQuantity(5, 1)).toBe('5.0');
  });

  it('throws on the same invalid input as formatNumber', () => {
    expect(() => formatQuantity(NaN, 1, 'm')).toThrow(RangeError);
    expect(() => formatQuantity('1', 1, 'm')).toThrow(TypeError);
  });
});

describe('format: invalid input', () => {
  it('NaN, Infinity and -Infinity throw RangeError', () => {
    for (const v of [NaN, Infinity, -Infinity]) {
      expect(() => formatNumber(v, 1)).toThrow(RangeError);
    }
  });

  it('non-numbers throw TypeError', () => {
    for (const v of ['1', null, undefined, {}, [], true, 10n]) {
      expect(() => formatNumber(v, 1)).toThrow(TypeError);
    }
  });

  it('decimals that are not an integer from 0 to 20 throw RangeError', () => {
    for (const d of [-1, 21, 1.5, NaN, Infinity, '2', undefined]) {
      expect(() => formatNumber(1, d)).toThrow(RangeError);
    }
  });
});

describe('format: locale independence', () => {
  it('never consults Intl or toLocaleString, so the output cannot depend on the locale', () => {
    vi.spyOn(Number.prototype, 'toLocaleString').mockImplementation(() => {
      throw new Error('locale used');
    });
    vi.spyOn(Intl, 'NumberFormat').mockImplementation(() => {
      throw new Error('locale used');
    });
    expect(formatNumber(1234567.891, 3)).toBe(`1${SEP}234${SEP}567.891`);
    expect(formatQuantity(-1234, 0, 'km')).toBe(`${MINUS}1${SEP}234${NBSP}km`);
  });

  it('never produces a comma, over 10000 values of mixed magnitude and sign', () => {
    // Own linear congruential generator (Numerical Recipes constants) keeps this test
    // independent of the library generator.
    let s = 12345;
    const next = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 10000; i++) {
      const v = (next() - 0.5) * 10 ** Math.floor(next() * 14);
      const out = formatNumber(v, Math.floor(next() * 6));
      expect(out).not.toContain(',');
      expect(out).toMatch(new RegExp(`^${MINUS}?\\d{1,3}(${SEP}\\d{3})*(\\.\\d+)?$`));
    }
  });
});
