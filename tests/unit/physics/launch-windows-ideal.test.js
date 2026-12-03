import { describe, it, expect } from 'vitest';
import {
  bestTransfer,
  findWindows,
  idealHohmann,
} from '../../../site/lib/physics/launch-windows.js';
import { MEAN_ORBIT_RADIUS } from '../../../site/lib/physics/constants.js';
import { longitudeAhead } from '../../../site/lib/physics/geometry.js';
import { DAY, at } from '../_helpers/orbit.js';
import { GM } from '../_helpers/transfer.js';

// Mean distances (semi-major axes): NASA planetary fact sheets, opened 2026-12-03,
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html 149.598 million km,
// https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html 227.956 million km.
const EARTH = 149.598e9;
const MARS = 227.956e9;
const rate = (a) => Math.sqrt(GM / a ** 3);
const RAD = Math.PI / 180;

// The textbook formulae, evaluated here from the sources above.
const TRANSFER = Math.PI * Math.sqrt(((EARTH + MARS) / 2) ** 3 / GM);
const PHASE = Math.PI - rate(MARS) * TRANSFER;
const SYNODIC = (2 * Math.PI) / (rate(EARTH) - rate(MARS));
// Synodic period on the Mars fact sheet.
const SHEET_SYNODIC = 779.94 * DAY;

/** Two circular orbits in one plane; Mars starts 100 deg ahead of the Earth. */
const radius = { earth: EARTH, mars: MARS };
const angle = (planet, time) => rate(radius[planet]) * time + (planet === 'mars' ? 100 * RAD : 0);
const circular = {
  lastTime: Infinity,
  position: (planet, time) => [
    radius[planet] * Math.cos(angle(planet, time)),
    radius[planet] * Math.sin(angle(planet, time)),
    0,
  ],
  velocity: (planet, time) => {
    const v = rate(radius[planet]) * radius[planet];
    return [-v * Math.sin(angle(planet, time)), v * Math.cos(angle(planet, time)), 0];
  },
};

/** The cheapest departure near a guess, by golden section over the departure time. */
function cheapest(low, high) {
  const cost = (d) => bestTransfer(d, circular).cost;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 40; i++) {
    const a = high - g * (high - low);
    const b = low + g * (high - low);
    if (cost(a) < cost(b)) high = b;
    else low = a;
  }
  return (low + high) / 2;
}

describe('idealised case: textbook values', () => {
  it('holds the two mean distances of the fact sheets', () => {
    expect(MEAN_ORBIT_RADIUS).toEqual({ earth: EARTH, mars: MARS });
  });

  it('states transfer time, departure phase angle and synodic period', () => {
    const ideal = idealHohmann();
    expect(ideal.transferTime / DAY).toBeCloseTo(TRANSFER / DAY, 9);
    expect(ideal.transferTime / DAY).toBeCloseTo(258.883, 3);
    expect(ideal.phaseAngle / RAD).toBeCloseTo(44.35, 3);
    expect(ideal.synodicPeriod / DAY).toBeCloseTo(779.853, 3);
  });
});

describe('idealised case: the same Lambert and window code on circular, coplanar orbits', () => {
  // Departure when Mars is PHASE ahead.
  const wait = (100 * RAD - PHASE) / (rate(EARTH) - rate(MARS));
  const guess = wait + SYNODIC * Math.ceil(-wait / SYNODIC + 1e-9);
  const departure = () => cheapest(guess - 20 * DAY, guess + 20 * DAY);

  // 0.05 d and 0.05 deg: convergence of the search. Fixed after the prototype results.
  it('the cheapest transfer takes the textbook time, from the textbook phase angle', () => {
    const d = departure();
    const t = bestTransfer(d, circular);
    expect(Math.abs(t.duration - TRANSFER) / DAY).toBeLessThan(0.05);
    const ahead = longitudeAhead(circular.position('earth', d), circular.position('mars', d));
    expect(Math.abs(ahead - PHASE) / RAD).toBeLessThan(0.05);
  });

  // 0.15 d against the fact sheet: its sidereal periods include the planets' own masses and
  // are rounded. One whole day of grid is allowed on single intervals. Fixed after the prototype
  // results had been seen.
  it('windows recur at the synodic period', { timeout: 60000 }, () => {
    expect(Math.abs(SYNODIC - SHEET_SYNODIC) / DAY).toBeLessThan(0.15);
    const found = findWindows(at(2000, 1, 1), at(2022, 1, 1), { ephemeris: circular });
    expect(found.length).toBeGreaterThanOrEqual(9);
    const whole = found.slice(1, -1);
    const intervals = whole.slice(1).map((w, i) => w.opens - whole[i].opens);
    for (const interval of intervals) expect(Math.abs(interval - SYNODIC) / DAY).toBeLessThan(1);
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    expect(Math.abs(mean - SHEET_SYNODIC) / DAY).toBeLessThan(0.3);
  });
});
