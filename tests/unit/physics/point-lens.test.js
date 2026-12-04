// SIM-008: one point mass as a thin lens. Reference values are independent of the model code.
// All sources were opened on 2026-12-04.
import { describe, it, expect } from 'vitest';
import {
  einsteinRadius,
  grazingDeflection,
  imageAngles,
  imageOutlines,
  pointMagnification,
  sourceBrightening,
} from '../../../site/lib/physics/point-lens.js';
import {
  ASTRONOMICAL_UNIT,
  PARSEC,
  SOLAR_RADIUS,
  SUN_GM,
} from '../../../site/lib/physics/constants.js';

const ARCSEC = Math.PI / 648000;
const KPC = 1000 * PARSEC;
const GPC = 1e9 * PARSEC;
const close = (value, reference, relative) =>
  expect(Math.abs(value / reference - 1), `${value} against ${reference}`).toBeLessThanOrEqual(
    relative,
  );

describe('constants', () => {
  // IAU 2015 Resolution B2, note 4 (arXiv:1510.06262): the parsec is exactly 648000/pi au.
  it('has the parsec of the IAU', () => {
    expect(PARSEC).toBe((ASTRONOMICAL_UNIT * 648000) / Math.PI);
    close(PARSEC, 3.085677581491367e16, 1e-15);
  });
});

describe('SIM-008 deflection and the Einstein radius', () => {
  // C. M. Will, The Confrontation between General Relativity and Experiment (arXiv:1403.7377),
  // eq. 60 with gamma = 1: 1.7505 arcsec for a ray grazing the Sun. 0.1 %: Will's figure is for
  // the solar radius and mass of that review, ours are the IAU radius and the JPL value of GM.
  it('bends light grazing the Sun by 1.75 arcsec', () => {
    close(grazingDeflection(SUN_GM, SOLAR_RADIUS) / ARCSEC, 1.7505, 1e-3);
  });

  // Narayan and Bartelmann, Lectures on Gravitational Lensing (arXiv:astro-ph/9606001), eq. 21
  // and the two examples under it, with D = Dd Ds / Dds. 1 %: given to one figure, "0.9", the
  // formula itself gives 0.902.
  it('gives 0.9 mas for a solar mass and 0.9 arcsec for 1e11 solar masses', () => {
    const star = einsteinRadius({ gm: SUN_GM, dl: 5 * KPC, ds: 10 * KPC, dls: 5 * KPC });
    close(star / (1e-3 * ARCSEC), 0.902, 0.01);
    const galaxy = einsteinRadius({ gm: 1e11 * SUN_GM, dl: GPC / 2, ds: GPC, dls: GPC / 2 });
    close(galaxy / ARCSEC, 0.902, 0.01);
  });

  it('grows with the square root of the mass', () => {
    const at = { dl: 4 * KPC, ds: 8 * KPC, dls: 4 * KPC };
    close(
      einsteinRadius({ gm: 4 * SUN_GM, ...at }),
      2 * einsteinRadius({ gm: SUN_GM, ...at }),
      1e-15,
    );
  });

  it('refuses a mass or a distance that is not positive', () => {
    const at = { gm: SUN_GM, dl: KPC, ds: 2 * KPC, dls: KPC };
    for (const key of Object.keys(at)) {
      expect(() => einsteinRadius({ ...at, [key]: 0 }), key).toThrow(RangeError);
      expect(() => einsteinRadius({ ...at, [key]: NaN }), key).toThrow(RangeError);
    }
    expect(() => grazingDeflection(SUN_GM, -1)).toThrow(RangeError);
  });
});

describe('SIM-008.2 the two images of a point', () => {
  // At an offset of one Einstein radius the images lie at the golden ratio and at its inverse.
  it('lie where the lens equation puts them', () => {
    const { upper, lower } = imageAngles(1, 1);
    expect(upper).toBeCloseTo(1.618033988749895, 14);
    expect(lower).toBeCloseTo(-0.618033988749895, 14);
    for (const beta of [-3, -0.7, -1e-6, 0, 0.2, 2.5]) {
      for (const theta of Object.values(imageAngles(beta, 1.3))) {
        expect(theta - (1.3 * 1.3) / theta).toBeCloseTo(beta, 12);
      }
    }
  });

  it('keep their sides as the source crosses behind the lens', () => {
    for (const beta of [-2, -0.1, 0, 0.1, 2]) {
      const { upper, lower } = imageAngles(beta, 1);
      expect(upper).toBeGreaterThan(0);
      expect(lower).toBeLessThan(0);
    }
    expect(imageAngles(0, 2.5)).toEqual({ upper: 2.5, lower: -2.5 });
  });
});

describe('SIM-008 brightening of a point source', () => {
  it('is 3 / sqrt 5 at an offset of one Einstein radius', () => {
    close(pointMagnification(1).total, 3 / Math.sqrt(5), 1e-15);
    close(pointMagnification(-1).total, 1.3416407864998738, 1e-15);
  });

  it('tends to 1 far from the lens, the second image fading away', () => {
    const far = pointMagnification(100);
    expect(far.total).toBeCloseTo(1, 7);
    expect(far.minor).toBeLessThan(1e-7);
  });

  it('is the sum of the two images, which differ by exactly 1', () => {
    for (const u of [0.05, 0.5, 1.7]) {
      const { total, major, minor } = pointMagnification(u);
      expect(major + minor).toBeCloseTo(total, 12);
      expect(major - minor).toBeCloseTo(1, 12);
    }
  });

  it('is not defined for a point exactly behind the lens', () => {
    expect(() => pointMagnification(0)).toThrow(RangeError);
  });
});

