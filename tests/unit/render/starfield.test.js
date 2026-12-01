import { describe, it, expect } from 'vitest';
import { generateStars, drawStars } from '../../../site/lib/render/starfield.js';
import { fitCanvas } from '../../../site/lib/render/canvas.js';
import { analyse, failures } from '../_helpers/fieldStats.js';

/** A 2D context stand-in that records every call and property write, in order. */
function recorder() {
  const log = [];
  const ctx = new Proxy(
    {},
    {
      get:
        (_t, name) =>
        (...args) =>
          log.push([String(name), ...args]),
      set: (_t, name, value) => {
        log.push(['set:' + String(name), value]);
        return true;
      },
    },
  );
  return { ctx, log };
}

const SEED = 7;

// Documented brightness distribution: brightness = u^4 with u uniform on [0, 1).
//   P(b <= x) = x^(1/4);  mean = 1/5;  var = 1/9 - 1/25 = 0.07111 (sd 0.26667)
//   median = 0.5^4 = 0.0625;  P(b > 0.8) = 1 - 0.8^(1/4) = 0.054260
// Many faint stars, few bright ones. For N = 5000 every bound below is 5 standard deviations
// of the sample statistic under this distribution, derived before any output was seen:
//   mean:            5 * 0.26667 / sqrt(5000)                    = 0.0189
//   P(b < median):   5 * sqrt(0.5 * 0.5 / 5000)                  = 0.0354 around 0.5
//   P(b > 0.8):      5 * sqrt(0.05426 * 0.94574 / 5000)          = 0.0160 around 0.05426
describe('starfield: generation', () => {
  const p = { seed: SEED, width: 800, height: 450, count: 5000 };

  it('is deterministic for a seed', () => {
    const first = generateStars(p);
    expect(first).toHaveLength(5000);
    expect(first).toEqual(generateStars({ ...p }));
  });

  it('different seeds give different fields', () => {
    expect(generateStars(p)).not.toEqual(generateStars({ ...p, seed: SEED + 1 }));
  });

  it('returns exactly count stars with x, y inside the size and brightness in [0, 1)', () => {
    const stars = generateStars(p);
    expect(stars).toHaveLength(5000);
    for (const s of stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThan(800);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThan(450);
      expect(s.brightness).toBeGreaterThanOrEqual(0);
      expect(s.brightness).toBeLessThan(1);
    }
  });

  it('count 0 gives an empty field', () => {
    expect(generateStars({ ...p, count: 0 })).toEqual([]);
  });

  it('rejects a count that is not a non-negative integer and a size that is not positive', () => {
    for (const count of [-1, 1.5, NaN])
      expect(() => generateStars({ ...p, count })).toThrow(RangeError);
    for (const width of [0, -5, NaN])
      expect(() => generateStars({ ...p, width })).toThrow(RangeError);
    for (const height of [0, -5, Infinity])
      expect(() => generateStars({ ...p, height })).toThrow(RangeError);
  });

  it('brightness follows u^4: mean 0.2, median 0.0625, about 5.4% above 0.8', () => {
    const b = generateStars(p).map((s) => s.brightness);
    const n = b.length;
    expect(Math.abs(b.reduce((s, v) => s + v, 0) / n - 0.2)).toBeLessThan(0.0189);
    expect(Math.abs(b.filter((v) => v < 0.0625).length / n - 0.5)).toBeLessThan(0.0354);
    expect(Math.abs(b.filter((v) => v > 0.8).length / n - 0.05426)).toBeLessThan(0.016);
  });
});

describe('starfield: resolution independence', () => {
  it('the same seed gives the same field in normalised coordinates at different sizes', () => {
    const small = generateStars({ seed: SEED, width: 390, height: 219, count: 500 });
    const big = generateStars({ seed: SEED, width: 1920, height: 1080, count: 500 });
    for (let i = 0; i < 500; i++) {
      expect(small[i].x / 390).toBeCloseTo(big[i].x / 1920, 12);
      expect(small[i].y / 219).toBeCloseTo(big[i].y / 1080, 12);
      expect(small[i].brightness).toBe(big[i].brightness);
    }
  });

  function fakeCanvas() {
    const rec = recorder();
    return { canvas: { width: 0, height: 0, getContext: () => rec.ctx }, ...rec };
  }

  it('fitCanvas sizes the backing store by the device pixel ratio and scales the context to match', () => {
    for (const dpr of [1, 2, 1.5]) {
      const { canvas, log } = fakeCanvas();
      fitCanvas(canvas, { width: 400, height: 225, dpr });
      expect(canvas.width).toBe(Math.round(400 * dpr));
      expect(canvas.height).toBe(Math.round(225 * dpr));
      expect(log).toContainEqual(['setTransform', dpr, 0, 0, dpr, 0, 0]);
    }
  });

  it('fitCanvas rejects a size or ratio that is not positive and finite', () => {
    const { canvas } = fakeCanvas();
    expect(() => fitCanvas(canvas, { width: 0, height: 10, dpr: 1 })).toThrow(RangeError);
    expect(() => fitCanvas(canvas, { width: 10, height: NaN, dpr: 1 })).toThrow(RangeError);
    expect(() => fitCanvas(canvas, { width: 10, height: 10, dpr: 0 })).toThrow(RangeError);
  });

  it('drawing issues the same logical calls at device pixel ratio 1 and 2', () => {
    const stars = generateStars({ seed: SEED, width: 400, height: 225, count: 300 });
    const draws = [1, 2].map((dpr) => {
      const { canvas, ctx, log } = fakeCanvas();
      fitCanvas(canvas, { width: 400, height: 225, dpr });
      log.length = 0;
      drawStars(ctx, stars);
      return log;
    });
    expect(draws[0]).toEqual(draws[1]);
    expect(draws[0].length).toBeGreaterThan(0);
  });
});

