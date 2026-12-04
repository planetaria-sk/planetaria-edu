import { describe, it, expect } from 'vitest';
import {
  JUPITER_EQUATORIAL_RADIUS,
  JUPITER_POLAR_RADIUS,
  MOONS,
  MOON_DATA,
  hiddenBy,
  jupiterSystemAt,
} from '../../../site/lib/physics/jupiter-moons.js';
import {
  ASTRONOMICAL_UNIT,
  SECONDS_PER_DAY,
  SPEED_OF_LIGHT,
} from '../../../site/lib/physics/constants.js';
import { timeOfDate } from '../../../site/lib/core/calendar.js';
import { GALILEO_ROWS, HORIZONS, referenceOffsets } from '../_helpers/jupiterReference.js';

// NASA NSSDC, Jovian Satellite Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/
// joviansatfact.html, opened 2026-12-04: period (days), semi-major axis (thousands of km, and in
// Jovian radii).
const PUBLISHED = {
  io: { period: 1.769138, axis: 421.8, radii: 5.91 },
  europa: { period: 3.551181, axis: 671.1, radii: 9.4 },
  ganymede: { period: 7.154553, axis: 1070.4, radii: 14.97 },
  callisto: { period: 16.689017, axis: 1882.7, radii: 26.33 },
};
// Largest difference measured on the wider samples was 0.44 radius (Callisto, 2000 to 2050);
// the orbits are taken as circles, and Callisto's eccentricity of 0.007 alone moves it by 0.37.
const TOLERANCE = 0.5;

const timeOfRow = ([[year, month, day]]) => timeOfDate(year, month, day) + 17 * 3600;
const order = (offsets) =>
  [['jupiter', 0], ...MOONS.map((key, i) => [key, offsets[i].east])]
    .sort((a, b) => a[1] - b[1])
    .map(([key]) => key);

describe('physics SIM-011: published periods and radii', () => {
  it('has the four large moons from the inside out', () => {
    expect(MOONS).toEqual(['io', 'europa', 'ganymede', 'callisto']);
  });

  it('uses the equatorial and polar radius of Jupiter of the NASA fact sheet', () => {
    // https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html, opened 2026-12-04.
    expect(JUPITER_EQUATORIAL_RADIUS).toBe(71492e3);
    expect(JUPITER_POLAR_RADIUS).toBe(66854e3);
  });

  for (const key of Object.keys(PUBLISHED)) {
    it(`${key}: the period of the model is the published one`, () => {
      const period = (2 * Math.PI) / MOON_DATA[key].meanMotion / SECONDS_PER_DAY;
      // The two sources give six decimals of a day and may differ in the last one.
      expect(Math.abs(period - PUBLISHED[key].period)).toBeLessThan(2e-6);
    });

    it(`${key}: the largest offset is its orbital radius in radii of Jupiter`, () => {
      const i = MOONS.indexOf(key);
      expect(MOON_DATA[key].orbitRadius).toBeCloseTo(PUBLISHED[key].axis * 1e6, 0);
      const start = timeOfDate(2027, 1, 1);
      let widest = 0;
      for (let t = start; t < start + 40 * SECONDS_PER_DAY; t += 1800) {
        widest = Math.max(widest, Math.abs(jupiterSystemAt(t).moons[i].east));
      }
      // The fact sheet prints the radius to 0.01.
      expect(Math.abs(widest - PUBLISHED[key].radii)).toBeLessThan(0.02);
    });
  }
});

describe('physics SIM-011: offsets against JPL Horizons', () => {
  for (const row of HORIZONS) {
    it(`${row[0].join('-')}: each moon within ${TOLERANCE} radius, east and north`, () => {
      const state = jupiterSystemAt(timeOfRow(row));
      referenceOffsets(row).forEach((real, i) => {
        expect(Math.abs(state.moons[i].east - real.east), MOONS[i]).toBeLessThan(TOLERANCE);
        expect(Math.abs(state.moons[i].north - real.north), MOONS[i]).toBeLessThan(TOLERANCE);
      });
    });

    it(`${row[0].join('-')}: distance of Jupiter within 0.01 au, and its light time`, () => {
      const state = jupiterSystemAt(timeOfRow(row));
      expect(Math.abs(state.distance / ASTRONOMICAL_UNIT - row[3])).toBeLessThan(0.01);
      expect(state.lightTime).toBeCloseTo(state.distance / SPEED_OF_LIGHT, 3);
    });
  }

  it("on Galileo's nights every moon is on the correct side of Jupiter", () => {
    expect(GALILEO_ROWS.map(([[, , day]]) => day)).toEqual([7, 8, 9, 10, 11, 12, 13, 15]);
    for (const row of GALILEO_ROWS) {
      const state = jupiterSystemAt(timeOfRow(row));
      referenceOffsets(row).forEach((real, i) => {
        expect(Math.sign(state.moons[i].east), `${row[0]} ${MOONS[i]}`).toBe(Math.sign(real.east));
      });
    }
  });

  it("on Galileo's nights the moons and Jupiter stand in the order of the ephemeris", () => {
    for (const row of GALILEO_ROWS) {
      const state = jupiterSystemAt(timeOfRow(row));
      expect(order(state.moons), String(row[0])).toEqual(order(referenceOffsets(row)));
    }
  });
});

