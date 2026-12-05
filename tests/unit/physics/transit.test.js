import { describe, it, expect } from 'vitest';
import {
  blockedArea,
  blockedFraction,
  centralDuration,
  depthAt,
  depthOfRadii,
  discOverlapArea,
  orbitalSpeed,
  sceneAt,
  transitSpan,
} from '../../../site/lib/physics/transit.js';

// An independent reference for projected areas: the star's disc is cut into small squares and
// each square's centre is asked how much light is stopped there. Nothing of the model is used.
function counted({ starRadius, discs, ring }, cells = 1500) {
  const reach = [...discs.map((d) => ({ x: d.x, y: d.y, w: d.radius, h: d.radius }))];
  if (ring) {
    const outer = Math.max(...ring.bands.map((b) => b.outer));
    reach.push({ x: ring.x, y: ring.y, w: outer, h: outer * Math.sin(ring.tilt) });
  }
  const low = (k, s) => Math.max(-starRadius, Math.min(...reach.map((r) => r[k] - r[s])));
  const high = (k, s) => Math.min(starRadius, Math.max(...reach.map((r) => r[k] + r[s])));
  const [x0, x1, y0, y1] = [low('x', 'w'), high('x', 'w'), low('y', 'h'), high('y', 'h')];
  if (x1 <= x0 || y1 <= y0) return 0;
  const [dx, dy] = [(x1 - x0) / cells, (y1 - y0) / cells];
  let sum = 0;
  for (let i = 0; i < cells; i++) {
    const x = x0 + (i + 0.5) * dx;
    for (let j = 0; j < cells; j++) {
      const y = y0 + (j + 0.5) * dy;
      if (x * x + y * y > starRadius * starRadius) continue;
      if (discs.some((d) => (x - d.x) ** 2 + (y - d.y) ** 2 <= d.radius ** 2)) {
        sum += 1;
        continue;
      }
      if (!ring) continue;
      const r = Math.hypot(x - ring.x, (y - ring.y) / Math.sin(ring.tilt));
      const band = ring.bands.find((b) => r >= b.inner && r <= b.outer);
      if (band) sum += band.opacity;
    }
  }
  return sum * dx * dy;
}

const close = (actual, expected, relative) =>
  expect(Math.abs(actual / expected - 1), `${actual} against ${expected}`).toBeLessThan(relative);

describe('overlap of two discs (analytic)', () => {
  it('limits: apart, touching, one inside the other', () => {
    expect(discOverlapArea(1, 0.1, 2)).toBe(0);
    expect(discOverlapArea(1, 0.1, 1.1)).toBe(0);
    expect(discOverlapArea(1, 0.1, 0)).toBeCloseTo(Math.PI * 0.01, 15);
    expect(discOverlapArea(1, 0.1, 0.9)).toBeCloseTo(Math.PI * 0.01, 12);
    expect(discOverlapArea(0.1, 1, 0.3)).toBeCloseTo(Math.PI * 0.01, 15);
  });

  // Analytic reference: two equal circles one radius apart, 2r²(π/3 - √3/4).
  it('textbook case: equal discs one radius apart', () => {
    expect(discOverlapArea(2, 2, 2)).toBeCloseTo(8 * (Math.PI / 3 - Math.sqrt(3) / 4), 12);
  });

  // SIM-005 reference table: ingress and egress against numerical integration. 1500 cells a side
  // put the counted area within about 2e-4 of the truth.
  it.each([0.92, 0.98, 1, 1.03, 1.08])('agrees with counting during ingress, d = %s', (d) => {
    const scene = { starRadius: 1, discs: [{ x: d, y: 0, radius: 0.1 }] };
    close(discOverlapArea(1, 0.1, d), counted(scene), 2e-3);
  });

  it('refuses radii and distances that are not lengths', () => {
    expect(() => discOverlapArea(0, 1, 1)).toThrow(RangeError);
    expect(() => discOverlapArea(1, -1, 1)).toThrow(RangeError);
    expect(() => discOverlapArea(1, 1, -1)).toThrow(RangeError);
    expect(() => discOverlapArea(1, 1, NaN)).toThrow(RangeError);
  });
});

describe('blocked area of a planet with a moon', () => {
  const disc = (x, radius, y = 0) => ({ x, y, radius });

  it('two separate discs on the star add up', () => {
    const scene = { starRadius: 1, discs: [disc(0.2, 0.09), disc(-0.3, 0.065)] };
    expect(blockedArea(scene)).toBeCloseTo(Math.PI * (0.09 ** 2 + 0.065 ** 2), 14);
  });

  it.each([
    ['moon over the planet', [disc(0.1, 0.09), disc(0.16, 0.065, 0.03)]],
    ['both over the limb and over each other', [disc(0.99, 0.09), disc(0.95, 0.065, 0.04)]],
    ['moon behind the planet entirely', [disc(0.1, 0.09), disc(0.11, 0.02)]],
    ['one on the limb, one off the star', [disc(1.02, 0.09), disc(1.3, 0.065)]],
  ])('%s: the union, as counted', (_name, discs) => {
    const scene = { starRadius: 1, discs };
    close(blockedArea(scene), counted(scene), 3e-3);
  });

  it('nothing on the star blocks nothing', () => {
    expect(blockedArea({ starRadius: 1, discs: [disc(2, 0.1), disc(2.05, 0.1)] })).toBe(0);
  });
});

