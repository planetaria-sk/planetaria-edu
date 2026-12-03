import { describe, it, expect } from 'vitest';
import {
  MIN_FLIGHT,
  MAX_FLIGHT,
  WINDOW_LIMIT,
  planetVelocity,
  transferBetween,
  bestTransfer,
  findWindows,
  windowAt,
  nextWindowAfter,
  windowAfter,
} from '../../../site/lib/physics/launch-windows.js';
import { LAUNCH_WINDOWS } from '../../../site/lib/physics/launch-window-table.js';
import { propagate } from '../../../site/lib/physics/two-body.js';
import { solarElongation } from '../../../site/lib/physics/geometry.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { renderTable } from '../../../scripts/generate-launch-windows.js';
import { DAY, at, norm, sub } from '../_helpers/orbit.js';
import { bruteBestCost, excess, velocityOf } from '../_helpers/transfer.js';
import { readFileSync } from 'node:fs';

const START = at(2000, 1, 1);
const END = at(2050, 1, 1);
const MODEL_END = at(2051, 1, 1); // the validity of the planet positions
const RAD = Math.PI / 180;
const LONG = { timeout: 240000 };

/** Opening and closing dates approved at STOP 1 (A8). */
const APPROVED = [
  ['2001-01-20', '2001-04-28'],
  ['2003-04-12', '2003-07-21'],
  ['2005-07-04', '2005-09-13'],
  ['2007-08-03', '2007-10-21'],
  ['2009-08-29', '2009-11-20'],
  ['2011-09-26', '2011-12-18'],
  ['2013-10-28', '2014-01-15'],
  ['2015-12-18', '2016-03-24'],
  ['2018-03-19', '2018-06-23'],
  ['2020-06-17', '2020-08-24'],
  ['2022-07-23', '2022-10-07'],
  ['2024-08-19', '2024-11-09'],
  ['2026-09-15', '2026-12-07'],
  ['2028-10-14', '2029-01-03'],
  ['2030-11-25', '2031-02-21'],
  ['2033-02-13', '2033-05-22'],
  ['2035-04-26', '2035-08-04'],
  ['2037-07-11', '2037-09-22'],
  ['2039-08-09', '2039-10-28'],
  ['2041-09-04', '2041-11-27'],
  ['2043-10-02', '2043-12-24'],
  ['2045-11-06', '2046-01-24'],
  ['2048-01-04', '2048-04-12'],
];
const time = (iso) => at(...iso.split('-').map(Number));
const expected = APPROVED.map(([opens, closes]) => ({ opens: time(opens), closes: time(closes) }));

describe('launch windows: parameters', () => {
  it('searches flights of 100 to 450 days, with the limit at 7.7 km/s (A2, A8)', () => {
    expect(MIN_FLIGHT).toBe(100 * DAY);
    expect(MAX_FLIGHT).toBe(450 * DAY);
    expect(WINDOW_LIMIT).toBe(7700);
  });

  it('takes planet velocities from the position model', () => {
    for (const planet of ['earth', 'mars']) {
      const v = planetVelocity(planet, at(2026, 10, 31));
      expect(norm(v)).toBeGreaterThan(20000);
      expect(norm(sub(v, velocityOf(planet, at(2026, 10, 31))))).toBeLessThan(0.01);
    }
  });
});

