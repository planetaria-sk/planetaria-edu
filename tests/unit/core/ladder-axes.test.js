import { describe, it, expect } from 'vitest';
import { ASTRONOMICAL_UNIT as AU, LIGHT_YEAR as LY } from '../../../site/lib/physics/constants.js';
import {
  LINE_TICKS,
  SUN_PART,
  detailScale,
  distanceUnit,
  lineScale,
  tickDistances,
} from '../../../site/lib/core/ladder-axes.js';
import { EDGE } from '../../../site/lib/physics/ladder-data.js';

describe('distanceUnit: au to a light year, then ly, kly, Mly, Gly (SIM-022.11)', () => {
  it('chooses the unit by the size of the distance', () => {
    const cases = [
      [0.3844e9, 'km'],
      [5e9, 'Mkm'],
      [0.099 * AU, 'Mkm'],
      [0.1 * AU, 'au'],
      [AU, 'au'],
      [0.99 * LY, 'au'],
      [LY, 'ly'],
      [999 * LY, 'ly'],
      [1000 * LY, 'kly'],
      [163e3 * LY, 'kly'],
      [1e6 * LY, 'Mly'],
      [55e6 * LY, 'Mly'],
      [1e9 * LY, 'Gly'],
      [46.5e9 * LY, 'Gly'],
    ];
    for (const [metres, unit] of cases) expect(distanceUnit(metres).name, `${metres}`).toBe(unit);
  });

  it('gives the size of the unit in metres', () => {
    expect(distanceUnit(0.3844e9).size).toBe(1e3);
    expect(distanceUnit(5e9).size).toBe(1e9);
    expect(distanceUnit(AU).size).toBe(AU);
    expect(distanceUnit(2 * LY).size).toBe(LY);
    expect(distanceUnit(2e3 * LY).size).toBe(1e3 * LY);
    expect(distanceUnit(2e6 * LY).size).toBe(1e6 * LY);
    expect(distanceUnit(2e9 * LY).size).toBe(1e9 * LY);
  });
});

describe('lineScale: the one distance line in three parts (SIM-022.7)', () => {
  const scale = lineScale(1000);

  it('has the piece for the Sun, a break, then tight and wider tenfold steps', () => {
    const [sun, near, far] = scale.parts;
    expect([sun.id, near.id, far.id]).toEqual(['sun', 'near', 'far']);
    expect(sun.x0).toBeLessThan(sun.x1);
    expect(sun.x1).toBeLessThan(near.x0);
    expect(near.x1).toBeCloseTo(far.x0, 9);
    expect(scale.break.x0).toBe(sun.x1);
    expect(scale.break.x1).toBe(near.x0);
  });

  it('is linear within the Sun piece, from nothing to two astronomical units: 1 au is its middle', () => {
    expect(SUN_PART.to).toBe(2 * AU);
    expect(scale.x(0)).toBeCloseTo(scale.parts[0].x0, 9);
    expect(scale.x(SUN_PART.to)).toBeCloseTo(scale.parts[0].x1, 9);
    expect(scale.x(AU)).toBeCloseTo((scale.parts[0].x0 + scale.parts[0].x1) / 2, 9);
  });

  it('places every tick by data: a share of the line from 1 ly to its end, the steps not equal', () => {
    const [, near] = scale.parts;
    const extent = scale.end - near.x0;
    expect(LINE_TICKS[0].distance).toBe(LY);
    expect(LINE_TICKS[0].share).toBe(0);
    for (let i = 1; i < LINE_TICKS.length; i++) {
      expect(LINE_TICKS[i].share).toBeGreaterThan(LINE_TICKS[i - 1].share);
      expect(LINE_TICKS[i].distance).toBeGreaterThan(LINE_TICKS[i - 1].distance);
    }
    for (const tick of LINE_TICKS) {
      expect(scale.x(tick.distance)).toBeCloseTo(near.x0 + tick.share * extent, 6);
    }
    // Between two ticks an object stands by the logarithm of its distance.
    const [a, b] = [LINE_TICKS[1], LINE_TICKS[2]];
    const d = Math.sqrt(a.distance * b.distance);
    expect(scale.x(d)).toBeCloseTo((scale.x(a.distance) + scale.x(b.distance)) / 2, 6);
    expect(scale.x(1e7 * LY) - scale.x(1e6 * LY)).toBeGreaterThan(
      scale.x(1e5 * LY) - scale.x(1e4 * LY),
    );
  });

  // Round 6 (owner): the empty stretches are shorter, and the width they free goes to the far end,
  // where JADES-GS-z14-0 and the microwave background must stand far enough apart for two heights.
  it('shortens the empty stretches and gives the room to the far end', () => {
    const [, near] = scale.parts;
    const f = (d) => (scale.x(d) - near.x0) / (scale.end - near.x0);
    // Before: Proxima to the Large Magellanic Cloud 0.245, Andromeda to SN 1994D 0.187, SN 1994D to
    // 3C 273 0.220, 30 Gly to the edge 0.027 of the line.
    expect(f(162e3 * LY) - f(4.25 * LY)).toBeLessThan(0.22);
    expect(f(56.3e6 * LY) - f(2.5e6 * LY)).toBeLessThan(0.15);
    expect(f(2.21e9 * LY) - f(56.3e6 * LY)).toBeLessThan(0.17);
    const far = f(EDGE.distance) - f(30e9 * LY);
    expect(far).toBeGreaterThan(0.12);
    expect(far).toBeLessThan(0.22);
    const distances = LINE_TICKS.map((t) => t.distance / LY);
    expect(distances).toContain(2e10);
    expect(distances).toContain(3e10);
  });

  it('ends beyond the edge of the observable universe, so that its bar fits', () => {
    expect(scale.x(EDGE.distance)).toBeLessThan(scale.end);
    expect(scale.x(1.45 * EDGE.distance)).toBeLessThan(scale.end);
    expect(scale.end).toBeLessThanOrEqual(1000);
  });

  it('keeps every position increasing with the distance', () => {
    const ds = [0, AU, 1.9 * AU, LY, 4 * LY, 1e3 * LY, 2e6 * LY, 1e9 * LY, EDGE.distance];
    const xs = ds.map((d) => scale.x(d));
    for (let i = 1; i < xs.length; i++) expect(xs[i]).toBeGreaterThan(xs[i - 1]);
  });

  it('refuses a distance in the break, where the line does not run', () => {
    expect(() => scale.x(100 * AU)).toThrow(RangeError);
    expect(() => scale.x(0.5 * LY)).toThrow(RangeError);
    expect(() => scale.x(-1)).toThrow(RangeError);
  });

  it('puts ticks at 1 au, 1 ly, 1 kly, 1 Mly and 1 Gly, each in its part', () => {
    expect(scale.ticks.map((tick) => tick.distance)).toEqual([
      AU,
      LY,
      1e3 * LY,
      1e6 * LY,
      1e9 * LY,
    ]);
    for (const tick of scale.ticks) expect(tick.x).toBeCloseTo(scale.x(tick.distance), 9);
    expect(scale.ticks.map((tick) => tick.minor).every((m) => Array.isArray(m))).toBe(true);
  });

  it('is the same picture on a wider stage, scaled', () => {
    // From 2000 px on: a narrower stage keeps room at the ends for a picture, in pixels.
    const wide = lineScale(4000);
    expect(wide.x(1e6 * LY) / lineScale(2000).x(1e6 * LY)).toBeCloseTo(2, 6);
  });

  it('keeps a picture of room at both ends of a narrow stage', () => {
    const narrow = lineScale(324);
    expect(narrow.parts[0].x0).toBeGreaterThanOrEqual(30);
    expect(324 - narrow.end).toBeGreaterThanOrEqual(30);
  });
});