describe('blocked area of a planet with a ring', () => {
  const ringed = (x, tilt = Math.PI / 6) => ({
    starRadius: 1,
    discs: [{ x, y: 0, radius: 0.07 }],
    ring: { x, y: 0, tilt, bands: [{ inner: 0.13, outer: 0.25, opacity: 0.5 }] },
  });

  // Analytic limit: the whole ring on the star and clear of the planet.
  it('on the star, clear of the planet: disc plus opacity times the ring ellipse', () => {
    // Opened to 40 degrees, the inner edge passes outside the planet on every side.
    const tilt = (40 * Math.PI) / 180;
    const expected = Math.PI * (0.07 ** 2 + 0.5 * (0.25 ** 2 - 0.13 ** 2) * Math.sin(tilt));
    close(blockedArea(ringed(0.2, tilt)), expected, 1e-4);
  });

  it.each([-1.2, -1.05, -0.95, 0.9, 1.1])('over the limb at x = %s: as counted', (x) => {
    close(blockedArea(ringed(x)), counted(ringed(x)), 3e-3);
  });

  // A nearly closed ring lies partly across the planet, which hides that part of it.
  it('across the planet: the overlap is counted once', () => {
    const scene = ringed(0.1, (8 * Math.PI) / 180);
    close(blockedArea(scene), counted(scene), 3e-3);
  });

  it('a ring seen edge on adds nothing, and off the star blocks nothing', () => {
    expect(blockedArea(ringed(0, 0))).toBeCloseTo(Math.PI * 0.07 ** 2, 14);
    expect(blockedArea(ringed(3))).toBe(0);
  });

  it('the blocked fraction is the area over that of the star, whatever the unit', () => {
    const big = {
      starRadius: 7e8,
      discs: [{ x: 7e7, y: 0, radius: 0.07 * 7e8 }],
      ring: {
        x: 7e7,
        y: 0,
        tilt: Math.PI / 6,
        bands: [{ inner: 0.13 * 7e8, outer: 0.25 * 7e8, opacity: 0.5 }],
      },
    };
    close(blockedFraction(big), blockedArea(ringed(0.1)) / Math.PI, 1e-9);
  });
});

describe('orbit, duration and the course of a transit', () => {
  it('the speed on a circle is its length over the period', () => {
    expect(orbitalSpeed(1, 2 * Math.PI)).toBeCloseTo(1, 15);
    expect(() => orbitalSpeed(0, 1)).toThrow(RangeError);
    expect(() => orbitalSpeed(1, 0)).toThrow(RangeError);
  });

  it('the duration of a central transit is the diameter of the star over the speed', () => {
    expect(centralDuration(10, 4)).toBe(5);
    expect(() => centralDuration(10, 0)).toThrow(RangeError);
  });

  // SIM-005.3
  it('the central depth of a uniform disc is (Rp/Rs) squared', () => {
    expect(depthOfRadii(1, 10)).toBeCloseTo(0.01, 15);
    expect(() => depthOfRadii(1, 0)).toThrow(RangeError);
  });

  const system = {
    star: { radius: 100 },
    planet: { radius: 10 },
    orbit: { semiMajorAxis: 1000, period: 2000 * Math.PI },
    moon: { radius: 5, offset: -60 },
  };

  it('the planet crosses at the orbital speed, with the moon at its offset', () => {
    const scene = sceneAt(system, 30);
    expect(scene.discs).toEqual([
      { x: 30, y: 0, radius: 10 },
      { x: -30, y: 0, radius: 5 },
    ]);
    expect(scene.ring).toBeUndefined();
  });

  it('first and last contact take in every body', () => {
    // The planet leads: first contact is its own, last contact is the trailing moon's.
    expect(transitSpan(system)).toEqual({ first: -110, last: 165 });
  });

  it('the ring can be left out, and widens the span when it is there', () => {
    const ringed = {
      ...system,
      moon: undefined,
      ring: { tilt: Math.PI / 6, bands: [{ inner: 15, outer: 25, opacity: 0.5 }] },
    };
    expect(transitSpan(ringed)).toEqual({ first: -125, last: 125 });
    expect(transitSpan(ringed, { rings: false })).toEqual({ first: -110, last: 110 });
    expect(sceneAt(ringed, 0, { rings: false }).ring).toBeUndefined();
    expect(depthAt(ringed, 0, { rings: false })).toBeCloseTo(0.01, 14);
    expect(depthAt(ringed, 0)).toBeGreaterThan(0.011);
  });

  it('depth is zero before first contact and after last contact', () => {
    expect(depthAt(system, -111)).toBe(0);
    expect(depthAt(system, 166)).toBe(0);
    expect(depthAt(system, 40)).toBeCloseTo(0.01 + 0.0025, 14);
  });
});
