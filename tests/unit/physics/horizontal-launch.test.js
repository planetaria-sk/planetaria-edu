// SIM-004, Newton's cannon: the path of a ball fired horizontally in the two-body model.
// References, opened 2026-12-04:
//   NASA Earth Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html:
//     volumetric mean radius 6371.000 km, surface gravity (mean) 9.820 m/s^2,
//     escape velocity 11.186 km/s.
//   JPL Solar System Dynamics, "Astrodynamic Parameters", https://ssd.jpl.nasa.gov/astro_par.html:
//     GM of the Earth (DE440) 398600.435507 km^3/s^2.
//   U.S. Standard Atmosphere, 1976 (NASA-TM-X-74335), NTRS 19770009539, Table III, p. 100:
//     speed of sound at 0 m, 340.29 m/s.
//   NASA Moon Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html:
//     semimajor axis 0.3844 million km.
// The numerical integration below shares no code with the model.
import { describe, it, expect } from 'vitest';
import {
  EARTH_GM,
  EARTH_MEAN_RADIUS,
  SEA_LEVEL_SPEED_OF_SOUND,
} from '../../../site/lib/physics/constants.js';
import {
  circularSpeed,
  escapeSpeed,
  flatFall,
  launchPath,
  radiusAt,
  stateAtTime,
  timeAtAngle,
} from '../../../site/lib/physics/horizontal-launch.js';

const R = 6371000;
const GM = 3.98600435507e14;
const H = 2000;
const r0 = R + H;
const VC = Math.sqrt(GM / r0);
const MOON = 384.4e6;

const path = (speed, radius = r0) => launchPath({ radius, speed, mu: GM, surfaceRadius: R });
const within = (actual, expected, relative) =>
  expect(Math.abs(actual / expected - 1), `${actual} against ${expected}`).toBeLessThan(relative);