describe('tickDistances: a tick at every tenfold step', () => {
  it('counts in astronomical units below a light year and in light years above', () => {
    expect(tickDistances(0.0026 * AU, 9.6 * AU)).toEqual([0.01 * AU, 0.1 * AU, AU]);
    expect(tickDistances(4 * LY, 1.2e4 * LY)).toEqual([10 * LY, 100 * LY, 1e3 * LY, 1e4 * LY]);
  });

  it('keeps the steps inside the range and in order', () => {
    const ticks = tickDistances(1e3 * LY, 1.3e8 * LY);
    expect(ticks[0]).toBe(1e3 * LY);
    expect(ticks.at(-1)).toBe(1e8 * LY);
    expect(ticks).toHaveLength(6);
  });

  it('needs a range from smaller to larger', () => {
    expect(() => tickDistances(5, 5)).toThrow(RangeError);
  });
});

describe('detailScale: the reach of a rung over the full width (SIM-022.4)', () => {
  const range = { from: 1e3 * LY, to: 1.3e8 * LY };
  const scale = detailScale(range, 800);

  it('gives the reach the full width between two short squeezed strips', () => {
    expect(scale.left.x0).toBe(0);
    expect(scale.left.x1).toBe(scale.core.x0);
    expect(scale.core.x1).toBe(scale.right.x0);
    expect(scale.right.x1).toBe(800);
    expect(scale.left.x1 - scale.left.x0).toBeLessThan(0.12 * 800);
    expect(scale.right.x1 - scale.right.x0).toBeLessThan(0.12 * 800);
    expect(scale.x(range.from)).toBeCloseTo(scale.core.x0, 9);
    expect(scale.x(range.to)).toBeCloseTo(scale.core.x1, 9);
  });

  it('is logarithmic within the reach: equal ratios, equal steps', () => {
    const a = scale.x(1e4 * LY) - scale.x(1e3 * LY);
    const b = scale.x(1e5 * LY) - scale.x(1e4 * LY);
    expect(a).toBeCloseTo(b, 9);
  });

  it('squeezes everything nearer and farther into the strips, in order', () => {
    const near = [1 * AU, 0.01 * LY, 10 * LY, 500 * LY].map((d) => scale.x(d));
    for (const x of near) {
      expect(x).toBeGreaterThanOrEqual(scale.left.x0);
      expect(x).toBeLessThan(scale.left.x1);
    }
    expect([...near].sort((p, q) => p - q)).toEqual(near);
    const far = [2e8 * LY, 3e9 * LY, EDGE.distance].map((d) => scale.x(d));
    for (const x of far) {
      expect(x).toBeGreaterThan(scale.right.x0);
      expect(x).toBeLessThanOrEqual(scale.right.x1);
    }
    expect([...far].sort((p, q) => p - q)).toEqual(far);
    expect(scale.x(EDGE.distance)).toBeCloseTo(800, 9);
  });

  it('has a tick at every tenfold step of the reach, each on the axis', () => {
    expect(scale.ticks.map((t) => t.distance)).toEqual(tickDistances(range.from, range.to));
    for (const tick of scale.ticks) {
      expect(tick.x).toBeGreaterThanOrEqual(scale.core.x0);
      expect(tick.x).toBeLessThanOrEqual(scale.core.x1);
    }
  });

  it('refuses a reach that is not from smaller to larger, or a distance beyond the edge', () => {
    expect(() => detailScale({ from: 5, to: 5 }, 800)).toThrow(RangeError);
    expect(() => scale.x(0)).toThrow(RangeError);
    expect(() => scale.x(2 * EDGE.distance)).toThrow(RangeError);
  });
});
