import { describe, it, expect } from 'vitest';
import {
  KILOPARSEC,
  NGC3198,
  PLANETS,
  besselI,
  besselK,
  darkShare,
  discMassInside,
  discSpeed,
  haloDensity,
  haloMassInside,
  haloSpeed,
  massFromSpeed,
  orbitalPeriod,
  pointMassSpeed,
  totalSpeed,
} from '../../../site/lib/physics/galaxy-rotation.js';
import { ASTRONOMICAL_UNIT, SECONDS_PER_DAY, SUN_GM } from '../../../site/lib/physics/constants.js';

const kpc = (r) => r * KILOPARSEC;
const km = (v) => v / 1000;

// T. S. van Albada, J. N. Bahcall, K. Begeman, R. Sancisi, "Distribution of dark matter in the
// spiral galaxy NGC 3198", Astrophysical Journal 295, 305 (1985),
// https://articles.adsabs.harvard.edu/pdf/1985ApJ...295..305V, opened 2026-12-04.
// A few values of its Table 2 (H I rotation curve), quoted here to check the model against:
// [distance from the centre in arcminutes (1' = 2.68 kpc), speed km/s, uncertainty km/s]. They
// are measurements and are not shown on the page.
const MEASURED = [
  [0.5, 92, 8],
  [1.5, 142, 4],
  [3.0, 156, 2],
  [5.0, 154, 2],
  [7.0, 148, 2],
  [9.0, 148, 2],
  [11.0, 149, 3],
];
// Over all 28 values of the table the model departs by at most 2.1 uncertainties (13.4 kpc).
const TOLERANCE_IN_UNCERTAINTIES = 2.5;

describe('physics SIM-012: the integrals of the disc formula', () => {
  // The ascending series of I_n (https://dlmf.nist.gov/10.25.E2) and of K_0
  // (https://dlmf.nist.gov/10.31.E2), which share nothing with the integrals the model uses.
  const seriesI = (n, x) => {
    let term = (x / 2) ** n;
    for (let k = 1; k <= n; k++) term /= k;
    let sum = term;
    for (let k = 1; k < 40; k++) {
      term *= (x * x) / 4 / (k * (n + k));
      sum += term;
    }
    return sum;
  };
  const seriesK0 = (x) => {
    const EULER = 0.5772156649015329;
    let term = 1;
    let harmonic = 0;
    let sum = 0;
    for (let k = 1; k < 40; k++) {
      term *= (x * x) / 4 / (k * k);
      harmonic += 1 / k;
      sum += harmonic * term;
    }
    return -(Math.log(x / 2) + EULER) * seriesI(0, x) + sum;
  };

  it('gives I0, I1 and K0 as their series do', () => {
    for (const x of [0.02, 0.2, 1, 2.8]) {
      expect(besselI(0, x) / seriesI(0, x)).toBeCloseTo(1, 10);
      expect(besselI(1, x) / seriesI(1, x)).toBeCloseTo(1, 10);
      expect(besselK(0, x) / seriesK0(x)).toBeCloseTo(1, 9);
    }
  });

  // https://dlmf.nist.gov/10.28.E2
  it('satisfies the Wronskian I0 K1 + I1 K0 = 1/x over the arguments used', () => {
    for (const x of [0.02, 0.2, 1, 2.8, 5.6, 9]) {
      const w = besselI(0, x) * besselK(1, x) + besselI(1, x) * besselK(0, x);
      expect(w * x, `${x}`).toBeCloseTo(1, 8);
    }
  });
});

describe('physics SIM-012: point mass', () => {
  it('is sqrt(GM/r): the Earth around the Sun', () => {
    // NASA planetary fact sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/, opened
    // 2026-12-04: mean orbital velocity of the Earth 29.8 km/s at 149.6 million km.
    expect(km(pointMassSpeed(SUN_GM, 149.6e9))).toBeCloseTo(29.8, 1);
  });

  it('gives each planet of the comparison its published mean orbital speed', () => {
    expect(PLANETS.map((p) => p.key)).toEqual([
      'mercury',
      'venus',
      'earth',
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]);
    for (const planet of PLANETS) {
      const model = km(pointMassSpeed(SUN_GM, planet.distance));
      // 1.5 %: the table gives a mean over an ellipse; Mercury's is the most eccentric.
      expect(Math.abs(model / km(planet.speed) - 1), planet.key).toBeLessThan(0.015);
    }
    expect(PLANETS[0].distance).toBe(57.9e9);
    expect(PLANETS[7]).toMatchObject({ distance: 4515e9, speed: 5400 });
    expect(PLANETS[2].distance / ASTRONOMICAL_UNIT).toBeCloseTo(1, 3);
  });
});

