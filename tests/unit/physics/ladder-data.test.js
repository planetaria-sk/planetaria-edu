// SIM-022: the objects on the axis and the reach of the five methods. Every reference value below
// is typed here from the source that was opened on 2026-12-07 (unless it says another date), not
// taken from the module under test. Sources are quoted in docs/models/cosmic-distance-ladder.md.
import { describe, it, expect } from 'vitest';
import {
  AXIS,
  COSMOLOGY,
  H0_EARLY,
  H0_LADDER,
  MEGAPARSEC,
  OBJECTS,
  OBJECT_IDS,
  PEAK_MAGNITUDE,
  PARALLAX_MARKS,
  REDSHIFTS,
  RUNGS,
  RUNG_IDS,
  SLIDER_RANGE,
  UNCERTAINTY,
} from '../../../site/lib/physics/ladder-data.js';
import { comovingDistance } from '../../../site/lib/physics/flat-cosmology.js';
import { ASTRONOMICAL_UNIT, PARSEC } from '../../../site/lib/physics/constants.js';

const KPC = 1e3 * PARSEC;
const MPC = 1e6 * PARSEC;
const close = (value, reference, relative, what = '') =>
  expect(
    Math.abs(value / reference - 1),
    `${what} ${value} against ${reference}`,
  ).toBeLessThanOrEqual(relative);
const distanceOf = (id) => OBJECTS.find((o) => o.id === id).distance;
const rung = (id) => RUNGS.find((r) => r.id === id);

