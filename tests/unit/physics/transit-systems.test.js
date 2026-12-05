// The validation table of SIM-005: every reference value with its source, the date it was
// opened and the tolerance with its reason. The values here are typed from the sources, apart
// from the data the model reads.
import { describe, it, expect } from 'vitest';
import {
  NOMINAL_EARTH_EQUATORIAL_RADIUS,
  NOMINAL_JUPITER_EQUATORIAL_RADIUS,
  SOLAR_RADIUS,
} from '../../../site/lib/physics/constants.js';
import {
  centralDuration,
  depthAt,
  depthOfRadii,
  orbitalSpeed,
  transitSpan,
} from '../../../site/lib/physics/transit.js';
import { SYSTEMS, SYSTEM_GROUPS, systemById } from '../../../site/lib/physics/transit-systems.js';

const HOUR = 3600;
const speed = (id) => {
  const { semiMajorAxis, period } = systemById(id).orbit;
  return orbitalSpeed(semiMajorAxis, period);
};
const hours = (id) => centralDuration(systemById(id).star.radius, speed(id)) / HOUR;
const depth = (id) => depthOfRadii(systemById(id).planet.radius, systemById(id).star.radius);
const within = (actual, expected, tolerance) =>
  expect(Math.abs(actual - expected), `${actual} against ${expected}`).toBeLessThanOrEqual(
    tolerance,
  );

describe('the systems of the selector (SIM-005.1)', () => {
  it('come in four groups, in order', () => {
    expect(SYSTEM_GROUPS).toEqual(['solar', 'real', 'exo', 'model']);
    expect(SYSTEMS.map((s) => [s.group, s.id])).toEqual([
      ['solar', 'mars'],
      ['solar', 'earth'],
      ['solar', 'neptune'],
      ['solar', 'saturn'],
      ['solar', 'jupiter'],
      ['real', 'earth-moon'],
      ['real', 'saturn-rings'],
      ['exo', 'hd-209458-b'],
      ['exo', 'gj-1214-b'],
      ['exo', 'toi-1075-b'],
      ['model', 'model-moon'],
      ['model', 'model-ring'],
    ]);
    expect(() => systemById('pluto')).toThrow(RangeError);
  });

  // IAU 2015 Resolution B3, https://arxiv.org/abs/1510.07674, opened 2026-12-05. Defined, exact.
  it('uses the nominal radii of IAU 2015 B3', () => {
    expect(SOLAR_RADIUS).toBe(6.957e8);
    expect(NOMINAL_EARTH_EQUATORIAL_RADIUS).toBe(6.3781e6);
    expect(NOMINAL_JUPITER_EQUATORIAL_RADIUS).toBe(7.1492e7);
  });

  // SIM-005.2: the host of the Solar System planets and of the models is Sun-like.
  it('the Solar System and the models have the Sun as the star', () => {
    for (const s of SYSTEMS.filter((s) => s.group !== 'exo')) {
      expect(s.star.radius, s.id).toBe(SOLAR_RADIUS);
    }
  });
});

describe('validation: central depths of the Solar System (reference table of SIM-005)', () => {
  // Reference: the table of the requirement ("about"). The tolerance is half of the last digit
  // it states, widened for Jupiter, given only as "about 1 %".
  it.each([
    ['mars', 0.0024e-2, 0.00005e-2],
    ['earth', 84e-6, 0.5e-6],
    ['neptune', 0.125e-2, 0.0005e-2],
    ['saturn', 0.7e-2, 0.005e-2],
    ['jupiter', 1e-2, 0.02e-2],
  ])('%s', (id, expected, tolerance) => {
    within(depth(id), expected, tolerance);
    within(depthAt(systemById(id), 0, { rings: false }), expected, tolerance);
  });
});

describe('validation: speeds and durations', () => {
  // NASA planetary fact sheets, "mean orbital velocity", https://nssdc.gsfc.nasa.gov/planetary/
  // factsheet/, opened 2026-12-02 to 2026-12-05. Tolerance: the circle 2πa/P against the mean.
  it.each([
    ['earth', 29780],
    ['jupiter', 13060],
  ])('speed of %s', (id, expected) => within(speed(id), expected, 20));

  // Batalha 2014, PNAS 111, 12647, https://pmc.ncbi.nlm.nih.gov/articles/PMC4156715, opened
  // 2026-12-05: "For reference, the Earth orbiting the Sun would produce an 84-ppm signal
  // lasting ∼13 h." Tolerance: half an hour and half a ppm, the precision the sentence gives.
  it('Earth: 84 ppm and about 13 hours', () => {
    within(hours('earth'), 13, 0.5);
    within(depth('earth'), 84e-6, 0.5e-6);
  });

  // Reference table of SIM-005: "about 30 hours"; tolerance half an hour.
  it('Jupiter: about 30 hours', () => within(hours('jupiter'), 30, 0.5));
});

describe('validation: the Earth with the Moon (SIM-005.7)', () => {
  // Reference table of SIM-005: 1 + (R_Moon/R_Earth)² = about 1.074 (NASA fact sheet radii).
  // Tolerance: half of the last digit.
  it('both fully on the disc give 1.074 times the depth of the Earth', () => {
    const system = systemById('earth-moon');
    const lag = -system.moon.offset / speed('earth-moon');
    within(depthAt(system, lag / 2) / depth('earth-moon'), 1.074, 0.0005);
  });

  // NASA Moon fact sheet, semimajor axis 0.3844e6 km, opened 2026-12-05.
  it('the Moon trails the Earth by its mean distance', () => {
    expect(systemById('earth-moon').moon.offset).toBe(-384400e3);
  });

  it('the Moon adds its own step before the Earth leaves and after', () => {
    const system = systemById('earth-moon');
    const { last } = transitSpan(system);
    const moonOnly = depthAt(system, last - 2 * HOUR);
    within(moonOnly, 84e-6 * 0.0744, 0.2e-6);
    // Before the Earth leaves, both are on the disc and the dip is that of the two together.
    within(depthAt(system, 0), 84e-6 * 1.0744, 0.6e-6);
    expect(depthAt(system, 0)).toBeGreaterThan(depthAt(system, transitSpan(system).first + HOUR));
  });
});

