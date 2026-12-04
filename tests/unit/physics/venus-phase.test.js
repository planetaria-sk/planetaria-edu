import { describe, it, expect } from 'vitest';
import {
  PTOLEMY_SHARE,
  VENUS_PAIR,
  greatestElongation,
  heliocentricInner,
  largestDeferentShare,
  ptolemaicInner,
  seenFrom,
} from '../../../site/lib/physics/venus-phase.js';
import { synodicPeriod } from '../../../site/lib/physics/circular-retrograde.js';
import { EARTH_ORBIT, VENUS_ORBIT } from '../../../site/lib/physics/circular-models.js';
import { DAY, norm, sub } from '../_helpers/orbit.js';

// NASA planetary fact sheets, opened 2026-12-04 (earthfact.html, venusfact.html under
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/ ).
const A_EARTH = 149.598e9;
const A_VENUS = 108.21e9;
const S = 583.92 * DAY;
const DEG = Math.PI / 180;
const TURN = 2 * Math.PI;
const wrap = (a) => a - TURN * Math.round(a / TURN);

/** A whole cycle, not on whole days. */
const TIMES = Array.from({ length: 2001 }, (_, i) => (i / 2000) * S);
const helio = (t) => {
  const m = heliocentricInner(VENUS_PAIR, t);
  return seenFrom({ observer: m.earth, sun: [0, 0], planet: m.planet });
};
const ptolemy = (t, share) => {
  const m = ptolemaicInner(VENUS_PAIR, t, share);
  return seenFrom({ observer: [0, 0], sun: m.sun, planet: m.planet });
};
/** Admissible sizes of the deferent, as shares of the radius of the Sun's circle. */
const SHARES = [0.01, 0.1, 0.3, 0.5, 0.55, 0.579];

describe('Venus: the two models', () => {
  it('pairs the Earth with Venus and starts at a superior conjunction', () => {
    expect(VENUS_PAIR).toEqual({ earth: EARTH_ORBIT, planet: VENUS_ORBIT });
    const m = heliocentricInner(VENUS_PAIR, 0);
    expect(m.earth[0]).toBeCloseTo(A_EARTH, 0);
    expect(m.planet[0]).toBeCloseTo(-A_VENUS, 0);
  });

  // Reference: synodic period of Venus 583.92 d, NASA Venus fact sheet. Tolerance 0.02 d:
  // rounding of the published periods and result.
  it('repeats after the synodic period of Venus', () => {
    const period = synodicPeriod(EARTH_ORBIT, VENUS_ORBIT) / DAY;
    expect(Math.abs(period - 583.92)).toBeLessThan(0.02);
  });

  it('gives the same direction from the Earth to Venus and to the Sun in both', () => {
    for (const share of SHARES) {
      for (const t of TIMES) {
        const h = heliocentricInner(VENUS_PAIR, t);
        const p = ptolemaicInner(VENUS_PAIR, t, share);
        const direction = (from, to) => Math.atan2(to[1] - from[1], to[0] - from[0]);
        expect(wrap(direction([0, 0], p.planet) - direction(h.earth, h.planet))).toBeCloseTo(0, 9);
        expect(wrap(direction([0, 0], p.sun) - direction(h.earth, [0, 0]))).toBeCloseTo(0, 9);
      }
    }
  });
});

describe("Ptolemy's arrangement of Venus (SIM-009.13, .15)", () => {
  it('keeps the centre of the epicycle on the line from the Earth to the Sun, between them', () => {
    for (const t of TIMES) {
      const m = ptolemaicInner(VENUS_PAIR, t);
      expect(norm(m.centre) / norm(m.sun)).toBeCloseTo(0.5, 12);
      expect(m.centre[0] * m.sun[1] - m.centre[1] * m.sun[0]).toBeCloseTo(0, -9);
      expect(m.centre[0] * m.sun[0] + m.centre[1] * m.sun[1]).toBeGreaterThan(0);
    }
  });

  it('has an epicycle to its deferent as the orbit of Venus to that of the Earth', () => {
    expect(PTOLEMY_SHARE).toBe(0.5);
    for (const share of SHARES) {
      const m = ptolemaicInner(VENUS_PAIR, 100 * DAY, share);
      expect(m.deferent).toBeCloseTo(share * A_EARTH, 0);
      expect(m.epicycle / m.deferent).toBeCloseTo(A_VENUS / A_EARTH, 12);
      expect(norm(sub(m.planet, m.centre))).toBeCloseTo(m.epicycle, 0);
    }
  });

  it('keeps the whole epicycle below the Sun and refuses a deferent that would not', () => {
    const limit = largestDeferentShare(VENUS_PAIR);
    expect(limit).toBeCloseTo(A_EARTH / (A_EARTH + A_VENUS), 12);
    for (const t of TIMES) {
      const m = ptolemaicInner(VENUS_PAIR, t);
      expect(norm(m.planet)).toBeLessThan(norm(m.sun));
    }
    for (const share of [0, -0.1, limit, 0.6, NaN]) {
      expect(() => ptolemaicInner(VENUS_PAIR, 0, share), `${share}`).toThrow(RangeError);
    }
  });
});

