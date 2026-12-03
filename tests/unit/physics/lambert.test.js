import { describe, it, expect } from 'vitest';
import { lambert } from '../../../site/lib/physics/lambert.js';
import { AU, DAY, norm } from '../_helpers/orbit.js';
import { GM, cross, energy } from '../_helpers/transfer.js';

// Worked example: R. A. Braeunig, "Rocket and Space Technology", Orbital Mechanics, problems
// 5.3 and 5.4, http://www.braeunig.us/space/problem.htm, opened 2026-12-03. An online
// reference, not a textbook (owner approval, STOP 1, A1). It solves by iterating on the
// semi-latus rectum, a method independent of universal variables, with GM = 1.327124e20.
const EXAMPLE = {
  from: [0.473265 * AU, -0.899215 * AU, 0],
  to: [0.066842 * AU, 1.561256 * AU, 0.030948 * AU],
  duration: 207 * DAY,
  mu: 1.327124e20,
};
const V1 = [28996.2, 15232.7, 1289.2];
const V2 = [-21147.0, 3994.5, -663.3];
// 0.5 m/s: printed to 0.1 m/s from rounded intermediates. Fixed after the prototype results
// (within 0.1 m/s) had been seen.
const EXAMPLE_TOLERANCE = 0.5;

/** A point at a heliocentric angle in the ecliptic, optionally raised out of it. */
const at = (radius, angle, z = 0) => [radius * Math.cos(angle), radius * Math.sin(angle), z];
const RAD = Math.PI / 180;

const solve = (angle, days, z = 0) =>
  lambert({ from: at(AU, 0), to: at(1.5 * AU, angle, z), duration: days * DAY, mu: GM });

describe('lambert: worked example', () => {
  it('reproduces the departure velocity', () => {
    const { departureVelocity } = lambert(EXAMPLE);
    V1.forEach((v, i) =>
      expect(Math.abs(departureVelocity[i] - v)).toBeLessThan(EXAMPLE_TOLERANCE),
    );
  });

  it('reproduces the arrival velocity and the transfer angle', () => {
    const { arrivalVelocity, transferAngle } = lambert(EXAMPLE);
    V2.forEach((v, i) => expect(Math.abs(arrivalVelocity[i] - v)).toBeLessThan(EXAMPLE_TOLERANCE));
    expect(transferAngle / RAD).toBeCloseTo(149.770967, 4);
  });

  it("uses the Sun's gravitational parameter when none is given", () => {
    const { from, to, duration } = EXAMPLE;
    expect(lambert({ from, to, duration })).toEqual(lambert({ from, to, duration, mu: GM }));
    expect(lambert({ from, to, duration }).departureVelocity).toHaveLength(3);
  });
});