describe('launch windows: one transfer', () => {
  const departure = at(2026, 10, 31);

  it('is the Lambert orbit between the planets, with its excess speeds and cost', () => {
    const t = transferBetween(departure, 310 * DAY);
    const own = excess(departure, 310 * DAY);
    expect(t.arrival).toBe(departure + 310 * DAY);
    expect(t.position).toEqual(positionAt('earth', departure));
    expect(t.target).toEqual(positionAt('mars', t.arrival));
    expect(t.departureExcess).toBeCloseTo(own.departure, 1);
    expect(t.arrivalExcess).toBeCloseTo(own.arrival, 1);
    expect(t.cost).toBeCloseTo(own.cost, 1);
    expect(t.c3).toBeCloseTo(own.c3, -2);
  });

  it.each([
    at(2000, 1, 1),
    at(2007, 8, 4),
    at(2011, 12, 7),
    at(2026, 10, 31),
    at(2033, 3, 22),
    at(2049, 12, 31),
  ])('the best transfer is no dearer than a whole-day scan (departure %i)', (d) => {
    // 5 m/s: what a whole-day grid can miss. Set after the prototype results had been seen.
    const best = bestTransfer(d);
    const brute = bruteBestCost(d, MODEL_END - DAY);
    expect(best.cost).toBeLessThanOrEqual(brute + 1e-3);
    expect(brute - best.cost).toBeLessThan(5);
    expect(best.duration).toBeGreaterThanOrEqual(MIN_FLIGHT);
    expect(best.duration).toBeLessThanOrEqual(MAX_FLIGHT);
    expect(best.arrival).toBeLessThanOrEqual(MODEL_END);
  });

  it('is the same every time', () => {
    expect(bestTransfer(departure)).toEqual(bestTransfer(departure));
    expect(bestTransfer(departure).cost / 1000).toBeCloseTo(5.61, 2);
  });
});

describe('launch windows: the table', () => {
  it('lists the 23 windows approved at STOP 1', () => {
    expect(LAUNCH_WINDOWS).toEqual(expected);
  });

  it('is what the model finds, and the generator writes exactly the committed file', LONG, () => {
    const found = findWindows(START, END);
    expect(found).toEqual(expected);
    const file = new URL('../../../site/lib/physics/launch-window-table.js', import.meta.url);
    expect(renderTable(found)).toBe(readFileSync(file, 'utf8'));
  });
});

describe('launch windows: queries', () => {
  const w = expected[12]; // 2026-09-15 to 2026-12-07

  it('a window runs from 00:00 of its opening date to the end of its closing date', () => {
    expect(windowAt(w.opens - 1)).toBe(null);
    expect(windowAt(w.opens)).toEqual(w);
    expect(windowAt(w.closes + DAY - 1)).toEqual(w);
    expect(windowAt(w.closes + DAY)).toBe(null);
  });

  it('gives the next window to open after a time', () => {
    expect(nextWindowAfter(START)).toEqual(expected[0]);
    expect(nextWindowAfter(w.opens - 1)).toEqual(w);
    expect(nextWindowAfter(w.opens)).toEqual(expected[13]);
    expect(windowAfter(w)).toEqual(expected[13]);
  });

  it('has none after April 2048', () => {
    const last = expected[22];
    expect(windowAt(last.closes)).toEqual(last);
    expect(nextWindowAfter(last.opens)).toBe(null);
    expect(windowAfter(last)).toBe(null);
    expect(windowAt(at(2049, 6, 1))).toBe(null);
  });
});

describe('launch windows: an independent brute-force scan agrees', () => {
  // Whole-day flight times only, so a date within 5 m/s of the limit may fall either way.
  const check = (d) => {
    const cost = bruteBestCost(d, MODEL_END - DAY);
    if (Math.abs(cost - 7700) < 5) return;
    expect(windowAt(d) !== null, `date ${d}: brute cost ${cost}`).toBe(cost <= 7700);
  };

  it('every day within 15 days of each opening and closing', LONG, () => {
    expect(LAUNCH_WINDOWS).toHaveLength(23);
    for (const { opens, closes } of LAUNCH_WINDOWS) {
      for (const edge of [opens, closes]) {
        for (let k = -15; k <= 15; k++) check(edge + k * DAY);
      }
    }
  });

  it('every tenth day from 2000 to 2050', LONG, () => {
    expect(LAUNCH_WINDOWS).toHaveLength(23);
    for (let d = START; d < END; d += 10 * DAY) check(d);
  });
});

