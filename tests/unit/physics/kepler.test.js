import { describe, it, expect } from 'vitest';
import { solveKepler, orbitalPlanePosition, toEcliptic } from '../../../site/lib/physics/kepler.js';

const RAD = Math.PI / 180;
const residual = (E, M, e) => Math.abs(E - e * Math.sin(E) - M);

/** Area swept between mean anomalies m0 and m1 as a polygon fan from the focus. */
function fanArea(e, m0, m1, n) {
  let area = 0;
  let p = orbitalPlanePosition({ semiMajorAxis: 1, eccentricity: e, meanAnomaly: m0 });
  for (let i = 1; i <= n; i++) {
    const meanAnomaly = m0 + ((m1 - m0) * i) / n;
    const q = orbitalPlanePosition({ semiMajorAxis: 1, eccentricity: e, meanAnomaly });
    area += (p.x * q.y - p.y * q.x) / 2;
    p = q;
  }
  return area;
}
/** Richardson extrapolation: the polygon error falls with the square of the step. */
const sweptArea = (e, m0, m1) => (4 * fanArea(e, m0, m1, 40000) - fanArea(e, m0, m1, 20000)) / 3;

describe('Kepler equation: worked example', () => {
  // R. E. Deakin, "Solutions of Kepler's Equation", 2017, Example 3, p. 6 (opened 2026-12-02):
  // M = 7 deg, e = 0.999, E = 52.270261528 deg. The paper attributes the example to another
  // work, which was not checked. Printed precision is about 1e-11 rad; tolerance 1e-9 rad.
  it('M = 7 deg, e = 0.999 gives E = 52.270261528 deg within 1e-9 rad', () => {
    expect(Math.abs(solveKepler(7 * RAD, 0.999) - 52.270261528 * RAD)).toBeLessThan(1e-9);
  });
});

describe('Kepler equation: convergence', () => {
  it('satisfies the equation for eccentricities 0 to 0.95 and 0.999 at all mean anomalies', () => {
    for (const e of [0, 0.01, 0.0167, 0.0934, 0.3, 0.6, 0.8, 0.95, 0.999]) {
      for (let k = -720; k <= 720; k++) {
        const M = k * 0.7 * RAD;
        expect(residual(solveKepler(M, e), M, e), `e=${e} M=${M}`).toBeLessThan(1e-11);
      }
    }
  });

  it('keeps E in the same revolution as M', () => {
    const E = solveKepler(10 * Math.PI + 1, 0.5);
    expect(Math.abs(E - (10 * Math.PI + 1))).toBeLessThanOrEqual(0.5);
  });

  it('circular limit: E equals M and the radius equals a', () => {
    for (const M of [-3, -1, 0, 0.5, 2, 3]) {
      expect(solveKepler(M, 0)).toBeCloseTo(M, 14);
      const p = orbitalPlanePosition({ semiMajorAxis: 7, eccentricity: 0, meanAnomaly: M });
      expect(Math.hypot(p.x, p.y)).toBeCloseTo(7, 12);
    }
  });

  it('apsides: a(1-e) at M = 0 and a(1+e) at M = 180 deg', () => {
    const orbit = { semiMajorAxis: 10, eccentricity: 0.4 };
    const peri = orbitalPlanePosition({ ...orbit, meanAnomaly: 0 });
    const apo = orbitalPlanePosition({ ...orbit, meanAnomaly: Math.PI });
    expect(peri.x).toBeCloseTo(6, 12);
    expect(peri.y).toBeCloseTo(0, 12);
    expect(apo.x).toBeCloseTo(-14, 12);
    expect(apo.y).toBeCloseTo(0, 12);
  });

  it('rejects an eccentricity outside [0, 1) and non-finite input', () => {
    for (const e of [-0.1, 1, 1.5, NaN, Infinity]) {
      expect(() => solveKepler(1, e)).toThrow(RangeError);
    }
    expect(() => solveKepler(NaN, 0.1)).toThrow(RangeError);
    expect(() => solveKepler(Infinity, 0.1)).toThrow(RangeError);
  });
});

describe('Kepler orbit: equal areas in equal times', () => {
  // Analytic property of the two-body orbit; relative tolerance 1e-9 (contract).
  it('equal steps of mean anomaly sweep equal areas', () => {
    for (const e of [0.0934, 0.5, 0.95]) {
      const step = 0.3;
      const expected = (step / 2) * Math.sqrt(1 - e * e); // fraction of the area pi a b
      for (const m0 of [-0.15, 0.7, 1.9, 2.99, 4.5]) {
        const area = sweptArea(e, m0, m0 + step);
        expect(Math.abs(area / expected - 1), `e=${e} m0=${m0}`).toBeLessThan(1e-9);
      }
    }
  });
});

describe('Kepler orbit: rotation to the ecliptic', () => {
  const close = (v, w) => v.forEach((x, i) => expect(x).toBeCloseTo(w[i], 12));
  const flat = { inclination: 0, argumentOfPerihelion: 0, node: 0 };

  it('identity when all angles are zero', () => {
    close(toEcliptic({ x: 3, y: 4 }, flat), [3, 4, 0]);
  });

  it('a node of 90 deg turns the x axis into the y axis', () => {
    close(toEcliptic({ x: 1, y: 0 }, { ...flat, node: Math.PI / 2 }), [0, 1, 0]);
  });

  it('inclination 90 deg with perihelion 90 deg past the node lifts perihelion to the pole', () => {
    const angles = { inclination: Math.PI / 2, argumentOfPerihelion: Math.PI / 2, node: 0 };
    close(toEcliptic({ x: 1, y: 0 }, angles), [0, 0, 1]);
    close(toEcliptic({ x: 0, y: 1 }, angles), [-1, 0, 0]);
  });

  it('preserves length', () => {
    const v = toEcliptic({ x: 3, y: 4 }, { inclination: 0.3, argumentOfPerihelion: 1.1, node: 2 });
    expect(Math.hypot(...v)).toBeCloseTo(5, 12);
  });
});