describe('lambert: two-body invariants', () => {
  it.each([
    [40, 90],
    [150, 220],
    [179, 260],
    [200, 300],
    [300, 420],
  ])('keeps energy and angular momentum equal at both ends (%i deg, %i d)', (angle, days) => {
    const from = at(AU, 0);
    const to = at(1.5 * AU, angle * RAD, 0.02 * AU);
    const r = lambert({ from, to, duration: days * DAY, mu: GM });
    const e = energy(from, r.departureVelocity);
    expect(energy(to, r.arrivalVelocity) / e).toBeCloseTo(1, 9);
    const h1 = cross(from, r.departureVelocity);
    const h2 = cross(to, r.arrivalVelocity);
    h1.forEach((x, i) => expect(Math.abs(h2[i] - x) / norm(h1)).toBeLessThan(1e-9));
    expect(h1[2]).toBeGreaterThan(0); // prograde
  });

  it('takes the long way round for a transfer angle above 180 deg', () => {
    const { transferAngle } = solve(200 * RAD, 300);
    expect(transferAngle / RAD).toBeCloseTo(200, 9);
  });

  it('time reversal: swapped ends fly the mirrored orbit', () => {
    const from = at(AU, 0, 0);
    const to = at(1.5 * AU, 130 * RAD, 0.03 * AU);
    const ahead = lambert({ from, to, duration: 200 * DAY, mu: GM });
    const mirror = (p) => [p[0], -p[1], p[2]];
    const back = lambert({ from: mirror(to), to: mirror(from), duration: 200 * DAY, mu: GM });
    mirror(ahead.arrivalVelocity).forEach((v, i) =>
      expect(back.departureVelocity[i]).toBeCloseTo(-v, 4),
    );
  });

  it('answers a very fast, unbound transfer', () => {
    const from = at(AU, 0);
    const r = lambert({ from, to: at(1.5 * AU, 60 * RAD), duration: 20 * DAY, mu: GM });
    expect(energy(from, r.departureVelocity)).toBeGreaterThan(0);
  });

  it('stays accurate 0.00001 rad from a half turn', () => {
    const from = at(AU, 0);
    const to = at(1.5 * AU, Math.PI - 1e-5);
    const duration = 259 * DAY;
    const near = lambert({ from, to, duration, mu: GM });
    const further = lambert({ from, to: at(1.5 * AU, Math.PI - 1e-3), duration, mu: GM });
    expect(norm(near.departureVelocity)).toBeGreaterThan(30000);
    near.departureVelocity.forEach((v, i) =>
      expect(Math.abs(v - further.departureVelocity[i])).toBeLessThan(100),
    );
    expect(energy(to, near.arrivalVelocity) / energy(from, near.departureVelocity)).toBeCloseTo(
      1,
      6,
    );
  });
});

// A5: refused with abs(sin theta) below 1e-8, with and without a plane change.
describe('lambert: singular geometry is refused, never answered', () => {
  it.each([
    ['zero angle', at(1.5 * AU, 0)],
    ['zero angle with a plane change', [1.5 * AU, 0, 1e-12 * AU]],
    ['half turn in one plane', at(1.5 * AU, Math.PI)],
    ['half turn with a plane change', [-1.5 * AU, 0, 1e-9 * AU]],
    ['within 1e-9 rad of a half turn', at(1.5 * AU, Math.PI - 1e-9)],
  ])('%s', (_name, to) => {
    expect(() => lambert({ from: at(AU, 0), to, duration: 200 * DAY, mu: GM })).toThrow(/singular/);
  });
});

describe('lambert: invalid input', () => {
  const ok = { from: at(AU, 0), to: at(1.5 * AU, 2), duration: 200 * DAY, mu: GM };
  it.each([
    ['zero flight time', { duration: 0 }],
    ['negative flight time', { duration: -1 }],
    ['infinite flight time', { duration: Infinity }],
    ['a position that is not finite', { from: [NaN, 0, 0] }],
    ['a position at the Sun', { to: [0, 0, 0] }],
    ['a gravitational parameter that is not positive', { mu: 0 }],
    ['a flight too short to compute', { duration: 1e-3 }],
  ])('rejects %s', (_name, change) => {
    expect(() => lambert({ ...ok, ...change })).toThrow(RangeError);
  });
});

// Euler's equation for the flight time of a parabola between two points, independent of the
// universal variables: t = ((r1 + r2 + c)^1.5 - (r1 + r2 - c)^1.5) / (6 sqrt(mu)), for a
// transfer angle below 180 deg, with c the chord. At this time the energy is zero.
describe('lambert: the parabola, where the universal variable passes through zero', () => {
  it('gives an orbit of zero energy for the flight time of Euler', () => {
    const from = at(AU, 0);
    const to = at(1.5 * AU, 100 * RAD);
    const c = Math.hypot(...to.map((x, i) => x - from[i]));
    const sum = AU + 1.5 * AU;
    const duration = ((sum + c) ** 1.5 - (sum - c) ** 1.5) / (6 * Math.sqrt(GM));
    const { departureVelocity } = lambert({ from, to, duration, mu: GM });
    expect(Math.abs(energy(from, departureVelocity)) / (GM / AU)).toBeLessThan(1e-8);
  });
});