/** Fourth-order Runge-Kutta in the plane, the Earth's centre at the origin. */
function integrate(speed, until, steps) {
  const dt = until / steps;
  const f = ([x, y, vx, vy]) => {
    const k = -GM / Math.hypot(x, y) ** 3;
    return [vx, vy, k * x, k * y];
  };
  const add = (a, b, h) => a.map((v, i) => v + h * b[i]);
  let s = [0, r0, speed, 0];
  for (let i = 0; i < steps; i++) {
    const k1 = f(s);
    const k2 = f(add(s, k1, dt / 2));
    const k3 = f(add(s, k2, dt / 2));
    const k4 = f(add(s, k3, dt));
    s = s.map((v, j) => v + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
  }
  return s;
}

describe('SIM-004 constants', () => {
  it('has the cited values of the Earth and of the speed of sound', () => {
    expect(EARTH_GM).toBe(GM);
    expect(EARTH_MEAN_RADIUS).toBe(R);
    expect(SEA_LEVEL_SPEED_OF_SOUND).toBe(340.29);
  });
});

describe('SIM-004.3 circular and escape speed', () => {
  // Tolerance 0.05 %: the fact sheet rounds to 1 m/s and its GM to five figures.
  it('gives the escape speed of the fact sheet at the surface, 11.186 km/s', () => {
    within(escapeSpeed(GM, R), 11186, 5e-4);
  });
  // 11.186 / sqrt 2; the requirement says about 7.91 km/s.
  it('gives the circular speed at the surface, about 7.91 km/s', () => {
    within(circularSpeed(GM, R), 11186 / Math.SQRT2, 5e-4);
  });
});

describe('SIM-004.5 the five outcomes', () => {
  it.each([
    [120 / 3.6, 'impact'],
    [900 / 3.6, 'impact'],
    [340.29, 'impact'],
    [5 * 340.29, 'impact'],
    [0.999 * VC, 'impact'],
    [VC, 'circle'],
    [10000, 'ellipse'],
    [Math.SQRT2 * VC, 'parabola'],
    [12000, 'hyperbola'],
  ])('at %f m/s the path is: %s', (speed, kind) => {
    expect(path(speed).kind).toBe(kind);
  });

  it('is an ellipse also slightly below circular speed, where the perigee clears the ground', () => {
    const p = path(0.99999 * VC);
    expect(p.kind).toBe('ellipse');
    expect(p.perigeeRadius).toBeGreaterThan(R);
    expect(p.apogeeRadius).toBeCloseTo(r0, 3);
  });

  it('has eccentricity 0, 1 and above 1 for circle, parabola and hyperbola', () => {
    expect(path(VC).eccentricity).toBeLessThan(1e-9);
    expect(path(Math.SQRT2 * VC).eccentricity).toBeCloseTo(1, 9);
    expect(path(12000).eccentricity).toBeCloseTo((12000 / VC) ** 2 - 1, 12);
  });

  // The requirement's reference: about 84.3 min at the surface, carried to the launch radius by
  // Kepler's third law. Independent: 2 pi sqrt(r/g) with the surface gravity of the fact sheet.
  // Tolerance 0.1 %: the sheet's gravity has four figures, and the requirement three.
  it('gives the period of the circle, about 84.3 min at the surface', () => {
    const fromGravity = 2 * Math.PI * Math.sqrt(R / 9.82) * (r0 / R) ** 1.5;
    within(path(VC).period, fromGravity, 1e-3);
    within(path(VC).period * (R / r0) ** 1.5, 84.3 * 60, 1e-3);
  });

  // Vis-viva at 10 km/s, worked out here: 1/a = 2/r - v^2/mu.
  it('gives apogee and period of the ellipse at 10 km/s', () => {
    const p = path(10000);
    const a = 1 / (2 / r0 - 1e8 / GM);
    within(p.semiMajorAxis, a, 1e-12);
    within(p.apogeeRadius, 2 * a - r0, 1e-12);
    within(p.perigeeRadius, r0, 1e-12);
    within(p.period, 2 * Math.PI * Math.sqrt(a ** 3 / GM), 1e-12);
  });

  it('gives no apogee and no period for open paths, and no impact for closed ones', () => {
    for (const speed of [Math.SQRT2 * VC, 12000]) {
      expect(path(speed)).toMatchObject({ apogeeRadius: null, period: null, impact: null });
      within(path(speed).perigeeRadius, r0, 1e-12);
    }
    for (const speed of [VC, 10000]) expect(path(speed).impact).toBeNull();
  });

  it('gives no period for a path that ends on the ground; its highest point is the cannon', () => {
    const p = path(340.29);
    expect(p.period).toBeNull();
    within(p.apogeeRadius, r0, 1e-12);
    expect(p.perigeeRadius).toBeLessThan(R);
  });
});

describe('SIM-004.4 the impact', () => {
  it.each([120 / 3.6, 900 / 3.6, 3 * 340.29, 10 * 340.29, 6000])(
    'at %f m/s is the analytic crossing of the surface, as numerical stepping finds it',
    (speed) => {
      const p = path(speed);
      expect(radiusAt(p, p.impact.angle)).toBeCloseTo(R, 3);
      const [x, y] = integrate(speed, p.impact.time, 20000);
      // Tolerance 1 mm: the step of the integration is far finer than that.
      expect(Math.abs(Math.hypot(x, y) - R)).toBeLessThan(1e-3);
      expect(Math.abs(Math.atan2(x, y) - p.impact.angle) * R).toBeLessThan(1e-3);
    },
  );

  // The limit of a flat Earth: fall from H under g less the centripetal share v^2/r. Tolerance
  // 0.2 %: gravity changes by 0.06 % over the 2 km of the fall.
  it('of a slow shot is the fall of a stone, lengthened by the curvature', () => {
    for (const speed of [120 / 3.6, 900 / 3.6, 340.29]) {
      const r = R + H / 2;
      const time = Math.sqrt((2 * H) / (GM / r ** 2 - speed ** 2 / r));
      within(path(speed).impact.time, time, 2e-3);
      within(path(speed).impact.angle * R, speed * time, 3e-3);
    }
  });

  it('keeps the ball on the ground after it has landed', () => {
    const p = path(340.29);
    const landed = stateAtTime(p, p.impact.time);
    expect(stateAtTime(p, p.impact.time + 100)).toEqual(landed);
    expect(landed.radius).toBeCloseTo(R, 3);
  });
});

// Chore c8, point 4: reference values computed by the architect with mu = 3.986004418e14 m^3/s^2,
// R = 6371 km and a = 340.29 m/s, for a launch at 2 km. The repository's mu differs by 4 parts in
// 10^9. Tolerance: half a unit of the last digit given, 0.005 s and 0.005 km.
describe('SIM-004.8 the fall over a flat Earth and over the round one', () => {
  const flat = (speed) => flatFall({ height: 2000, speed, mu: GM, surfaceRadius: R });
  const near = (actual, expected) =>
    expect(Math.abs(actual - expected), `${actual} against ${expected}`).toBeLessThanOrEqual(0.005);

  it('lasts 20.18 s over a flat Earth, whatever the speed', () => {
    for (const speed of [120 / 3.6, 250, 3 * 340.29, 10 * 340.29]) near(flat(speed).time, 20.18);
  });

  it.each([
    ['a car', 120 / 3.6, 0.67],
    ['an aeroplane', 250, 5.05],
    ['Mach 3', 3 * 340.29, 20.6],
    ['Mach 10', 10 * 340.29, 68.68],
  ])('carries %s as far over a flat Earth as the reference says', (_, speed, km) => {
    near(flat(speed).distance / 1000, km);
  });

  it.each([
    ['a car', 120 / 3.6, 0.67],
    ['an aeroplane', 250, 5.05],
    ['Mach 3', 3 * 340.29, 20.78],
    ['Mach 10', 10 * 340.29, 76.09],
  ])('carries %s as far along the ground of the round Earth', (_, speed, km) => {
    near((path(speed).impact.angle * R) / 1000, km);
  });

  it('takes 22.36 s at Mach 10 on the round Earth', () => {
    near(path(10 * 340.29).impact.time, 22.36);
  });

  it.each([[{ height: 0 }], [{ speed: -1 }], [{ mu: NaN }], [{ surfaceRadius: 0 }]])(
    'refuses %o',
    (wrong) => {
      const good = { height: 2000, speed: 100, mu: GM, surfaceRadius: R };
      expect(() => flatFall({ ...good, ...wrong })).toThrow(RangeError);
    },
  );
});

describe('SIM-004.4 the motion along the path', () => {
  const SPEEDS = [120 / 3.6, 10 * 340.29, VC, 9000, 10000, Math.SQRT2 * VC, 12000];

  it.each(SPEEDS)('at %f m/s agrees with numerical stepping', (speed) => {
    const p = path(speed);
    const span = p.impact ? p.impact.time : 3000;
    for (const share of [0.25, 0.5, 0.9]) {
      const s = stateAtTime(p, share * span);
      const [x, y, vx, vy] = integrate(speed, share * span, 20000);
      expect(Math.hypot(s.x - x, s.y - y)).toBeLessThan(0.5);
      expect(Math.hypot(s.vx - vx, s.vy - vy)).toBeLessThan(1e-3);
    }
  });

  // Tolerance 1e-9 relative: rounding of double precision, also on the nearly radial slow paths.
  it.each(SPEEDS)('at %f m/s conserves energy and angular momentum', (speed) => {
    const p = path(speed);
    const energy = speed ** 2 / 2 - GM / r0;
    const momentum = r0 * speed;
    const span = p.impact ? p.impact.time : (p.period ?? 4000);
    for (let k = 0; k <= 40; k++) {
      const s = stateAtTime(p, (k / 40) * span);
      const now = (s.vx ** 2 + s.vy ** 2) / 2 - GM / Math.hypot(s.x, s.y);
      // Against the depth of the well: the energy of the parabola is zero.
      expect(Math.abs(now - energy) / (GM / r0)).toBeLessThan(1e-9);
      within(s.y * s.vx - s.x * s.vy, momentum, 1e-9);
      expect(s.speed).toBeCloseTo(Math.hypot(s.vx, s.vy), 6);
      expect(s.radius).toBeCloseTo(Math.hypot(s.x, s.y), 3);
    }
  });

  it('starts at the cannon, horizontally', () => {
    for (const speed of SPEEDS) {
      const s = stateAtTime(path(speed), 0);
      expect(s.angle).toBeCloseTo(0, 12);
      expect(s.x).toBeCloseTo(0, 6);
      expect(s.y).toBeCloseTo(r0, 3);
      within(s.vx, speed, 1e-9);
      expect(Math.abs(s.vy)).toBeLessThan(1e-6);
    }
  });

  it('varies in speed on an ellipse: fastest at perigee, slowest at apogee', () => {
    const p = path(10000);
    const apogee = stateAtTime(p, p.period / 2);
    expect(apogee.angle).toBeCloseTo(Math.PI, 9);
    within(apogee.speed, (10000 * r0) / p.apogeeRadius, 1e-9);
  });

  it.each([VC, 0.99999 * VC, 10000])(
    'at %f m/s the angle goes on past each revolution',
    (speed) => {
      const p = path(speed);
      expect(stateAtTime(p, p.period).angle).toBeCloseTo(2 * Math.PI, 8);
      expect(stateAtTime(p, 2.5 * p.period).angle).toBeCloseTo(5 * Math.PI, 8);
      let last = -1;
      for (let k = 0; k <= 100; k++) {
        const { angle } = stateAtTime(p, (k / 50) * p.period);
        expect(angle).toBeGreaterThan(last);
        last = angle;
      }
    },
  );

  it.each(SPEEDS)(
    'at %f m/s the time at an angle is the inverse of the angle at a time',
    (speed) => {
      const p = path(speed);
      const most = p.impact ? p.impact.angle : 2;
      for (const share of [0, 0.3, 0.7, 1]) {
        const time = timeAtAngle(p, share * most);
        within(stateAtTime(p, time).angle + 1, share * most + 1, 1e-9);
      }
    },
  );

  it('gives the time of a whole revolution and more on a closed path', () => {
    const p = path(10000);
    within(timeAtAngle(p, 2 * Math.PI), p.period, 1e-9);
    within(timeAtAngle(p, 5 * Math.PI), 2.5 * p.period, 1e-9);
  });
});

// SIM-004.7: reaching the Moon does not require escape speed.
describe('SIM-004.7 the Moon is reached below escape speed', () => {
  it('an apogee at the Moon needs less than the escape speed', () => {
    const k = (2 * MOON) / (MOON + r0);
    const speed = VC * Math.sqrt(k);
    expect(path(speed).apogeeRadius / MOON).toBeCloseTo(1, 9);
    expect(speed).toBeLessThan(escapeSpeed(GM, r0));
    expect(escapeSpeed(GM, r0) - speed).toBeLessThan(100);
  });
});

describe('SIM-004 model input', () => {
  it.each([
    [{ speed: 0 }],
    [{ speed: -1 }],
    [{ speed: NaN }],
    [{ radius: R }],
    [{ radius: Infinity }],
    [{ mu: 0 }],
    [{ surfaceRadius: 0 }],
  ])('refuses %o', (wrong) => {
    const good = { radius: r0, speed: 100, mu: GM, surfaceRadius: R };
    expect(() => launchPath({ ...good, ...wrong })).toThrow(RangeError);
  });

  it('refuses a negative time or angle, and an angle an open path never reaches', () => {
    expect(() => stateAtTime(path(VC), -1)).toThrow(RangeError);
    expect(() => timeAtAngle(path(VC), -1)).toThrow(RangeError);
    expect(() => timeAtAngle(path(12000), Math.PI)).toThrow(RangeError);
  });
});