// Visibility codes of JPL Horizons (QUANTITIES='12'), 17:00 UT, opened 2026-12-04: "t" transits
// Jupiter, "U" is behind it (and in its shadow), "*" stands apart.
describe('physics SIM-011: in front of Jupiter, behind it, or beside it', () => {
  const CASES = [
    [[2012, 3, 10], 'io', 'front'],
    [[2005, 7, 15], 'europa', 'front'],
    [[2026, 1, 10], 'ganymede', 'behind'],
    [[1610, 1, 10], 'io', null],
    [[2012, 3, 10], 'europa', null],
  ];
  for (const [[year, month, day], key, expected] of CASES) {
    it(`${year}-${month}-${day}: ${key} is ${expected ?? 'beside the disc'}`, () => {
      const state = jupiterSystemAt(timeOfDate(year, month, day) + 17 * 3600);
      expect(state.moons[MOONS.indexOf(key)].hidden).toBe(expected);
    });
  }

  it('takes the disc as flattened, and the side from the depth', () => {
    const polar = JUPITER_POLAR_RADIUS / JUPITER_EQUATORIAL_RADIUS;
    expect(hiddenBy({ east: 0.99, north: 0, towards: 5 })).toBe('front');
    expect(hiddenBy({ east: -0.99, north: 0, towards: -5 })).toBe('behind');
    expect(hiddenBy({ east: 1.01, north: 0, towards: 5 })).toBeNull();
    expect(hiddenBy({ east: 0, north: polar + 0.01, towards: -5 })).toBeNull();
    expect(hiddenBy({ east: 0, north: polar - 0.01, towards: -5 })).toBe('behind');
  });
});

describe('physics SIM-011: the view from above', () => {
  const time = timeOfDate(1610, 1, 13) + 17 * 3600;

  it('is the same geometry as the telescope view', () => {
    for (const moon of jupiterSystemAt(time).moons) {
      expect(moon.above.east).toBeCloseTo(moon.east, 9);
    }
  });

  it('keeps every moon on its circle, and its depth sign', () => {
    const state = jupiterSystemAt(time);
    state.moons.forEach((moon, i) => {
      const radius = MOON_DATA[MOONS[i]].orbitRadius / JUPITER_EQUATORIAL_RADIUS;
      expect(Math.hypot(moon.above.east, moon.above.towards)).toBeCloseTo(radius, 3);
      expect(moon.orbitRadius).toBeCloseTo(radius, 9);
      if (Math.abs(moon.above.towards) > 2) {
        expect(Math.sign(moon.above.towards)).toBe(Math.sign(moon.towards));
      }
    });
  });

  it('turns every moon the same way, anticlockwise seen from the north', () => {
    // From above, with the Earth downward, east is to the left (docs/models/jupiter-moons.md):
    // x = -east, y = -towards, in axes with y up.
    const angle = (t) =>
      jupiterSystemAt(t).moons.map((m) => Math.atan2(-m.above.towards, -m.above.east));
    const before = angle(time);
    const after = angle(time + 3600);
    before.forEach((a, i) => {
      const turned = Math.atan2(Math.sin(after[i] - a), Math.cos(after[i] - a));
      expect(turned, MOONS[i]).toBeGreaterThan(0);
    });
  });
});

describe('physics SIM-011: validity', () => {
  it('serves 1610 and 1800 to 2050, and refuses other times', () => {
    expect(() => jupiterSystemAt(timeOfDate(1610, 1, 1))).not.toThrow();
    expect(() => jupiterSystemAt(timeOfDate(2050, 12, 31) + 86399)).not.toThrow();
    expect(() => jupiterSystemAt(timeOfDate(1700, 1, 1))).toThrow(RangeError);
    expect(() => jupiterSystemAt(timeOfDate(2052, 1, 1))).toThrow(RangeError);
    expect(() => jupiterSystemAt(Number.NaN)).toThrow(RangeError);
  });
});
