import { describe, it, expect } from 'vitest';
import {
  MEASURE_INTERVAL,
  PRECISION,
  magnitudeToFlux,
  scaleForTime,
} from '../../../site/lib/physics/photometry.js';

// Owner, 2026-12-06 (chore c10): the typical precision of one simulated measurement, taken from
// sources opened on 2026-12-06 (through a summarising fetch, so the words are as it returned them).
//  - Ground: Pollacco et al. 2006, "The WASP Project and the SuperWASP Cameras", arXiv:astro-ph/
//    0608454: "Stars brighter than V~9.4 have a precision better than 0.004 mag." Exposures of 30 s,
//    fields revisited "(~10 minutes)". The paper does not say whether the precision is per
//    exposure or per visit; the page offers it as illustrative.
//  - Space: Koch et al. 2010, "Kepler Mission Design, Realized Photometric Performance, and Early
//    Science", arXiv:1001.0268: a combined differential photometric precision of 20 ppm for a 12th
//    magnitude star in 6.5 hours, the requirement for detecting an 84 ppm transit.
describe('the precision of one simulated measurement (SIM-005.10, amended)', () => {
  it('takes a measurement every ten minutes, the revisit time of the ground survey', () => {
    expect(MEASURE_INTERVAL).toBe(600);
  });

  it('converts 0.004 mag to a flux fraction: 0.004 x ln(10) / 2.5 = 0.3684 %', () => {
    expect(magnitudeToFlux(0.004)).toBeCloseTo(0.0036841, 6);
    expect(PRECISION.ground.sigma).toBeCloseTo(magnitudeToFlux(0.004), 12);
  });

  it('scales white noise with the root of the time: 20 ppm in 6.5 h is 124.9 ppm in 10 min', () => {
    expect(scaleForTime(20e-6, 6.5 * 3600, 600)).toBeCloseTo(20e-6 * Math.sqrt(39), 12);
    expect(PRECISION.space.sigma).toBeCloseTo(124.9e-6, 9);
    // The same time: nothing changes. A shorter time is noisier.
    expect(scaleForTime(1, 100, 100)).toBe(1);
    expect(scaleForTime(1, 400, 100)).toBe(2);
  });

  it('is illustrative for both, with the source figures kept', () => {
    expect(PRECISION.ground).toMatchObject({
      reference: 0.004,
      bright: 9.4,
      unit: 'mag',
      illustrative: true,
    });
    expect(PRECISION.space).toMatchObject({ reference: 20e-6, hours: 6.5, illustrative: true });
    expect(PRECISION.space.sigma).toBeLessThan(PRECISION.ground.sigma / 20);
  });

  // The two levels, the depths of the two planets of the owner's sentence: Jupiter stands out from
  // both, the Earth's 84 ppm is far below the ground and above the space scatter of the mean.
  it('puts the 84 ppm of the Earth far below the ground noise of one measurement', () => {
    expect(84e-6 / PRECISION.ground.sigma).toBeLessThan(0.03);
    expect(84e-6 / PRECISION.space.sigma).toBeGreaterThan(0.6);
  });
});
