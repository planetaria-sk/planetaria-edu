import { describe, it, expect } from 'vitest';
import { propagate, orbitEllipse } from '../../../site/lib/physics/two-body.js';
import { lambert } from '../../../site/lib/physics/lambert.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { AU, DAY, at, norm, sub } from '../_helpers/orbit.js';
import { GM, cross, energy } from '../_helpers/transfer.js';

const circle = Math.sqrt(GM / AU);
const START = { position: [AU, 0, 0], velocity: [0, 1.1 * circle, 0.05 * circle] };
const period = (state) => {
  const a = -GM / (2 * energy(state.position, state.velocity));
  return 2 * Math.PI * Math.sqrt(a ** 3 / GM);
};
const near = (actual, expected, tolerance) => {
  expect(actual).toHaveLength(3);
  expect(norm(sub(actual, expected))).toBeLessThan(tolerance);
};

describe('two-body: propagation of a state vector', () => {
  it('no time gives the start', () => {
    const s = propagate(START, 0, GM);
    near(s.position, START.position, 1e-3);
    near(s.velocity, START.velocity, 1e-9);
  });

  it('one period gives the start again', () => {
    const s = propagate(START, period(START), GM);
    near(s.position, START.position, 1);
    near(s.velocity, START.velocity, 1e-6);
  });

  it('goes back as well as forward', () => {
    const later = propagate(START, 100 * DAY, GM);
    near(propagate(later, -100 * DAY, GM).position, START.position, 1);
    expect(norm(sub(later.position, START.position))).toBeGreaterThan(AU);
  });

  it('circular limit: a quarter period turns by a quarter', () => {
    const s = { position: [AU, 0, 0], velocity: [0, circle, 0] };
    near(propagate(s, period(s) / 4, GM).position, [0, AU, 0], 1);
  });

  it('conserves energy and angular momentum', () => {
    const e = energy(START.position, START.velocity);
    const h = cross(START.position, START.velocity);
    for (const days of [1, 50, 200, 400]) {
      const s = propagate(START, days * DAY, GM);
      expect(energy(s.position, s.velocity) / e).toBeCloseTo(1, 10);
      near(cross(s.position, s.velocity), h, norm(h) * 1e-10);
    }
  });

  it("uses the Sun's gravitational parameter when none is given", () => {
    expect(propagate(START, DAY)).toEqual(propagate(START, DAY, GM));
    expect(propagate(START, DAY).position).toHaveLength(3);
  });

  it('refuses an unbound state', () => {
    const fast = { position: [AU, 0, 0], velocity: [0, 1.5 * circle, 0] };
    expect(() => propagate(fast, DAY, GM)).toThrow(/unbound/);
  });

  it('rejects input that is not finite', () => {
    expect(() => propagate(START, NaN, GM)).toThrow(RangeError);
    expect(() => propagate({ ...START, position: [0, 0, 0] }, DAY, GM)).toThrow(RangeError);
    expect(() => propagate(START, DAY, -1)).toThrow(RangeError);
  });
});

describe('two-body: the whole ellipse, from the same state', () => {
  it('starts at the state, closes, and lies on one orbit', () => {
    const points = orbitEllipse(START, 360, GM);
    expect(points).toHaveLength(361);
    near(points[0], START.position, 1);
    near(points[360], START.position, 1);
    const normal = cross(START.position, START.velocity);
    for (const p of points) {
      expect(Math.abs(p[0] * normal[0] + p[1] * normal[1] + p[2] * normal[2])).toBeLessThan(
        1e-9 * norm(p) * norm(normal),
      );
    }
    // Aphelion of this orbit: a (1 + e) with periapsis at the start, r_a = r_p v^2 term.
    const k = (AU * norm(START.velocity) ** 2) / GM;
    const aphelion = (AU * k) / (2 - k);
    expect(Math.max(...points.map(norm)) / aphelion).toBeCloseTo(1, 4);
  });
});

describe('two-body: validation against the Lambert solver and the worked example', () => {
  // Braeunig, problems 5.3 and 5.4 (see lambert.test.js): the printed departure velocity,
  // propagated for the printed flight time, must reach the printed arrival position.
  // 3 000 km: 0.1 m/s over 207 d is about 2 000 km. Fixed at STOP 1.
  it('the printed departure state reaches the printed arrival position', () => {
    const s = propagate(
      {
        position: [0.473265 * AU, -0.899215 * AU, 0],
        velocity: [28996.2, 15232.7, 1289.2],
      },
      207 * DAY,
      1.327124e20,
    );
    near(s.position, [0.066842 * AU, 1.561256 * AU, 0.030948 * AU], 3e6);
  });

  // Analytic: the residual is zero. 100 m is about 5e-10 of the distance; fixed after the
  // prototype residual (0.13 m) had been seen.
  it.each([
    [at(2003, 6, 10), 200],
    [at(2007, 9, 14), 345],
    [at(2026, 10, 31), 310],
    [at(2033, 4, 16), 198],
  ])('Lambert departure state arrives within 100 m (departure %i, %i d)', (departure, days) => {
    const from = positionAt('earth', departure);
    const to = positionAt('mars', departure + days * DAY);
    const { departureVelocity, arrivalVelocity } = lambert({
      from,
      to,
      duration: days * DAY,
      mu: GM,
    });
    const s = propagate({ position: from, velocity: departureVelocity }, days * DAY, GM);
    near(s.position, to, 100);
    near(s.velocity, arrivalVelocity, 1e-3);
  });
});
