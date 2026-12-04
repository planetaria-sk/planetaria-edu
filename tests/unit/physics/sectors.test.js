import { describe, it, expect } from 'vitest';
import {
  BOUNDARY_SEGMENTS,
  equalTimePair,
  orbitalPeriod,
  speedAt,
  sweptSector,
} from '../../../site/lib/physics/sectors.js';
import { orbitalPlanePosition } from '../../../site/lib/physics/kepler.js';
import { AU, DAY } from '../_helpers/orbit.js';

// Reference values opened 2026-12-03. Area of a sector from the focus, A = (a b / 2) dM:
// orbital-mechanics.space/time-since-periapsis-and-keplers-equation/elliptical-orbits/.
// Area of the ellipse, pi a b: mathworld.wolfram.com/Ellipse.html.
const ECCENTRICITIES = [0, 0.0167, 0.2056, 0.5, 0.8];
const INTERVALS = [15, 30, 60, 90]; // days
const YEAR = 365.2568983; // days, the period of an orbit of 1 au
const orbit = (eccentricity) => ({ semiMajorAxis: AU, eccentricity });
const semiMinor = (e) => AU * Math.sqrt(1 - e * e);

/** Area enclosed by a closed polygon (shoelace). */
function polygonArea(points) {
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const q = points[(i + 1) % points.length];
    twice += p.x * q.y - p.y * q.x;
  }
  return twice / 2;
}

/**
 * Area swept from the focus between two mean anomalies, integrated numerically from positions
 * (fan of triangles, Richardson extrapolation). Independent of the analytic formula under test.
 */
function integrated(e, from, to) {
  const fan = (n) => {
    const points = [{ x: 0, y: 0 }];
    for (let i = 0; i <= n; i++) {
      const meanAnomaly = from + ((to - from) * i) / n;
      points.push(orbitalPlanePosition({ ...orbit(e), meanAnomaly }));
    }
    return polygonArea(points);
  };
  return (4 * fan(40000) - fan(20000)) / 3;
}

const settings = ECCENTRICITIES.flatMap((e) => INTERVALS.map((days) => [e, days]));

describe('swept sector: area', () => {
  // Relative 1e-9: the error of the extrapolated integration.
  it.each(settings)('e = %s, %s d: analytic area agrees with the integrated one', (e, days) => {
    const pair = equalTimePair({ ...orbit(e), fraction: days / YEAR });
    for (const name of ['perihelion', 'aphelion']) {
      const s = pair?.[name];
      expect(Math.abs(s?.area / integrated(e, s?.from, s?.to) - 1), name).toBeLessThan(1e-9);
    }
  });

  it('is a b dM / 2', () => {
    const s = sweptSector({ ...orbit(0.5), from: 0.4, to: 1.7 });
    expect(Math.abs(s?.area / ((AU * semiMinor(0.5) * 1.3) / 2) - 1)).toBeLessThan(1e-12);
  });

  it('is zero for an empty interval', () => {
    expect(sweptSector({ ...orbit(0.5), from: 0.4, to: 0.4 })?.area).toBe(0);
  });
});

describe('swept sector: boundary', () => {
  it('starts at the focus and runs along the ellipse from one anomaly to the other', () => {
    const e = 0.5;
    const s = sweptSector({ ...orbit(e), from: -0.3, to: 1.1 });
    expect(BOUNDARY_SEGMENTS).toBe(720);
    expect(s?.points).toHaveLength(BOUNDARY_SEGMENTS + 2);
    expect(s?.points?.[0]).toEqual({ x: 0, y: 0 });
    for (const [index, meanAnomaly] of [
      [1, -0.3],
      [BOUNDARY_SEGMENTS + 1, 1.1],
    ]) {
      const at = orbitalPlanePosition({ ...orbit(e), meanAnomaly });
      expect(Math.abs(s?.points?.[index].x - at.x) / AU).toBeLessThan(1e-12);
      expect(Math.abs(s?.points?.[index].y - at.y) / AU).toBeLessThan(1e-12);
    }
    for (const { x, y } of s?.points?.slice(1) ?? []) {
      expect(Math.abs(((x + AU * e) / AU) ** 2 + (y / semiMinor(e)) ** 2 - 1)).toBeLessThan(1e-12);
    }
  });

  // Relative 1e-5: the chords of 720 segments (worst measured 6.5e-6).
  it.each(settings)('e = %s, %s d: the drawn boundary encloses the analytic area', (e, days) => {
    const pair = equalTimePair({ ...orbit(e), fraction: days / YEAR });
    for (const name of ['perihelion', 'aphelion']) {
      const s = pair?.[name];
      expect(Math.abs(polygonArea(s?.points ?? []) / s?.area - 1), name).toBeLessThan(1e-5);
    }
  });
});