describe('launch windows: recurrence', () => {
  // Synodic period 779.94 d, NASA Mars fact sheet,
  // https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html, opened 2026-12-03. The
  // orbits are eccentric, so single intervals vary. Tolerances fixed after the prototype
  // results (757 to 822 d, mean 779.5 d) had been seen.
  it('openings recur at about the synodic period', () => {
    const intervals = LAUNCH_WINDOWS.slice(1).map(
      (w, i) => (w.opens - LAUNCH_WINDOWS[i].opens) / DAY,
    );
    expect(intervals).toHaveLength(22);
    for (const days of intervals) expect(Math.abs(days - 780)).toBeLessThan(50);
    expect(Math.abs(intervals.reduce((a, b) => a + b, 0) / 22 - 779.94)).toBeLessThan(2);
  });
});

describe('launch windows: every departure inside a window', () => {
  // Arrival: analytic, the ship meets Mars. 100 m, fixed after the prototype residual.
  it('arrives at Mars: opening, middle and closing of all 23 windows', () => {
    expect(LAUNCH_WINDOWS).toHaveLength(23);
    for (const { opens, closes } of LAUNCH_WINDOWS) {
      const middle = opens + Math.floor((closes - opens) / DAY / 2) * DAY;
      for (const d of [opens, middle, closes]) {
        const t = bestTransfer(d);
        const s = propagate({ position: t.position, velocity: t.velocity }, t.duration);
        expect(norm(sub(s.position, positionAt('mars', t.arrival)))).toBeLessThan(100);
        expect(t.arrival).toBeLessThan(END);
      }
    }
  });

  // A3. The page flies a whole number of days. Sampled every day up to and including arrival, no
  // flight of any window departure comes closer to the Sun, seen from the Earth, than 3.03 deg
  // (at arrival, departure 2005-09-13), so none is ever disrupted at the 2 deg threshold. The
  // figure of 3.37 deg given at STOP 1 had left the arrival out.
  it('is below the limit every day, and no flight comes within 3 deg of the Sun', LONG, () => {
    let nearest = Infinity;
    let days = 0;
    for (const { opens, closes } of LAUNCH_WINDOWS) {
      for (let d = opens; d <= closes; d += DAY) {
        const best = bestTransfer(d);
        expect(best.cost).toBeLessThanOrEqual(7700);
        days++;
        const t = transferBetween(d, Math.round(best.duration / DAY) * DAY);
        for (let k = DAY; k <= t.duration; k += DAY) {
          const ship = propagate({ position: t.position, velocity: t.velocity }, k).position;
          nearest = Math.min(nearest, solarElongation(positionAt('earth', d + k), ship));
        }
      }
    }
    expect(days).toBe(1983);
    expect(nearest / RAD).toBeGreaterThan(3.02);
    expect(nearest / RAD).toBeLessThan(3.05);
  });
});

describe('launch windows: limits of the search', () => {
  const OMEGA = 1e-7; // rad/s
  const spot = (radius, angle) => [radius * Math.cos(angle), radius * Math.sin(angle), 0];
  const still = (planet, time) =>
    spot(
      planet === 'earth' ? 1.5e11 : 2.3e11,
      planet === 'earth' ? 0 : Math.PI + OMEGA * (time - 250 * DAY),
    );
  const ephemeris = { lastTime: Infinity, position: still, velocity: () => [0, 30000, 0] };

  it('steps over a flight time of exactly half a turn', () => {
    expect(() => transferBetween(0, 250 * DAY, ephemeris)).toThrow(/singular/);
    expect(Number.isFinite(bestTransfer(0, ephemeris).cost)).toBe(true);
  });

  it('passes on any other failure', () => {
    const broken = {
      ...ephemeris,
      velocity: () => {
        throw new TypeError('broken ephemeris');
      },
    };
    expect(() => bestTransfer(0, broken)).toThrow(/broken ephemeris/);
  });

  it('refuses a departure too late for any flight within the model', () => {
    expect(() => bestTransfer(MODEL_END - 50 * DAY)).toThrow(RangeError);
  });

  it('cuts windows off at the ends of the searched span', () => {
    expect(findWindows(at(2026, 10, 1), at(2026, 11, 1))).toEqual([
      { opens: at(2026, 10, 1), closes: at(2026, 10, 31) },
    ]);
  });
});