describe('physics SIM-012: the published mass model of NGC 3198', () => {
  it('has the parameters of the maximum disc fit (Figure 4 of the paper)', () => {
    expect(NGC3198).toMatchObject({
      distanceMpc: 9.2,
      discMass: 3.1e10,
      haloExponent: 2.1,
      shareRadius: 30 * KILOPARSEC,
    });
    expect(NGC3198.scaleLength / KILOPARSEC).toBeCloseTo(2.68, 12);
    expect(NGC3198.haloCore / KILOPARSEC).toBeCloseTo(8.5, 12);
    // rho(8 kpc) = 0.0040 solar masses in a cubic parsec.
    const parsec = KILOPARSEC / 1000;
    expect(haloDensity(kpc(8)) * parsec ** 3).toBeCloseTo(0.004, 12);
    expect(NGC3198.measured.from / KILOPARSEC).toBeCloseTo(0.67, 12);
    expect(NGC3198.measured.to / KILOPARSEC).toBeCloseTo(29.48, 12);
  });

  it('takes the parsec as 648000/pi astronomical units', () => {
    expect(KILOPARSEC).toBeCloseTo(((648000 / Math.PI) * ASTRONOMICAL_UNIT * 1000) / 1, -6);
  });

  it('disc alone peaks at 2.15 scale lengths with 140 km/s (Freeman 1970; the paper)', () => {
    let best = { speed: 0, radius: 0 };
    for (let r = 1; r <= 12; r += 0.005) {
      const speed = discSpeed(kpc(r));
      if (speed > best.speed) best = { speed, radius: r };
    }
    // The paper: maximum at 2.2 scale lengths, "Vmax(disk) to 140 km/s".
    expect(best.radius / 2.68).toBeCloseTo(2.15, 2);
    expect(Math.abs(km(best.speed) - 140)).toBeLessThan(1.5);
  });

  // K. C. Freeman, Astrophysical Journal 160, 811 (1970), Appendix A: the speed of the disc is
  // greatest at R = 2.151 h and is there 0.623 (G M / h)^0.5, both printed to three decimals.
  // The power series of DLMF 10.25.E2 and 10.31 give 2.150 and 0.6221 for the same expression, so
  // the tolerances are one or two units of the last printed figure.
  it('disc alone has the peak that Freeman prints', () => {
    const { discMass, scaleLength } = NGC3198;
    let best = { speed: 0, lengths: 0 };
    for (let lengths = 1.5; lengths <= 3; lengths += 0.0002) {
      const speed = discSpeed(lengths * scaleLength);
      if (speed > best.speed) best = { speed, lengths };
    }
    expect(Math.abs(best.lengths - 2.151)).toBeLessThan(0.002);
    const unit = Math.sqrt((discMass * SUN_GM) / scaleLength);
    expect(Math.abs(best.speed / unit - 0.623)).toBeLessThan(0.001);
  });

  it('far out the disc acts like a point mass of its whole mass', () => {
    const r = kpc(200);
    const point = pointMassSpeed(NGC3198.discMass * SUN_GM, r);
    expect(Math.abs(discSpeed(r) / point - 1)).toBeLessThan(0.005);
    expect(discMassInside(r) / NGC3198.discMass).toBeCloseTo(1, 10);
  });

  it('halo alone: its mass grows far out as r^(3 - 2.1), so its speed falls very slowly', () => {
    // Between successive shells, which leaves the core out of the comparison.
    const shell = (r) => haloMassInside(kpc(2 * r)) - haloMassInside(kpc(r));
    expect(Math.log2(shell(400) / shell(200))).toBeCloseTo(0.9, 2);
    expect(Math.log2(haloDensity(kpc(400)) / haloDensity(kpc(200)))).toBeCloseTo(-2.1, 2);
    expect(haloSpeed(kpc(800))).toBeLessThan(haloSpeed(kpc(400)));
    expect(haloSpeed(kpc(800))).toBeGreaterThan(0.9 * haloSpeed(kpc(400)));
  });

  it('reproduces the masses the paper states', () => {
    // "The ratio of dark matter to visible matter inside the last point of the rotation curve
    // (at 30 kpc) is 3.9", 0.8 at R25 (4.2' = 11.3 kpc), 1.5 at the Holmberg radius (15.9 kpc),
    // there against the disc mass; "the total mass inside 30 kpc is 15 x 10^10". Printed to two
    // figures.
    const ratio = (r) => haloMassInside(kpc(r)) / discMassInside(kpc(r));
    expect(Math.abs(ratio(30) - 3.9)).toBeLessThan(0.05);
    expect(Math.abs(ratio(11.3) - 0.8)).toBeLessThan(0.05);
    expect(Math.abs(ratio(15.9) - 1.5)).toBeLessThan(0.05);
    expect(Math.abs((haloMassInside(kpc(30)) + discMassInside(kpc(30))) / 1e10 - 15)).toBeLessThan(
      0.5,
    );
  });

  it('follows the measured speeds at the documented amount (SIM-012.7)', () => {
    for (const [arcmin, speed, error] of MEASURED) {
      const model = km(totalSpeed(kpc(arcmin * 2.68), 1));
      expect(Math.abs(model - speed), `${arcmin}'`).toBeLessThan(
        TOLERANCE_IN_UNCERTAINTIES * error,
      );
    }
  });

  it('without the halo equals the disc and falls away from them far out (SIM-012.7)', () => {
    for (const r of [1, 10, 30]) expect(totalSpeed(kpc(r), 0)).toBe(discSpeed(kpc(r)));
    for (const [arcmin, speed, error] of MEASURED.filter(([m]) => m >= 5)) {
      expect(speed - km(totalSpeed(kpc(arcmin * 2.68), 0))).toBeGreaterThan(10 * error);
    }
    expect(totalSpeed(kpc(30), 0)).toBeLessThan(totalSpeed(kpc(15), 0));
  });

  it('adds the parts as squares, and scales the halo with the amount', () => {
    for (const r of [2, 9, 27]) {
      for (const amount of [0.5, 1, 2]) {
        expect(totalSpeed(kpc(r), amount)).toBeCloseTo(
          Math.hypot(discSpeed(kpc(r)), haloSpeed(kpc(r), amount)),
          6,
        );
        expect(haloSpeed(kpc(r), amount)).toBeCloseTo(Math.sqrt(amount) * haloSpeed(kpc(r)), 6);
        expect(haloMassInside(kpc(r), amount)).toBeCloseTo(amount * haloMassInside(kpc(r)), 0);
      }
    }
  });

  it('mass from speed, M = v^2 r / G, is the mass of the halo profile', () => {
    const r = kpc(20);
    expect(massFromSpeed(haloSpeed(r), r) / haloMassInside(r)).toBeCloseTo(1, 12);
  });

  it('the mass of the halo is the integral of its density', () => {
    const R = kpc(30);
    let sum = 0;
    const n = 20000;
    for (let i = 0; i < n; i++) {
      const r = ((i + 0.5) * R) / n;
      sum += 4 * Math.PI * r * r * haloDensity(r) * (R / n);
    }
    expect(haloMassInside(R) / sum).toBeCloseTo(1, 6);
  });

  it('the share of dark matter inside 30 kpc: none, 80 % as documented', () => {
    expect(darkShare(0)).toBe(0);
    expect(darkShare(1)).toBeCloseTo(3.9356 / 4.9356, 3);
    expect(darkShare(2)).toBeCloseTo((2 * 3.9356) / (1 + 2 * 3.9356), 3);
  });

  it('the centre is at rest and negative distances are refused', () => {
    expect([discSpeed(0), haloSpeed(0), totalSpeed(0, 1), haloMassInside(0)]).toEqual([0, 0, 0, 0]);
    expect(() => discSpeed(-1)).toThrow(RangeError);
    expect(() => haloSpeed(Number.NaN)).toThrow(RangeError);
    expect(() => totalSpeed(kpc(1), -0.5)).toThrow(RangeError);
  });

  it('period of a circular orbit: 2 pi r / v, in seconds', () => {
    const r = kpc(20);
    const v = totalSpeed(r, 1);
    expect(orbitalPeriod(r, v)).toBeCloseTo((2 * Math.PI * r) / v, 0);
    // Some 800 million years at 20 kpc.
    const million = 1e6 * 365.25 * SECONDS_PER_DAY;
    expect(orbitalPeriod(r, v) / million).toBeGreaterThan(800);
    expect(orbitalPeriod(r, v) / million).toBeLessThan(870);
    expect(() => orbitalPeriod(r, 0)).toThrow(RangeError);
  });
});

describe('physics SIM-012: the planets as the source prints them', () => {
  // NASA planetary fact sheet, opened 2026-12-04: distance in 10^6 km, orbital velocity in km/s.
  it('takes every distance and speed exactly', () => {
    expect(PLANETS.map((p) => [p.key, p.distance / 1e9, p.speed / 1000])).toEqual([
      ['mercury', 57.9, 47.4],
      ['venus', 108.2, 35],
      ['earth', 149.6, 29.8],
      ['mars', 228, 24.1],
      ['jupiter', 778.5, 13.1],
      ['saturn', 1432, 9.7],
      ['uranus', 2867, 6.8],
      ['neptune', 4515, 5.4],
    ]);
  });
});