describe('Venus seen from the Earth', () => {
  // Reference: greatest elongation 45.4 to 47.3 deg,
  // https://earthsky.org/astronomy-essentials/greatest-elongation-definition-venus-mercury/ ,
  // and 45 to 47 deg, https://www.timeanddate.com/astronomy/what-is-greatest-elongation.html
  // (opened 2026-12-04). The idealised value lies inside: real orbits vary about it.
  it('never leaves the Sun by more than the greatest elongation, the same in both models', () => {
    const { angle, first, second } = greatestElongation(VENUS_PAIR);
    expect(angle / DEG).toBeGreaterThan(45.4);
    expect(angle / DEG).toBeLessThan(47);
    for (const model of [helio, (t) => ptolemy(t, 0.5), (t) => ptolemy(t, 0.1)]) {
      for (const t of [first, second]) {
        expect(Math.abs(model(t).elongation)).toBeCloseTo(angle, 9);
      }
      const largest = Math.max(...TIMES.map((t) => Math.abs(model(t).elongation)));
      expect(largest).toBeLessThanOrEqual(angle + 1e-9);
      expect(largest).toBeGreaterThan(angle - 1e-4);
    }
    expect(first / DAY).toBeCloseTo(221.1, 1);
    expect(second / DAY).toBeCloseTo(362.8, 1);
  });

  it('stands east of the Sun before the inferior conjunction and west of it after', () => {
    for (const model of [helio, ptolemy]) {
      expect(model(100 * DAY).elongation).toBeGreaterThan(0);
      expect(model(500 * DAY).elongation).toBeLessThan(0);
    }
  });

  // Analytic limits with the Sun in the middle, tolerance 1e-9.
  it('shows every phase with the Sun in the middle', () => {
    const synodic = synodicPeriod(EARTH_ORBIT, VENUS_ORBIT);
    expect(helio(0).lit).toBeCloseTo(1, 9);
    expect(helio(synodic / 2).lit).toBeCloseTo(0, 9);
    expect(helio(synodic).lit).toBeCloseTo(1, 9);
  });

  // The exact bound of an epicycle wholly between the Earth and the Sun.
  it("is never lit more than half in Ptolemy's arrangement, whatever its admissible size", () => {
    for (const share of SHARES) {
      for (const t of TIMES) expect(ptolemy(t, share).lit).toBeLessThanOrEqual(0.5);
    }
  });

  it("shows a share of the disc that depends on the size of Ptolemy's deferent", () => {
    const most = (share) => Math.max(...TIMES.map((t) => ptolemy(t, share).lit));
    expect(most(0.5)).toBeGreaterThan(most(0.3) + 0.05);
    expect(most(0.3)).toBeGreaterThan(most(0.01) + 0.05);
  });

  // Reference: distance at a mean inferior conjunction 41.39 million km, NASA Venus fact sheet.
  it('comes as near as the fact sheet says', () => {
    const synodic = synodicPeriod(EARTH_ORBIT, VENUS_ORBIT);
    expect(Math.abs(helio(synodic / 2).distance - 41.39e9)).toBeLessThan(0.01e9);
  });

  // Reference: apparent diameter 66.1" at most and 9.7" at least, NASA Venus fact sheet.
  // Tolerance 10 %: the published figures are the extremes of elliptical orbits.
  it('looks larger on the near side than on the far side by about the published ratio', () => {
    const synodic = synodicPeriod(EARTH_ORBIT, VENUS_ORBIT);
    const ratio = helio(0).distance / helio(synodic / 2).distance;
    expect(Math.abs(ratio / (66.1 / 9.7) - 1)).toBeLessThan(0.1);
  });

  it('changes its distance in the same proportion in both models', () => {
    for (const share of SHARES) {
      const nearest = ptolemy(synodicPeriod(EARTH_ORBIT, VENUS_ORBIT) / 2, share).distance;
      const other = helio(synodicPeriod(EARTH_ORBIT, VENUS_ORBIT) / 2).distance;
      for (const t of TIMES) {
        expect(ptolemy(t, share).distance / nearest).toBeCloseTo(helio(t).distance / other, 9);
      }
    }
  });
});
