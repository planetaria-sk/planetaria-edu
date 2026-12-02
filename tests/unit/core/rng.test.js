import { describe, it, expect } from 'vitest';
import { createRng } from '../../../site/lib/core/rng.js';

// Algorithm: mulberry32 (a small public-domain 32-bit generator, Tommy Ettinger).
// Known-answer vectors are the first five raw 32-bit outputs per seed. They were computed
// with two independent implementations (the canonical JavaScript form using Math.imul, and
// a Python reimplementation with explicit 32-bit masking); both agree. The published source
// page itself was not opened: its URL is UNVERIFIED and is not cited.
const VECTORS = {
  0: [1144304738, 1416247, 958946056, 627933444, 2007157716],
  1: [2693262067, 11749833, 2265367787, 4213581821, 4159151403],
  12345: [4207900869, 1317490944, 2079646450, 3513001552, 2187978186],
};

describe('rng: determinism', () => {
  it('the same seed gives the same first 1000 values', () => {
    const a = createRng(42);
    const b = createRng(42);
    for (let i = 0; i < 1000; i++) expect(a.float()).toBe(b.float());
  });

  it('different seeds give different sequences', () => {
    const a = createRng(1);
    const b = createRng(2);
    const sa = Array.from({ length: 8 }, () => a.float());
    const sb = Array.from({ length: 8 }, () => b.float());
    expect(sa).not.toEqual(sb);
  });

  it('matches the pinned known-answer vector of mulberry32 (float = raw output / 2^32)', () => {
    for (const [seed, raw] of Object.entries(VECTORS)) {
      const r = createRng(Number(seed));
      for (const v of raw) expect(r.float()).toBe(v / 4294967296);
    }
  });
});

describe('rng: ranges', () => {
  it('float() is always in [0, 1)', () => {
    const r = createRng(9);
    for (let i = 0; i < 20000; i++) {
      const v = r.float();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('range(a, b) stays within [a, b)', () => {
    const r = createRng(10);
    for (let i = 0; i < 20000; i++) {
      const v = r.range(-3, 7);
      expect(v).toBeGreaterThanOrEqual(-3);
      expect(v).toBeLessThan(7);
    }
  });

  it('int(a, b) returns integers within [a, b], inclusive of both ends', () => {
    const r = createRng(11);
    const seen = new Set();
    for (let i = 0; i < 5000; i++) {
      const v = r.int(-2, 3);
      expect(Number.isInteger(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(-2);
      expect(v).toBeLessThanOrEqual(3);
      seen.add(v);
    }
    expect([...seen].sort((x, y) => x - y)).toEqual([-2, -1, 0, 1, 2, 3]);
  });

  it('int(a, a) always returns a', () => {
    const r = createRng(12);
    expect(r.int(4, 4)).toBe(4);
  });
});

describe('rng: input guards', () => {
  it('a seed that is not an integer throws TypeError', () => {
    for (const seed of [1.5, NaN, Infinity, '7', null, undefined]) {
      expect(() => createRng(seed)).toThrow(TypeError);
    }
  });

  it('range and int with a > b throw RangeError; non-finite bounds throw RangeError', () => {
    const r = createRng(1);
    expect(() => r.range(2, 1)).toThrow(RangeError);
    expect(() => r.int(2, 1)).toThrow(RangeError);
    expect(() => r.range(0, Infinity)).toThrow(RangeError);
    expect(() => r.int(0.5, 3)).toThrow(RangeError);
  });
});

describe('rng: statistics (fixed seed, so deterministic)', () => {
  // n = 100000 floats from seed 2024. Mean of U[0,1): sd of the mean = 1/sqrt(12 n) = 9.13e-4;
  // the bound 0.005 is 5.5 sd. Chi-square over 16 equal bins, df = 15: the 99.9% critical
  // value is 37.697 (computed from the chi-square distribution, matches standard tables).
  it('mean is about 0.5 and a 16-bin chi-square test passes at the 99.9% level', () => {
    const n = 100000;
    const r = createRng(2024);
    const bins = new Array(16).fill(0);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = r.float();
      sum += v;
      bins[Math.floor(v * 16)]++;
    }
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.005);
    const expected = n / 16;
    const chi2 = bins.reduce((s, o) => s + (o - expected) ** 2 / expected, 0);
    expect(chi2).toBeLessThan(37.697);
  });
});