describe('validation: Saturn rings', () => {
  // NASA Saturnian Rings Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/
  // satringfact.html, opened 2026-12-05. Typed as listed, km.
  it('have the documented edges', () => {
    for (const id of ['saturn', 'saturn-rings']) {
      expect(systemById(id).ring.bands.map((b) => [b.inner / 1000, b.outer / 1000])).toEqual([
        [74658, 91975],
        [91975, 117507],
        [117507, 122340],
        [122340, 136780],
      ]);
    }
  });

  it('add to the depth of the disc', () => {
    const saturn = systemById('saturn');
    expect(depthAt(saturn, 0)).toBeGreaterThan(1.3 * depth('saturn'));
  });
});

describe('validation: named exoplanets (SIM-005.1 group 3)', () => {
  // HD 209458 b: Torres, Winn and Holman 2008, ApJ 677, 1324, as listed in the NASA Exoplanet
  // Archive, opened 2026-12-05: Rp 1.359 R_J, Rs 1.155 R_Sun, a 0.04707 au, P 3.524746 d,
  // depth 1.55 %, Rp/Rs 0.12086.
  it('HD 209458 b: ratio of radii, published depth and duration', () => {
    const s = systemById('hd-209458-b');
    expect(s.planet.radius).toBeCloseTo(1.359 * 7.1492e7, 0);
    expect(s.star.radius).toBeCloseTo(1.155 * 6.957e8, 0);
    // Tolerance 0.2 %: the rounding of the published radii.
    within(s.planet.radius / s.star.radius, 0.12086, 0.12086 * 0.002);
    // Tolerance 0.11 of the percent: a measured dip includes limb darkening, which the uniform
    // disc here leaves out.
    within(depth('hd-209458-b'), 1.55e-2, 0.11e-2);
    // Albrecht et al. 2012, ApJ 757, 18, duration 3.072 h (same archive). Torres lists an
    // impact parameter of 0.507: a shorter chord, but timed from contact to contact. The two
    // differences from the central crossing of the centre nearly cancel. Tolerance 5 %.
    within(hours('hd-209458-b'), 3.072, 0.15);
  });

  // GJ 1214 b: Mahajan et al. 2024, ApJ 963, L37, default set of the archive, opened
  // 2026-12-05: Rp 2.733 R_E, Rs 0.2162 R_Sun, a 0.01505 au, P 1.580404531 d, depth 1.343 %,
  // duration 0.86966 h.
  it('GJ 1214 b: published depth and duration', () => {
    // The listed depth is the square of the listed ratio of radii (0.11589), so this checks the
    // rounding of the radii and is not an independent measurement. Tolerance: that rounding.
    within(depth('gj-1214-b'), 1.343e-2, 0.003e-2);
    // Tolerance 10 %: the published duration runs from contact to contact on an orbit that is
    // not central; here the planet's centre crosses the diameter.
    within(hours('gj-1214-b'), 0.86966, 0.087);
  });

  // TOI-1075 b: Essack et al. 2023, AJ 165, 47, https://arxiv.org/abs/2210.14901, opened
  // 2026-12-05: Rp 1.791 R_E, Rs 0.581 R_Sun, a 0.01159 au, P 0.6047328 d, Rp/Rs 0.0282.
  // Neither the paper nor the archive's default set gives a depth, so this compares the radii,
  // not a measured depth.
  it('TOI-1075 b: (Rp/Rs) squared from the sourced radii', () => {
    within(depth('toi-1075-b'), 0.0282 ** 2, 0.0282 ** 2 * 0.006);
    within(
      depth('toi-1075-b'),
      ((1.791 * NOMINAL_EARTH_EQUATORIAL_RADIUS) / (0.581 * SOLAR_RADIUS)) ** 2,
      1e-12,
    );
  });

  // Lafarga et al. 2026, another set of the archive, opened 2026-12-05: duration 1.0702 h on an
  // orbit with impact parameter 0.476. Tolerance 5 %: contact to contact on a shorter chord.
  it('TOI-1075 b: duration of another published set', () => {
    within(hours('toi-1075-b'), 1.0702, 0.054);
  });
});

describe('the illustrative models (SIM-005.1 group 4)', () => {
  it('are marked as not real, on a stated chosen orbit like that of the Earth', () => {
    for (const id of ['model-moon', 'model-ring']) {
      expect(systemById(id).illustrative).toBe(true);
      expect(systemById(id).orbit).toEqual(systemById('earth').orbit);
    }
    expect(SYSTEMS.filter((s) => s.illustrative)).toHaveLength(2);
  });

  // Chosen so that the marks are easy to see: each mark is a good part of the planet's depth.
  it('have marks that are large beside the dip of the planet', () => {
    const moon = systemById('model-moon');
    expect((moon.moon.radius / moon.planet.radius) ** 2).toBeGreaterThan(0.4);
    const ring = systemById('model-ring');
    expect(depthAt(ring, 0) / depth('model-ring')).toBeGreaterThan(2);
  });
});