describe('equal-time pair', () => {
  it('is centred on perihelion and aphelion with one span of mean anomaly', () => {
    const fraction = 60 / YEAR;
    const pair = equalTimePair({ ...orbit(0.5), fraction });
    expect(pair?.perihelion.from).toBeCloseTo(-Math.PI * fraction, 14);
    expect(pair?.perihelion.to).toBeCloseTo(Math.PI * fraction, 14);
    expect(pair?.aphelion.from).toBeCloseTo(Math.PI * (1 - fraction), 14);
    expect(pair?.aphelion.to).toBeCloseTo(Math.PI * (1 + fraction), 14);
  });

  // Kepler's second law (science.nasa.gov/solar-system/orbits-and-keplers-laws/).
  it.each(settings)('e = %s, %s d: the two integrated areas are equal', (e, days) => {
    const pair = equalTimePair({ ...orbit(e), fraction: days / YEAR });
    const area = (s) => integrated(e, s?.from, s?.to);
    expect(Math.abs(area(pair?.perihelion) / area(pair?.aphelion) - 1)).toBeLessThan(1e-9);
  });

  it.each(ECCENTRICITIES)('e = %s: sectors over one period add up to pi a b', (e) => {
    let sum = 0;
    const turn = 2 * Math.PI;
    for (let i = 0; i < 7; i++) {
      sum += sweptSector({ ...orbit(e), from: (turn * i) / 7, to: (turn * (i + 1)) / 7 })?.area;
    }
    expect(Math.abs(sum / (Math.PI * AU * semiMinor(e)) - 1)).toBeLessThan(1e-9);
  });
});

describe('speed and period', () => {
  // NASA planetary fact sheets, opened 2026-12-03 (nssdc.gsfc.nasa.gov/planetary/factsheet/
  // earthfact.html and mercuryfact.html): semimajor axis, eccentricity, max and min orbital
  // velocity. Tolerance 0.01 km/s: half the last printed digit plus the rounding of e.
  it.each([
    ['Earth', 149.598e9, 0.0167, 30290, 29290],
    ['Mercury', 57.909e9, 0.2056, 58970, 38860],
  ])('%s at perihelion and aphelion', (_name, semiMajorAxis, eccentricity, fast, slow) => {
    const at = (meanAnomaly) => speedAt({ semiMajorAxis, eccentricity, meanAnomaly });
    expect(Math.abs(at(0) - fast)).toBeLessThan(10);
    expect(Math.abs(at(Math.PI) - slow)).toBeLessThan(10);
  });

  // Angular momentum at the apsides: v_p / v_a = r_a / r_p = (1 + e) / (1 - e).
  it.each(ECCENTRICITIES)('e = %s: perihelion over aphelion speed is (1+e)/(1-e)', (e) => {
    const ratio =
      speedAt({ ...orbit(e), meanAnomaly: 0 }) / speedAt({ ...orbit(e), meanAnomaly: Math.PI });
    expect(Math.abs(ratio / ((1 + e) / (1 - e)) - 1)).toBeLessThan(1e-12);
  });

  // NASA Earth fact sheet: sidereal period 365.256 d. Its semimajor axis differs from 1 au by
  // too little to matter at 0.005 d.
  it('an orbit of 1 au takes 365.256 d', () => {
    expect(Math.abs(orbitalPeriod(AU) / DAY - 365.256)).toBeLessThan(0.005);
  });
});

describe('circle, e = 0', () => {
  it('the two sectors are the same shape, turned half way round', () => {
    const pair = equalTimePair({ ...orbit(0), fraction: 60 / YEAR });
    expect(pair?.aphelion.points).toHaveLength(BOUNDARY_SEGMENTS + 2);
    pair?.aphelion.points.forEach((p, i) => {
      const q = pair.perihelion.points[i];
      expect(Math.hypot(p.x + q.x, p.y + q.y) / AU).toBeLessThan(1e-12);
    });
  });

  it('the speed is the same everywhere', () => {
    const first = speedAt({ ...orbit(0), meanAnomaly: 0 });
    for (const meanAnomaly of [0.7, 2, Math.PI, 5]) {
      expect(Math.abs(speedAt({ ...orbit(0), meanAnomaly }) / first - 1)).toBeLessThan(1e-12);
    }
  });
});

describe('input', () => {
  it('refuses a bad orbit', () => {
    for (const eccentricity of [-0.1, 1, NaN]) {
      expect(() => sweptSector({ ...orbit(eccentricity), from: 0, to: 1 })).toThrow(RangeError);
      expect(() => speedAt({ ...orbit(eccentricity), meanAnomaly: 0 })).toThrow(RangeError);
    }
    for (const semiMajorAxis of [0, -1, NaN, Infinity]) {
      expect(() => orbitalPeriod(semiMajorAxis)).toThrow(RangeError);
      expect(() => sweptSector({ semiMajorAxis, eccentricity: 0, from: 0, to: 1 })).toThrow(
        RangeError,
      );
    }
  });

  it('refuses a bad interval', () => {
    for (const [from, to] of [
      [1, 0],
      [NaN, 1],
      [0, Infinity],
      [0, 7],
    ]) {
      expect(() => sweptSector({ ...orbit(0.5), from, to })).toThrow(RangeError);
    }
    for (const fraction of [0, -0.1, 0.5, NaN]) {
      expect(() => equalTimePair({ ...orbit(0.5), fraction })).toThrow(RangeError);
    }
    for (const segments of [0, 1.5]) {
      expect(() => sweptSector({ ...orbit(0.5), from: 0, to: 1, segments })).toThrow(RangeError);
    }
  });
});
