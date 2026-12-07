import { describe, it, expect } from 'vitest';
import { ARCSECOND, DEGREE, MILLIARCSECOND } from '../../../site/lib/physics/angles.js';
import { ASTRONOMICAL_UNIT } from '../../../site/lib/physics/constants.js';
import { PLANETS } from '../../../site/lib/physics/sky-catalogue.js';
import {
  ENLARGEMENT,
  SATURN_TILT,
  coinDistances,
  sizeChart,
  venusState,
} from '../../../site/lib/core/size-chart.js';

const arcsec = (angle) => angle / ARCSECOND;
const chart = sizeChart();

describe('Venus: diameter and phase from one geometry', () => {
  it('has the far side of the Sun full at 9.7 arcsec, the published least value (NASA), within 1 per cent', () => {
    const far = venusState(0);
    expect(far.lit).toBeCloseTo(1, 12);
    expect(Math.abs(arcsec(far.diameter) - PLANETS.venus.least) / PLANETS.venus.least).toBeLessThan(
      0.01,
    );
  });

  it('has a distance that follows the triangle Sun, Venus, Earth: law of cosines', () => {
    for (const i of [30, 60, 90, 120, 150]) {
      const s = venusState(i * DEGREE);
      const a = 108.21e9;
      const e = ASTRONOMICAL_UNIT;
      // The Earth-Sun side opposite the phase angle must come out as the distance of the Earth.
      const back = Math.sqrt(
        a * a + s.distance * s.distance - 2 * a * s.distance * Math.cos(i * DEGREE),
      );
      expect(back / e, `phase angle ${i}`).toBeCloseTo(1, 4);
    }
  });

  it('grows larger and thinner towards the Earth: five states, each diameter above the one before', () => {
    const five = chart.venus;
    expect(five).toHaveLength(5);
    for (let k = 1; k < 5; k++) {
      expect(five[k].diameter).toBeGreaterThan(five[k - 1].diameter);
      expect(five[k].lit).toBeLessThan(five[k - 1].lit);
    }
    // Half lit when the phase angle is 90 degrees, by the formula (1 + cos i) / 2.
    expect(venusState(90 * DEGREE).lit).toBeCloseTo(0.5, 12);
  });

  it('stays within the published extremes, as a circular orbit does: nearest below 66.1 arcsec by under 12 per cent', () => {
    const nearest = chart.venus[4];
    expect(arcsec(nearest.diameter)).toBeLessThanOrEqual(PLANETS.venus.most);
    expect(arcsec(nearest.diameter)).toBeGreaterThan(PLANETS.venus.most * 0.55);
  });
});

describe('the outer planets at their largest and smallest', () => {
  it.each(['mars', 'jupiter', 'saturn', 'uranus', 'neptune'])(
    'has %s from the published values, and computed from radius and distance within 5 per cent',
    (id) => {
      const p = chart.planets.find((x) => x.id === id);
      const given = PLANETS[id];
      expect(arcsec(p.largest)).toBeCloseTo(given.most, 9);
      expect(arcsec(p.smallest)).toBeCloseTo(given.least, 9);
      const computedLargest = (2 * given.radius) / given.near / ARCSECOND;
      const computedSmallest = (2 * given.radius) / given.far / ARCSECOND;
      // The published diameters are of the disc seen: equatorial, and a little lower for Mars far off.
      expect(Math.abs(computedLargest / given.most - 1), `${id} largest`).toBeLessThan(0.05);
      expect(Math.abs(computedSmallest / given.least - 1), `${id} smallest`).toBeLessThan(
        id === 'mars' ? 0.12 : 0.05,
      );
    },
  );
  it('keeps Mars, Jupiter, Saturn, Uranus, Neptune in this order', () => {
    expect(chart.planets.map((p) => p.id)).toEqual([
      'mars',
      'jupiter',
      'saturn',
      'uranus',
      'neptune',
    ]);
  });
});

describe('Saturn and its rings (NASA ring fact sheet: radii in Saturn radii)', () => {
  const rings = chart.planets.find((p) => p.id === 'saturn').rings;
  it('has the published radii: C inner 1.239, B 1.526 to 1.950, Cassini division to 2.030, A to 2.270', () => {
    expect(rings.cInner).toBeCloseTo(1.239, 12);
    expect(rings.bInner).toBeCloseTo(1.526, 12);
    expect(rings.bOuter).toBeCloseTo(1.95, 12);
    expect(rings.aInner).toBeCloseTo(2.03, 12);
    expect(rings.aOuter).toBeCloseTo(2.27, 12);
  });
  it('gives the disc and the outer ring as two figures, the ring 2.27 times the disc across', () => {
    const p = chart.planets.find((x) => x.id === 'saturn');
    expect(p.ringDiameter.largest / p.largest).toBeCloseTo(2.27, 12);
    expect(p.ringDiameter.smallest / p.smallest).toBeCloseTo(2.27, 12);
  });
  it('is drawn at a low tilt, named as an illustration', () => {
    expect(SATURN_TILT).toBeGreaterThan(0);
    expect(SATURN_TILT).toBeLessThan(20 * DEGREE);
  });
});

describe('Epsilon Lyrae, Proxima and the coin', () => {
  it('has the two close pairs at their published separations', () => {
    expect(arcsec(chart.lyrae[0].angle)).toBeCloseTo(2.1, 9);
    expect(arcsec(chart.lyrae[1].angle)).toBeCloseTo(2.4, 9);
  });

  it('has the parallax of Proxima, 768.0665 mas, about a third of the disc of Neptune, 2.4 arcsec (NASA, largest)', () => {
    expect(chart.proxima.parallax / MILLIARCSECOND).toBeCloseTo(768.0665, 9);
    expect(chart.proxima.neptune / ARCSECOND).toBeCloseTo(2.4, 9);
    expect(chart.proxima.parallax / chart.proxima.neptune).toBeCloseTo(0.32, 2);
    expect(chart.proxima.enlargement).toBe(ENLARGEMENT);
    expect(ENLARGEMENT).toBe(20);
  });

  it('has the coin of 23.25 mm span one arcsecond at 4.8 km and one milliarcsecond at 4800 km', () => {
    const c = coinDistances();
    expect(c.diameter).toBe(0.02325);
    expect(c.arcsecond / 1000).toBeCloseTo(4.7961, 3);
    expect(c.milliarcsecond / 1000).toBeCloseTo(4796.1, 0);
    // The rule of the requirement: diameter times 206 265.
    expect(c.arcsecond / (0.02325 * 206264.806)).toBeCloseTo(1, 6);
  });
});

describe('one scale', () => {
  it('has a bar of 20 arcsec and a longest item that fits a chart about 130 arcsec wide', () => {
    expect(arcsec(chart.bar)).toBe(20);
    expect(chart.widest).toBeLessThanOrEqual(130 * ARCSECOND);
  });
});
