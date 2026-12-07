import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';
import { ARCSECOND, DEGREE, separation } from '../../../site/lib/physics/angles.js';
import { atEpoch, readCatalogue } from '../../../site/lib/physics/star-catalogue.js';

const data = JSON.parse(
  readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8'),
);
const catalogue = readCatalogue(data);

// Independent reference: the Hipparcos Catalogue (ESA 1997, VizieR I/239/hip_main), the
// columns RAICRS and DEICRS in degrees, epoch J1991.25, opened 2026-12-05.
const HIPPARCOS = [
  [32349, 'Sirius', 101.288541, -16.713143],
  [69673, 'Arcturus', 213.918114, 19.18727],
  [91262, 'Vega', 279.234108, 38.782993],
  [24608, 'Capella', 79.172065, 45.999029],
  [54061, 'Dubhe', 165.932654, 61.751119],
  [53910, 'Merak', 165.459961, 56.382345],
  [65378, 'Mizar', 200.980916, 54.925415],
  [65477, 'Alcor', 201.305898, 54.987999],
  [11767, 'Polaris', 37.946147, 89.264138],
  [26727, 'Alnitak', 85.189687, -1.942578],
  [37279, 'Procyon', 114.827242, 5.227508],
  [27989, 'Betelgeuse', 88.792872, 7.407036],
];

describe('the shared catalogue of stars', () => {
  it('reads every row, in radians, with its name, designation and constellation', () => {
    expect(catalogue.stars).toHaveLength(data.stars.length);
    expect(catalogue.stars.length).toBeGreaterThan(8000);
    const dubhe = catalogue.byHip.get(54061);
    expect(dubhe).toMatchObject({ name: 'Dubhe', bayer: 'Alp', constellation: 'UMa', hr: 4301 });
    expect(dubhe.magnitude).toBe(1.81);
    // 11.062155 h, from the file: 165.932325 degrees.
    expect(dubhe.ra / DEGREE).toBeCloseTo(165.932325, 6);
    expect(catalogue.byName.get('Mizar')).toBe(catalogue.byHip.get(65378));
    expect(catalogue.byHip.get(0)).toBeUndefined();
  });

  it('keeps the stars of the Yale catalogue without a Hipparcos number, by their own number', () => {
    const without = catalogue.stars.filter((s) => s.hip === 0 && s.hr !== 0);
    expect(without.length).toBeGreaterThan(0);
    for (const star of without) expect(catalogue.byHr.get(star.hr)).toBe(star);
  });

  it('agrees with the Hipparcos Catalogue within an arcsecond, once the proper motion is undone', () => {
    // The file gives the positions of J2000.0, the Hipparcos Catalogue those of J1991.25.
    for (const [hip, name, ra, dec] of HIPPARCOS) {
      const there = atEpoch(catalogue.byHip.get(hip), -8.75);
      const gap = separation(
        { ra: there.ra, dec: there.dec },
        { ra: ra * DEGREE, dec: dec * DEGREE },
      );
      expect(gap / ARCSECOND, name).toBeLessThan(1);
    }
  });

  it('moves a star by its proper motion, the motion in right ascension as seen on the sky', () => {
    const arcturus = catalogue.byHip.get(69673);
    const later = atEpoch(arcturus, 27);
    // Proper motion of Arcturus in the file: -1093.45 and -1999.4 mas per year.
    expect((later.dec - arcturus.dec) / ARCSECOND).toBeCloseTo((-1999.4 * 27) / 1000, 3);
    expect(((later.ra - arcturus.ra) * Math.cos(arcturus.dec)) / ARCSECOND).toBeCloseTo(
      (-1093.45 * 27) / 1000,
      2,
    );
    expect(atEpoch(arcturus, 0)).toEqual({ ra: arcturus.ra, dec: arcturus.dec });
  });
});
