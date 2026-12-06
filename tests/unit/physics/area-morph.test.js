import { describe, it, expect } from 'vitest';
import { morphToRectangle } from '../../../site/lib/physics/area-morph.js';
import { equalTimePair } from '../../../site/lib/physics/sectors.js';

// SIM-003.6, form (c): every intermediate shape has exactly the area of its sector. The reference
// is the analytic area a b dM / 2 of the sector (sectors.js, tested against numerical
// integration); the area of each outline is found here by the shoelace formula.
const YEAR = 365.2568983; // days
const WIDTH = 0.8;
const NAMES = ['perihelion', 'aphelion'];

/** Area enclosed by a closed polygon. */
function area(points) {
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    twice += p.x * q.y - p.y * q.x;
  }
  return Math.abs(twice / 2);
}

/**
 * A sector as the comparison places it: drawn with y downwards (or upwards), with the rectangle
 * below it, in units of the semi-major axis.
 */
function placed(eccentricity, days, name, flip = -1) {
  const sector = equalTimePair({ semiMajorAxis: 1, eccentricity, fraction: days / YEAR })[name];
  const boundary = sector.points.map((p) => ({ x: p.x, y: flip * p.y }));
  const xs = boundary.map((p) => p.x);
  const centre = (Math.min(...xs) + Math.max(...xs)) / 2;
  const height = sector.area / WIDTH;
  const rect = { x: centre - WIDTH / 2, y: flip < 0 ? 2 : -3, width: WIDTH, height };
  return { sector, boundary, rect };
}

const morph = ({ boundary, rect }, progress) => morphToRectangle({ boundary, rect, progress });

const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

/**
 * Whether any two sides of a closed outline cross one another. Sides of no length are left out,
 * and so are sides that follow one another. The sides are taken in the order of their left ends,
 * so that a side is set against only those whose span in x meets its own: the pairs that are
 * left out cannot cross, and the others are judged as before.
 */
function crossesItself(points) {
  const q = points.filter((a, i) => {
    const b = points[(i + 1) % points.length];
    return Math.hypot(a.x - b.x, a.y - b.y) > 1e-12;
  });
  const sides = q
    .map((a, i) => {
      const b = q[(i + 1) % q.length];
      return {
        i,
        a,
        b,
        x0: Math.min(a.x, b.x),
        x1: Math.max(a.x, b.x),
        y0: Math.min(a.y, b.y),
        y1: Math.max(a.y, b.y),
      };
    })
    .sort((m, n) => m.x0 - n.x0);
  for (let k = 0; k < sides.length; k++) {
    const { i: first, a, b, x1, y0, y1 } = sides[k];
    for (let l = k + 1; l < sides.length && sides[l].x0 <= x1; l++) {
      const { i: second, a: c, b: d, y0: v0, y1: v1 } = sides[l];
      const [low, high] = first < second ? [first, second] : [second, first];
      if (high - low < 2 || (low === 0 && high === sides.length - 1)) continue;
      if (v1 < y0 || v0 > y1) continue;
      if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
    }
  }
  return false;
}

const PROGRESS = Array.from({ length: 21 }, (_, i) => i / 20);

describe('area-preserving transformation of a sector into a rectangle', () => {
  // Relative 1e-5: the chords of the drawn boundary of 720 segments (worst measured 6.5e-6).
  it('has the analytic area of its sector at every step, over the whole range', () => {
    const failures = [];
    let cases = 0;
    for (let e = 0; e <= 80; e++) {
      for (const days of [15, 90]) {
        for (const name of NAMES) {
          const given = placed(e / 100, days, name);
          for (const progress of PROGRESS) {
            const error = Math.abs(area(morph(given, progress)) / given.sector.area - 1);
            cases += 1;
            if (!(error < 1e-5)) failures.push(`e=${e / 100} ${days} d ${name} ${progress}`);
          }
        }
      }
    }
    expect(cases).toBe(81 * 2 * 2 * 21);
    expect(failures.slice(0, 5)).toEqual([]);
  }, 60000);

  // Relative 1e-12: floating point. The area goes evenly from that of the drawn boundary to that
  // of the rectangle, which differ by the chords alone.
  it('goes evenly from the area of the drawn boundary to that of the rectangle', () => {
    const given = placed(0.8, 90, 'perihelion');
    const from = area(given.boundary);
    const to = given.rect.width * given.rect.height;
    for (const progress of [0.1, 0.37, 0.5, 0.93]) {
      const expected = from + (to - from) * progress;
      expect(Math.abs(area(morph(given, progress)) / expected - 1)).toBeLessThan(1e-12);
    }
  });

  it('never crosses itself on the way', () => {
    const failures = [];
    for (let e = 0; e <= 80; e += 4) {
      for (const days of [15, 90]) {
        for (const name of NAMES) {
          const given = placed(e / 100, days, name);
          for (const progress of PROGRESS) {
            const outline = morph(given, progress);
            if (outline.length < 700 || crossesItself(outline)) {
              failures.push(`e=${e / 100} ${days} d ${name} ${progress}`);
            }
          }
        }
      }
    }
    expect(failures.slice(0, 5)).toEqual([]);
  }, 120000);

  it('can tell an outline that crosses itself', () => {
    const bow = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ];
    expect(crossesItself(bow)).toBe(true);
  });

  // SIM-003.4: at the start it is the computed boundary of the sector, nothing else.
  it.each([-1, 1])('starts as the boundary of the sector exactly (y %s)', (flip) => {
    for (const name of NAMES) {
      const given = placed(0.5, 60, name, flip);
      const outline = morph(given, 0);
      // The focus is met twice: it will open into one side of the rectangle.
      expect(outline).toHaveLength(given.boundary.length + 1);
      expect(outline.slice(0, -1)).toEqual(given.boundary);
      expect(outline.at(-1)).toEqual(given.boundary[0]);
    }
  });

  it.each([-1, 1])('ends as the rectangle exactly (y %s)', (flip) => {
    for (const name of NAMES) {
      const given = placed(0.8, 90, name, flip);
      const outline = morph(given, 1);
      const { x, y, width, height } = given.rect;
      expect(outline, name).toHaveLength(given.boundary.length + 1);
      for (const corner of [
        { x, y },
        { x: x + width, y },
        { x: x + width, y: y + height },
        { x, y: y + height },
      ]) {
        expect(outline, name).toContainEqual(corner);
      }
      for (const p of outline) expect([x, x + width]).toContain(p.x);
      // The arc becomes the side it faces, the focus the other one.
      const arcRight = name === 'perihelion';
      expect(outline[0].x).toBe(arcRight ? x : x + width);
      for (const p of outline.slice(1, -1)) expect(p.x).toBe(arcRight ? x + width : x);
      expect(Math.abs(area(outline) / (width * height) - 1)).toBeLessThan(1e-12);
    }
  });

  it('leaves its inputs as they were', () => {
    const given = placed(0.5, 60, 'perihelion');
    const copy = structuredClone(given);
    morph(given, 0.5);
    expect(given).toEqual(copy);
  });

  it('refuses a bad outline, rectangle or progress', () => {
    const given = placed(0.5, 60, 'perihelion');
    for (const bad of [
      { boundary: given.boundary.slice(0, 2) },
      { rect: { ...given.rect, width: 0 } },
      { rect: { ...given.rect, height: -1 } },
      { rect: { ...given.rect, x: NaN } },
      { progress: -0.1 },
      { progress: 1.1 },
      { progress: NaN },
    ]) {
      expect(() => morphToRectangle({ ...given, progress: 0.5, ...bad })).toThrow(RangeError);
    }
  });
});
