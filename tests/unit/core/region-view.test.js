import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';
import { ARCMINUTE, ARCSECOND, DEGREE } from '../../../site/lib/physics/angles.js';
import { PARSEC } from '../../../site/lib/physics/constants.js';
import { readCatalogue } from '../../../site/lib/physics/star-catalogue.js';
import { REGIONS } from '../../../site/lib/core/night-view.js';
import { levelsOf, regionView } from '../../../site/lib/core/region-view.js';

const catalogue = readCatalogue(
  JSON.parse(readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8')),
);
const view = (region, level = 0) => regionView({ catalogue, region, level });
const angle = (v, id) => v.angles.find((a) => a.id === id).value;

describe('the regions and their views', () => {
  it('has the levels the owner gave: Mizar and Alcor two, the rest one (epsilon Lyrae is one view)', () => {
    expect(REGIONS.map(levelsOf)).toEqual([1, 2, 1, 1]);
    expect(() => view('moon')).toThrow(RangeError);
    expect(() => view('bowl', 1)).toThrow(RangeError);
  });

  it('puts every star at its offset from the middle of the view: east and north, rad', () => {
    for (const region of REGIONS) {
      const v = view(region);
      expect(v.field, region).toBeGreaterThan(0);
      for (const s of v.stars) {
        expect(Math.hypot(s.east, s.north), `${region} ${s.id}`).toBeLessThanOrEqual(
          v.field * 1.01,
        );
      }
    }
  });
});

describe('region 1: the bowl of the Big Dipper', () => {
  const v = view('bowl');

  it('has the two pointer distances from the catalogue: 10.23 and 5.37 degrees (Hipparcos)', () => {
    expect(Math.abs(angle(v, 'megrez-dubhe') / DEGREE - 10.23)).toBeLessThan(0.03);
    expect(Math.abs(angle(v, 'dubhe-merak') / DEGREE - 5.37)).toBeLessThan(0.03);
    expect(v.stars.map((s) => s.id).sort()).toEqual(['dubhe', 'megrez', 'merak', 'phecda']);
  });

  it('draws the hand measures as approximate: a fist about 10 degrees, three fingers about 5', () => {
    expect(v.hand.map((h) => h.angle / DEGREE)).toEqual([10, 5]);
    expect(v.scaleBar.angle).toBeCloseTo(5 * DEGREE, 12);
  });

  it('says that the two pointers are not equally far from us: 38 and 24 parsecs, from the parallaxes', () => {
    // Hipparcos parallaxes 26.38 and 41.07 mas (ESA 1997, VizieR I/239): 1000 / parallax pc.
    expect(v.distances.dubhe / PARSEC).toBeCloseTo(1000 / 26.38, 6);
    expect(v.distances.merak / PARSEC).toBeCloseTo(1000 / 41.07, 6);
  });
});

describe('region 2: Mizar and Alcor, and Mizar itself', () => {
  it('has the pair 11.8 arcminutes apart, against the limit of the eye of one arcminute', () => {
    const v = view('mizar');
    // Mamajek et al. 2010: Alcor 708.55 arcsec from Mizar A; tolerance 2 arcsec (two epochs).
    expect(Math.abs(angle(v, 'mizar-alcor') / ARCSECOND - 708.55)).toBeLessThan(2);
    expect(v.eyeLimit).toBeCloseTo(ARCMINUTE, 12);
    expect(v.apart.value / PARSEC).toBeCloseTo(0.36, 9);
    expect(v.apart.error / PARSEC).toBeCloseTo(0.19, 9);
  });

  it('enlarged further has Mizar as two stars 14.4 arcseconds apart (WDS, STF1744 AB)', () => {
    const v = view('mizar', 1);
    expect(Math.abs(angle(v, 'mizar-ab') / ARCSECOND - 14.4)).toBeLessThan(0.1);
    expect(v.stars).toHaveLength(2);
    expect(v.field).toBeLessThan(30 * ARCSECOND);
  });
});

describe('region 3: the Pleiades', () => {
  const v = view('pleiades');

  it('has the extent of 110 arcminutes and, to the same scale, the disc of the Moon of 1896 arcsec', () => {
    expect(angle(v, 'extent') / ARCMINUTE).toBeCloseTo(110, 9);
    expect(angle(v, 'moon') / ARCSECOND).toBeCloseTo(1896, 9);
    expect(v.discs.map((d) => d.id)).toEqual(['extent', 'moon']);
  });

  it('shows the stars of the cluster from the catalogue, the brightest named', () => {
    expect(v.stars.length).toBeGreaterThanOrEqual(8);
    expect(v.stars.some((s) => s.name === 'Alcyone')).toBe(true);
  });
});

describe('region 4: epsilon Lyrae', () => {
  it('has the two stars the eye sees 208 arcseconds apart (WDS: 207.3 in 1830, 209.4 in 2021)', () => {
    const v = view('lyrae');
    const wide = angle(v, 'wide') / ARCSECOND;
    expect(wide).toBeGreaterThan(206.8);
    expect(wide).toBeLessThan(209.9);
    expect(v.bound.period).toBe(450000);
  });

  it('has each of them as a close pair: 2.1 arcsec (2025, tolerance 0.5) and 2.4 arcsec (tolerance 0.1)', () => {
    const v = view('lyrae');
    expect(Math.abs(angle(v, 'ab') / ARCSECOND - 2.1)).toBeLessThan(0.5);
    expect(Math.abs(angle(v, 'cd') / ARCSECOND - 2.4)).toBeLessThan(0.1);
    expect(v.spans.map((x) => x[2])).toEqual(['wide']);
  });

  it('is one view only, with the close pairs shown enlarged eight times in two round views', () => {
    expect(levelsOf('lyrae')).toBe(1);
    expect(() => view('lyrae', 1)).toThrow(RangeError);
    expect(view('lyrae').enlargement).toBe(8);
  });
});

describe('the regions: no planet (owner, stage three)', () => {
  it('has no region of the planet', () => {
    expect(() => view('planet')).toThrow(RangeError);
  });
});

describe('the first views show the close pairs as pairs (owner, stage two)', () => {
  it('has Mizar as two stars, A and B, in the first view, 14.4 arcseconds apart', () => {
    const v = view('mizar');
    expect(v.doubles).toHaveLength(1);
    const [mizar] = v.doubles;
    expect(mizar.id).toBe('mizar');
    expect(mizar.members.map((m) => m.id)).toEqual(['a', 'b']);
    expect(mizar.members.map((m) => m.magnitude)).toEqual([2.25, 3.87]);
    expect(Math.abs(mizar.separation / ARCSECOND - 14.4)).toBeLessThan(0.1);
    // B lies to the south-east of A (WDS: position angle about 152 degrees).
    expect(mizar.positionAngle / DEGREE).toBeGreaterThan(140);
    expect(mizar.positionAngle / DEGREE).toBeLessThan(165);
    expect(mizar.labelMembers).toBe(true);
    // The distance to Alcor is that of the catalogue and is not changed by this.
    expect(Math.abs(angle(v, 'mizar-alcor') / ARCSECOND - 708.55)).toBeLessThan(2);
  });

  it('has each star of epsilon Lyrae as a pair in the first view, with the true gaps', () => {
    const v = view('lyrae');
    expect(v.doubles.map((d) => d.id)).toEqual(['epsilon1', 'epsilon2']);
    expect(Math.abs(v.doubles[0].separation / ARCSECOND - 2.1)).toBeLessThan(0.5);
    expect(Math.abs(v.doubles[1].separation / ARCSECOND - 2.4)).toBeLessThan(0.1);
    for (const d of v.doubles) {
      expect(d.members).toHaveLength(2);
      expect(d.labelMembers).toBe(false);
    }
  });

  it('has no pairs in the other views', () => {
    for (const [region, level] of [
      ['bowl', 0],
      ['mizar', 1],
      ['pleiades', 0],
    ]) {
      expect(view(region, level).doubles ?? [], `${region}${level}`).toEqual([]);
    }
  });
});

describe('the Pleiades in a round picture, turned and moved up (owner, stage three)', () => {
  const v = view('pleiades');

  it('is turned 17 degrees clockwise and lifted by a quarter of the 112 arcminutes of the photograph', () => {
    expect(v.turn / DEGREE).toBeCloseTo(17, 12);
    expect(v.lift / ARCMINUTE).toBeCloseTo(112.4 / 4, 0);
  });

  it('has no square and no outside flag: the Moon stands in the round view', () => {
    expect(v.square).toBeUndefined();
    expect(v.outside).toBeUndefined();
  });

  it('holds the whole ring of the cluster after the lift: the field reaches past ring and lift', () => {
    expect(v.field).toBeGreaterThanOrEqual(angle(v, 'extent') / 2 + v.lift);
  });
});