describe('SIM-008.4 the images of a source with a size', () => {
  const onCircle = (points, beta, radius, thetaE) => {
    for (const { x, y } of points) {
      const r2 = x * x + y * y;
      const k = 1 - (thetaE * thetaE) / r2;
      expect(Math.hypot(x * k, y * k - beta)).toBeCloseTo(radius, 10);
    }
  };

  it('map every point of the outlines back onto the outline of the source', () => {
    for (const beta of [-1.9, -0.2, 0, 0.1, 0.149, 0.151, 1]) {
      const { upper, lower } = imageOutlines({ beta, radius: 0.15, thetaE: 1.1 });
      onCircle(upper, beta, 0.15, 1.1);
      onCircle(lower, beta, 0.15, 1.1);
    }
  });

  // The upper image is the one above the lens, whichever side the source is on.
  it('keep the upper image above the lens and the lower one below it', () => {
    for (const beta of [-2, -0.4, 0.4, 2]) {
      const { upper, lower } = imageOutlines({ beta, radius: 0.15, thetaE: 1 });
      expect(Math.min(...upper.map((p) => p.y)), `upper at ${beta}`).toBeGreaterThan(0);
      expect(Math.max(...lower.map((p) => p.y)), `lower at ${beta}`).toBeLessThan(0);
    }
  });

  it('are two separate images beside the lens, and a ring when the source covers it', () => {
    expect(imageOutlines({ beta: 0.5, radius: 0.15, thetaE: 1 }).ring).toBe(false);
    expect(imageOutlines({ beta: -0.1, radius: 0.15, thetaE: 1 }).ring).toBe(true);
    const { upper, lower, ring } = imageOutlines({ beta: 0, radius: 0.15, thetaE: 1 });
    expect(ring).toBe(true);
    const outer = (0.15 + Math.sqrt(0.15 ** 2 + 4)) / 2;
    for (const p of upper) expect(Math.hypot(p.x, p.y)).toBeCloseTo(outer, 12);
    for (const p of lower) expect(Math.hypot(p.x, p.y)).toBeCloseTo(outer - 0.15, 12);
  });

  // The ring of radius thetaE: a very small source exactly behind the lens.
  it('close to a ring of the Einstein radius for a very small source', () => {
    const { upper, lower } = imageOutlines({ beta: 0, radius: 1e-6, thetaE: 2 });
    for (const p of [...upper, ...lower]) expect(Math.hypot(p.x, p.y)).toBeCloseTo(2, 5);
  });

  it('are drawn without jumps, also where the edge of the source passes the lens', () => {
    for (const beta of [0.14, 0.1499, 0.15, 0.1501, 0.16, -0.15]) {
      const { upper, lower } = imageOutlines({ beta, radius: 0.15, thetaE: 1 });
      for (const line of [upper, lower]) {
        const steps = line.map((p, i) => {
          const q = line[(i + 1) % line.length];
          return Math.hypot(p.x - q.x, p.y - q.y);
        });
        expect(Math.max(...steps), `${beta}`).toBeLessThan(0.06);
      }
    }
  });

  // Surface brightness is conserved, so the area of the images over that of the source is the
  // brightening. For a small source it is the brightening of a point: 0.1 %.
  it('have an area that is the brightening of a point, for a small source', () => {
    for (const u of [0.5, 1, 2]) {
      close(
        sourceBrightening({ beta: u, radius: 0.01, thetaE: 1 }),
        pointMagnification(u).total,
        1e-3,
      );
    }
  });

  // Exactly behind the lens a uniform disc of radius rho is brightened sqrt(rho^2 + 4) / rho
  // times (the area between circles of radii (sqrt(rho^2 + 4) +- rho) / 2). 0.05 %: polygon.
  it('have the exact area of the ring when the source is centred behind the lens', () => {
    for (const radius of [0.05, 0.15, 0.6]) {
      close(
        sourceBrightening({ beta: 0, radius, thetaE: 1 }),
        Math.sqrt(radius ** 2 + 4) / radius,
        5e-4,
      );
    }
  });

  it('brighten evenly through the moment the edge passes the lens', () => {
    const at = (beta) => sourceBrightening({ beta, radius: 0.15, thetaE: 1 });
    close(at(0.1499), at(0.15), 5e-3);
    close(at(0.1501), at(0.15), 5e-3);
    expect(at(0)).toBeGreaterThan(at(0.15));
    expect(at(0.15)).toBeGreaterThan(at(0.4));
  });

  it('scale with the angles', () => {
    close(
      sourceBrightening({ beta: 2, radius: 0.3, thetaE: 2 }),
      sourceBrightening({ beta: 1, radius: 0.15, thetaE: 1 }),
      1e-12,
    );
  });

  it('refuse a source without size or a lens without mass', () => {
    expect(() => imageOutlines({ beta: 0, radius: 0, thetaE: 1 })).toThrow(RangeError);
    expect(() => imageOutlines({ beta: 0, radius: 0.1, thetaE: 0 })).toThrow(RangeError);
    expect(() => imageOutlines({ beta: NaN, radius: 0.1, thetaE: 1 })).toThrow(RangeError);
  });
});