describe('SIM-022 the objects on the axis', () => {
  it('has the eleven objects of the requirement, nearest first', () => {
    expect(OBJECT_IDS).toEqual([
      'moon',
      'sun',
      'saturn',
      'proxima',
      'pleiades',
      'centre',
      'smc',
      'andromeda',
      'virgo',
      'coma',
      'distant',
    ]);
    const distances = OBJECTS.map((o) => o.distance);
    expect([...distances].sort((a, b) => a - b)).toEqual(distances);
    for (const object of OBJECTS) expect(object.source, object.id).toMatch(/^https?:\/\//);
  });

  // NASA Moon Fact Sheet, "Semimajor axis (10^6 km) 0.3844" (updated 11 January 2024). Exact as
  // published: 4 figures.
  it('puts the Moon at 384 400 km', () => close(distanceOf('moon'), 384400e3, 1e-12));

  // IAU 2012 Resolution B2: 1 au = 149 597 870 700 m, exact.
  it('puts the Sun at 1 au', () => expect(distanceOf('sun')).toBe(149597870700));

  // NASA Saturn Fact Sheet, "Semimajor axis (AU) 9.53707032" (updated 18 March 2025).
  it('puts Saturn at 9.53707032 au', () =>
    close(distanceOf('saturn'), 9.53707032 * 149597870700, 1e-12));

  // Gaia DR3 parallax of Proxima, 768.0665 mas (VizieR I/355): d = 1 / p = 1.30196 pc. The
  // arithmetic is that of the definition of the parsec, 1 au / tan(p); 1e-9 for tan against p.
  it('puts Proxima Centauri at 1 / 768.0665 mas', () =>
    close(distanceOf('proxima'), PARSEC / 0.7680665, 1e-9));

  // Melis et al. 2014, Science 345, 1029, arXiv:1408.6544: "This distance of 136.2+/-1.2 pc".
  it('puts the Pleiades at 136.2 pc', () => close(distanceOf('pleiades'), 136.2 * PARSEC, 1e-12));

  // GRAVITY 2019, arXiv:1904.05721: "R0 = 8178 +- 13(stat.) +- 22(sys.) pc"; Graczyk et al. 2020,
  // arXiv:2010.08754: "D_SMC=62.44 ... kpc"; Riess et al. 2012, arXiv:1110.3769: "765 +/- 28 kpc"
  // (the same values and sources as the page on Cepheids).
  it('puts the centre of the Galaxy, the Small Magellanic Cloud and Andromeda where SIM-007 does', () => {
    close(distanceOf('centre'), 8178 * PARSEC, 1e-12);
    close(distanceOf('smc'), 62.44 * KPC, 1e-12);
    close(distanceOf('andromeda'), 765 * KPC, 1e-12);
  });

  // Mei et al. 2007, ApJ 655, 144, arXiv:astro-ph/0702510: "our adopted mean distance of
  // 16.5+/-0.1 (random mean error) +/-1.1 Mpc (systematic)".
  it('puts the Virgo cluster at 16.5 Mpc', () => close(distanceOf('virgo'), 16.5 * MPC, 1e-12));

  // Scolnic et al. 2025, arXiv:2409.14546: "Calibrating the absolute magnitude of SNe Ia with the
  // HST distance ladder yields D_Coma=98.5+-2.2 Mpc".
  it('puts the Coma cluster at 98.5 Mpc', () => close(distanceOf('coma'), 98.5 * MPC, 1e-12));

  // Carniani et al. 2024, arXiv:2405.18485: "a redshift of z=14.32". The distance is the comoving
  // distance of a flat universe (Hogg, eq. 15), here integrated by 20000 steps of the midpoint
  // rule, independently of the module: with the rate 73.04 km/s/Mpc and the matter density 0.315.
  it('puts the distant galaxy at the comoving distance of z = 14.32', () => {
    const c = 299792458;
    const h0 = (73.04 * 1000) / MPC;
    let sum = 0;
    const steps = 20000;
    for (let i = 0; i < steps; i++) {
      const z = ((i + 0.5) * 14.32) / steps;
      sum += 1 / Math.sqrt(0.315 * (1 + z) ** 3 + 0.685);
    }
    close(distanceOf('distant'), (c / h0) * sum * (14.32 / steps), 1e-6);
    // About 9.6 Gpc, which the axis has to reach.
    expect(distanceOf('distant')).toBeGreaterThan(9.4e3 * MPC);
    expect(distanceOf('distant')).toBeLessThan(9.7e3 * MPC);
  });

  it('has the axis from the Moon to a little beyond the distant galaxy, in log10 of metres', () => {
    expect(AXIS.min).toBeLessThan(Math.log10(distanceOf('moon')));
    expect(AXIS.max).toBeGreaterThan(Math.log10(distanceOf('distant')));
    expect(AXIS.max - AXIS.min).toBeGreaterThan(17);
    expect(AXIS.max - AXIS.min).toBeLessThan(19);
  });
});

describe('SIM-022 the two published rates of expansion and the peak brightness', () => {
  // Riess et al. 2022, arXiv:2112.04510: "H0=73.04+-1.04 km/s/Mpc".
  it('the ladder: 73.04 +- 1.04 km/s/Mpc', () => {
    expect(H0_LADDER).toEqual({ value: 73.04, error: 1.04 });
  });

  // Planck Collaboration 2020, arXiv:1807.06209: "Hubble constant H_0 = (67.4+-0.5) km/s/Mpc".
  it('the early universe: 67.4 +- 0.5 km/s/Mpc', () => {
    expect(H0_EARLY).toEqual({ value: 67.4, error: 0.5 });
  });

  // Riess et al. 2022, the text under Table 5: "M_B^0 = -19.253 +- 0.027 mag".
  it('the peak absolute magnitude of a type Ia supernova: -19.253 +- 0.027', () => {
    expect(PEAK_MAGNITUDE).toEqual({ value: -19.253, error: 0.027 });
  });

  it('turns the ladder rate into 1 / s for the cosmology, with the matter density 0.315 of Planck', () => {
    close(COSMOLOGY.h0, (73.04 * 1000) / MPC, 1e-12);
    expect(COSMOLOGY.omegaM).toBe(0.315);
    expect(MEGAPARSEC).toBe(MPC);
  });
});

describe('SIM-022 the five rungs and their reach', () => {
  it('are in order, from the bottom', () => {
    expect(RUNG_IDS).toEqual(['radar', 'parallax', 'cepheids', 'supernovae', 'redshift']);
    expect(RUNGS.map((r) => r.id)).toEqual(RUNG_IDS);
    for (const r of RUNGS) {
      expect(r.from, r.id).toBeLessThan(r.to);
      expect(r.source, r.id).toMatch(/^https?:\/\//);
    }
  });

  // The Moon, for laser ranging (Murphy 2013, arXiv:1309.6294: "now entering the millimeter
  // regime"), and "planetary radar observations ... at least as far as the orbit of Saturn"
  // (Planetary Bistatic Radar, arXiv:1810.08712).
  it('radar and laser ranging: from the Moon to the orbit of Saturn', () => {
    close(rung('radar').from, 384400e3, 1e-12);
    close(rung('radar').to, 9.53707032 * 149597870700, 1e-12);
  });

  // Proxima, the nearest star, to the limit of Gaia of the page on stellar parallax: the
  // parallax of 10 sigma with sigma = 0.03 mas (Lindegren et al. 2021, arXiv:2012.03380), that is
  // 0.3 mas, at 1 au / tan(0.3 mas) = 3333 pc.
  it('parallax: from Proxima to 3.33 kpc', () => {
    close(rung('parallax').from, PARSEC / 0.7680665, 1e-9);
    close(rung('parallax').to, ASTRONOMICAL_UNIT / Math.tan((0.3e-3 * Math.PI) / 648000), 1e-12);
    close(rung('parallax').to, 3333.3 * PARSEC, 1e-3);
  });

  it('marks inside the parallax rung the four limits of the page on parallax, in order', () => {
    expect(PARALLAX_MARKS.map((m) => m.id)).toEqual(['ground', 'hipparcos', 'hubble', 'gaia']);
    // 1 au / tan(10 sigma): 87.7, 103, 2220 and 3330 pc (docs/models/stellar-parallax.md).
    const pc = PARALLAX_MARKS.map((m) => m.distance / PARSEC);
    close(pc[0], 87.7, 2e-3);
    close(pc[1], 103.1, 2e-3);
    close(pc[2], 2222, 2e-3);
    close(pc[3], 3333, 2e-3);
    expect(PARALLAX_MARKS.at(-1).distance).toBe(rung('parallax').to);
  });

  // Delta Cephei, the nearest Cepheid among the stars of the page on parallax: 3.5551 mas.
  // Riess et al. 2022: "Cepheids in the hosts of 42 SNe Ia ... at z<0.01".
  it('Cepheids: from delta Cephei to the hosts at z = 0.01, 41 Mpc', () => {
    close(rung('cepheids').from, PARSEC / 3.5551e-3, 1e-9);
    close(rung('cepheids').to, 40.95 * MPC, 1e-3);
  });

  // Brout et al. 2022, arXiv:2202.04077: "Type Ia supernovae (SNe Ia) ranging in redshift from
  // z=0.001 to 2.26".
  it('supernovae of type Ia: from z = 0.001 to z = 2.26', () => {
    close(rung('supernovae').from, 4.1035 * MPC, 1e-3);
    close(rung('supernovae').to, 5234 * MPC, 1e-3);
  });

  // Riess et al. 2022: the SNe of the Hubble flow "at 0.0233 < z < 0.15"; the farthest redshift
  // measured by a spectrum, z=14.32 (Carniani et al. 2024).
  it('the redshift with the law of Hubble: from z = 0.0233 to z = 14.32', () => {
    close(rung('redshift').from, 95.1 * MPC, 2e-3);
    expect(rung('redshift').to).toBe(distanceOf('distant'));
    expect(REDSHIFTS).toEqual({
      supernovaeFirst: 0.001,
      supernovaeLast: 2.26,
      cepheidHostsLast: 0.01,
      hubbleFlowFirst: 0.0233,
      farthest: 14.32,
    });
  });

  it('computes every edge with the one cosmology of the page', () => {
    close(rung('supernovae').to, comovingDistance(2.26, COSMOLOGY), 1e-12);
    close(rung('cepheids').to, comovingDistance(0.01, COSMOLOGY), 1e-12);
  });
});

describe('SIM-022 the starting uncertainties of the sliders', () => {
  it('has one for each rung and says which are published', () => {
    expect(Object.keys(UNCERTAINTY)).toEqual(RUNG_IDS);
    const published = RUNG_IDS.filter((id) => UNCERTAINTY[id].published);
    expect(published).toEqual(['parallax', 'supernovae']);
    for (const id of RUNG_IDS) expect(UNCERTAINTY[id].percent, id).toBeGreaterThan(0);
  });

  // Riess et al. 2021, arXiv:2012.08534: "The resulting geometric calibration of Cepheid
  // luminosities has 1.0% precision".
  it('parallax: 1.0 per cent as published', () => expect(UNCERTAINTY.parallax.percent).toBe(1));

  // 0.027 mag of M_B (Riess et al. 2022) is 0.027 ln(10) / 5 = 1.24 per cent of a distance.
  it('supernovae: 0.027 mag, which is 1.24 per cent of a distance', () => {
    close(UNCERTAINTY.supernovae.percent, 1.243, 1e-3);
  });

  it('the others are examples, round values', () => {
    for (const id of ['radar', 'cepheids', 'redshift']) {
      expect(UNCERTAINTY[id].published, id).toBe(false);
    }
    expect(UNCERTAINTY.radar.percent).toBe(0.001);
  });

  it('every start lies within the range of the sliders', () => {
    expect(SLIDER_RANGE).toEqual({ min: 0.001, max: 20 });
    for (const id of RUNG_IDS) {
      expect(UNCERTAINTY[id].percent, id).toBeGreaterThanOrEqual(SLIDER_RANGE.min);
      expect(UNCERTAINTY[id].percent, id).toBeLessThanOrEqual(SLIDER_RANGE.max);
    }
  });
});