describe('starfield: drawing', () => {
  const stars = generateStars({ seed: SEED, width: 400, height: 225, count: 300 });

  it('has a field to draw', () => {
    expect(stars).toHaveLength(300);
  });

  it('draws one arc per star', () => {
    const { ctx, log } = recorder();
    drawStars(ctx, stars);
    expect(log.filter(([name]) => name === 'arc')).toHaveLength(300);
  });

  it('draws the same calls every time for the same stars (a pure function of its input)', () => {
    const a = recorder();
    const b = recorder();
    drawStars(a.ctx, stars);
    drawStars(b.ctx, stars);
    expect(a.log.length).toBeGreaterThan(0);
    expect(a.log).toEqual(b.log);
  });

  it('never draws text: labels are a DOM layer', () => {
    const { ctx, log } = recorder();
    drawStars(ctx, stars);
    expect(log.length).toBeGreaterThan(0);
    expect(log.some(([name]) => name === 'fillText' || name === 'strokeText')).toBe(false);
  });

  it('draws arcs only at the star positions', () => {
    const { ctx, log } = recorder();
    drawStars(ctx, stars);
    const arcs = log.filter(([name]) => name === 'arc');
    expect(arcs).toHaveLength(300);
    arcs.forEach(([, x, y], i) => {
      expect(x).toBe(stars[i].x);
      expect(y).toBe(stars[i].y);
    });
  });
});

describe('starfield: no grid, no diagonal, no repeating pattern', () => {
  const W = 800;
  const H = 450;

  it('a natural field passes every check (N = 2000, fixed seed)', () => {
    const stars = generateStars({ seed: SEED, width: W, height: H, count: 2000 });
    expect(stars).toHaveLength(2000);
    const a = analyse(stars, W, H);
    expect(failures(a)).toEqual([]);
  });

  it('also passes at N = 500 and at another fixed seed', () => {
    for (const [seed, count] of [
      [SEED, 500],
      [2026, 2000],
    ]) {
      const stars = generateStars({ seed, width: W, height: H, count });
      expect(stars).toHaveLength(count);
      expect(failures(analyse(stars, W, H)), `seed ${seed} count ${count}`).toEqual([]);
    }
  });

  it('the checks have teeth: a regular grid is rejected', () => {
    const stars = [];
    for (let j = 0; j < 40; j++) {
      for (let i = 0; i < 50; i++) {
        stars.push({ x: ((i + 0.5) / 50) * W, y: ((j + 0.5) / 40) * H, brightness: 0.1 });
      }
    }
    expect(failures(analyse(stars, W, H)).length).toBeGreaterThan(0);
  });

  it('the checks have teeth: a diagonal line is rejected', () => {
    const rng = (i) => (i * 0.6180339887) % 1;
    const stars = Array.from({ length: 2000 }, (_, i) => ({
      x: rng(i) * W,
      y: rng(i) * H,
      brightness: 0.1,
    }));
    const a = analyse(stars, W, H);
    expect(Math.abs(a.corrXY)).toBeGreaterThan(0.99);
    expect(failures(a).length).toBeGreaterThan(0);
  });

  it('the checks have teeth: a cluster and a repeated position are rejected', () => {
    const rng = (i) => (i * 0.6180339887) % 1;
    const cluster = Array.from({ length: 2000 }, (_, i) => ({
      x: rng(i) * 0.2 * W,
      y: ((i * 0.7548776662) % 1) * 0.2 * H,
      brightness: 0.1,
    }));
    expect(failures(analyse(cluster, W, H)).length).toBeGreaterThan(0);
    const dup = generateStars({ seed: SEED, width: W, height: H, count: 100 });
    dup.push({ ...dup[0] });
    expect(failures(analyse(dup, W, H))).toContain('repeated positions');
  });
});
