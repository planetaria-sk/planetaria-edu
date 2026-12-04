import { describe, it, expect } from 'vitest';
import {
  backwardMotion,
  stationOffset,
  synodicPeriod,
} from '../../../site/lib/physics/circular-retrograde.js';
import {
  EARTH_ORBIT,
  MARS_ORBIT,
  MARS_PAIR,
  VENUS_ORBIT,
  directionOf,
  heliocentric,
} from '../../../site/lib/physics/circular-models.js';
import { DAY } from '../_helpers/orbit.js';

const DEG = Math.PI / 180;
const TURN = 2 * Math.PI;
const wrap = (a) => a - TURN * Math.round(a / TURN);
const seen = (t) => {
  const h = heliocentric(MARS_PAIR, t);
  return directionOf(h.earth, h.planet);
};
const rate = (t, h = 60) => wrap(seen(t + h) - seen(t - h)) / (2 * h);

/** The instant at which the numerical rate of change changes sign inside a bracket. */
function zeroOfRate(low, high, within = 1) {
  const sign = Math.sign(rate(low));
  while (high - low > within) {
    const middle = (low + high) / 2;
    if (Math.sign(rate(middle)) === sign) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

describe('idealised Mars: the time between two oppositions', () => {
  // NASA Mars Fact Sheet, synodic period 779.94 d, opened 2026-12-04,
  // https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
  // Tolerance 0.02 d: rounding of the published periods and of the result.
  it('is about 780 days', () => {
    expect(Math.abs(synodicPeriod(EARTH_ORBIT, MARS_ORBIT) / DAY - 779.94)).toBeLessThan(0.02);
    expect(synodicPeriod(MARS_ORBIT, EARTH_ORBIT)).toBeGreaterThan(0);
  });

  it('brings the planets into line again', () => {
    const t = synodicPeriod(EARTH_ORBIT, MARS_ORBIT);
    const h = heliocentric(MARS_PAIR, t);
    expect(
      wrap(Math.atan2(h.earth[1], h.earth[0]) - Math.atan2(h.planet[1], h.planet[0])),
    ).toBeCloseTo(0, 9);
  });
});

describe('idealised Mars: the stationary points', () => {
  // Reference: the zero of a numerical rate of change of the direction, a different path from
  // the analytic condition. Tolerance 0.001 d: precision of the numerical rate and root.
  it('stand where the direction of Mars stops changing', () => {
    const offset = stationOffset(MARS_PAIR);
    const first = zeroOfRate(-100 * DAY, 0);
    const second = zeroOfRate(0, 100 * DAY);
    expect(Math.abs(-offset - first) / DAY).toBeLessThan(0.001);
    expect(Math.abs(offset - second) / DAY).toBeLessThan(0.001);
    expect(Math.abs(offset / DAY - 36.363)).toBeLessThan(0.001);
  });

  // Symmetry about the opposition, from the numerical zeros alone: the model's own interval is
  // symmetric by construction. Tolerance 1e-6 d.
  it('lie the same time before and after the opposition', () => {
    const first = zeroOfRate(-100 * DAY, 0, 0.001);
    const second = zeroOfRate(0, 100 * DAY, 0.001);
    expect(Math.abs((first + second) / 2) / DAY).toBeLessThan(1e-6);
  });

  it('enclose the backward motion, with the opposition in the middle (symmetry)', () => {
    const b = backwardMotion(MARS_PAIR);
    expect(Math.abs((b.first + b.second) / 2) / DAY).toBeLessThan(1e-6);
    expect(b.duration).toBeCloseTo(b.second - b.first, 6);
    expect(rate(0)).toBeLessThan(0);
    expect(rate(b.first - DAY)).toBeGreaterThan(0);
    expect(rate(b.second + DAY)).toBeGreaterThan(0);
    expect(b.arc).toBeCloseTo(wrap(seen(b.first) - seen(b.second)), 12);
  });
});

describe('idealised Mars: length and arc against the real oppositions', () => {
  // Reference: the stationary points table of docs/models/geocentric-directions.md, from JPL
  // Horizons (DE441, mar099) with the settings recorded on that page: real lengths from 61.715
  // (2018) to 81.054 d (2027), real arcs from 10.611 (2018) to 19.505 deg (2027). The model of
  // this page has circles in one plane; the real orbits are ellipses, so that each real
  // opposition differs. The idealised value must lie inside the range of the real ones.
  it('lasts about 73 days, inside the range of real lengths', () => {
    const days = backwardMotion(MARS_PAIR).duration / DAY;
    expect(days).toBeGreaterThan(61.715);
    expect(days).toBeLessThan(81.054);
    expect(Math.abs(days - 72.725)).toBeLessThan(0.002);
  });

  it('covers about 16 degrees, inside the range of real arcs', () => {
    const arc = backwardMotion(MARS_PAIR).arc / DEG;
    expect(arc).toBeGreaterThan(10.611);
    expect(arc).toBeLessThan(19.505);
    expect(Math.abs(arc - 15.918)).toBeLessThan(0.002);
  });
});

describe('idealised stationary points: edges', () => {
  it('refuses two equal periods, which never overtake one another', () => {
    const same = { earth: EARTH_ORBIT, planet: { radius: 2, period: EARTH_ORBIT.period } };
    expect(() => stationOffset(same)).toThrow(RangeError);
    expect(() => synodicPeriod(EARTH_ORBIT, EARTH_ORBIT)).toThrow(RangeError);
  });

  it('is for a planet outside the orbit of the Earth', () => {
    expect(() => stationOffset({ earth: EARTH_ORBIT, planet: VENUS_ORBIT })).toThrow(RangeError);
  });

  it('refuses radii and periods for which no standstill exists', () => {
    const odd = { earth: { radius: 1, period: 1 }, planet: { radius: 100, period: 1.01 } };
    expect(() => stationOffset(odd)).toThrow(RangeError);
  });
});
