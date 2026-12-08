// SIM-022: the objects on the axis and the reach of the five methods. Every reference value below
// is typed here from the source that was opened on 2026-12-07 (unless it says another date), not
// taken from the module under test. Sources are quoted in docs/models/cosmic-distance-ladder.md.
import { LIGHT_YEAR } from '../../../site/lib/physics/constants.js';
import { describe, it, expect } from 'vitest';
import {
  AXIS,
  COSMOLOGY,
  RADIATION,
  EDGE,
  LANDMARKS,
  FURTHER_METHODS,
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
import { comovingDistance, particleHorizon } from '../../../site/lib/physics/flat-cosmology.js';
import { PARSEC } from '../../../site/lib/physics/constants.js';

const KPC = 1e3 * PARSEC;
const MPC = 1e6 * PARSEC;
const close = (value, reference, relative, what = '') =>
  expect(
    Math.abs(value / reference - 1),
    `${what} ${value} against ${reference}`,
  ).toBeLessThanOrEqual(relative);
const distanceOf = (id) => OBJECTS.find((o) => o.id === id).distance;
const rung = (id) => RUNGS.find((r) => r.id === id);

describe('SIM-022 the objects, each on the rung of the method that measured it', () => {
  it('has the twenty-two objects, each with a rung, a picture and two sources', () => {
    expect(OBJECT_IDS).toEqual([
      'moon',
      'venus',
      'sun',
      'saturn',
      'proxima',
      'vega',
      'polaris',
      'delCep',
      'tuc47',
      'galcentre',
      'lmc',
      'andromeda',
      'm101',
      'virgo',
      'sn1994d',
      'coma',
      'sn1997cj',
      'sn1997ff',
      'quasar3c273',
      'bullet',
      'abell370',
      'jades',
    ]);
    for (const object of OBJECTS) {
      expect(RUNG_IDS, object.id).toContain(object.rung);
      expect(object.distanceSource, object.id).toMatch(/^https:\/\//);
      expect(object.methodSource, object.id).toMatch(/^https:\/\//);
      expect(object.picture, object.id).toMatch(/^[a-z0-9-]+$/);
      expect(object.distance, object.id).toBeGreaterThan(0);
    }
    expect(new Set(OBJECT_IDS).size).toBe(OBJECT_IDS.length);
  });

  it('puts each object on the rung of the method the sources name', () => {
    const rungOf = (id) => OBJECTS.find((o) => o.id === id).rung;
    expect(['moon', 'venus', 'sun', 'saturn'].map(rungOf)).toEqual(Array(4).fill('radar'));
    expect(['proxima', 'vega', 'polaris', 'tuc47', 'delCep'].map(rungOf)).toEqual(
      Array(5).fill('parallax'),
    );
    expect(['galcentre', 'lmc', 'andromeda', 'm101', 'virgo'].map(rungOf)).toEqual(
      Array(5).fill('cepheids'),
    );
    expect(['sn1994d', 'coma', 'sn1997cj', 'sn1997ff'].map(rungOf)).toEqual(
      Array(4).fill('supernovae'),
    );
    expect(['quasar3c273', 'bullet', 'abell370', 'jades'].map(rungOf)).toEqual(
      Array(4).fill('redshift'),
    );
  });

  it('keeps every object inside the reach of its rung', () => {
    for (const object of OBJECTS) {
      const { from, to } = RUNGS.find((r) => r.id === object.rung);
      expect(object.distance, object.id).toBeGreaterThanOrEqual(from * 0.999999);
      expect(object.distance, object.id).toBeLessThanOrEqual(to * 1.000001);
    }
  });

  // NSSDC Moon Fact Sheet (https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html, last
  // updated 11 January 2024), orbital parameters: "Semimajor axis (10^6 km) 0.3844".
  it('puts the Moon at its mean orbital radius, 384 400 km, with the source of NSSDC', () => {
    close(distanceOf('moon'), 384400e3, 1e-12);
    const moon = OBJECTS.find((o) => o.id === 'moon');
    expect(moon.distanceSource).toBe(
      'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html',
    );
    expect(moon.methodSource).toBe('https://arxiv.org/abs/1309.6294');
  });
  // IAU 2012 Resolution B2: 1 au = 149 597 870 700 m, exact.
  it('puts the Sun at 1 au', () => expect(distanceOf('sun')).toBe(149597870700));
  // NASA Saturn Fact Sheet: "Semimajor axis (AU) 9.53707032".
  it('puts Saturn at 9.53707032 au', () =>
    close(distanceOf('saturn'), 9.53707032 * 149597870700, 1e-12));
  // Gaia EDR3: 768.066539 mas (Reyle et al. 2021, arXiv:2104.14972): 1.3020 pc.
  it('puts Proxima Centauri at 1 / 768.0665 mas', () =>
    close(distanceOf('proxima'), PARSEC / 0.7680665, 1e-9));
  // NSSDC Venus Fact Sheet (nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html): the minimum
  // distance from the Earth, "38.2" million km. Radar echoes have measured it since 1961.
  it('puts Venus at its least distance from the Earth, 38.2 million km', () =>
    close(distanceOf('venus'), 38.2e9, 1e-12));
  // Hipparcos (HIP 91262), 128.93 +- 0.55 mas, the figure of the page on parallax: 7.76 pc.
  it('puts Vega at 1 / 128.93 mas, about 25 ly', () => {
    close(distanceOf('vega'), PARSEC / 0.12893, 1e-9);
    close(distanceOf('vega'), 25.3 * 9.4607304725808e15, 5e-3);
  });
  // Bond et al. 2018, arXiv:1712.08139, abstract: the Hubble parallax of Polaris B, the companion
  // of the Cepheid, "6.26+/-0.24 mas", against "the Hipparcos measurement of 7.54+/-0.11 mas".
  it('puts Polaris at 1 / 6.26 mas, about 160 pc', () => {
    close(distanceOf('polaris'), PARSEC / 6.26e-3, 1e-9);
    close(distanceOf('polaris'), 159.7 * PARSEC, 1e-3);
  });
  // Chen et al. 2018, arXiv:1807.07089: "The distance to 47 Tuc was found to be 4.45 kpc".
  it('puts 47 Tucanae at 4.45 kpc', () => close(distanceOf('tuc47'), 4.45 * KPC, 1e-12));
  // Gaia DR3, 3.5551 mas, as on the page on parallax: 281 pc.
  it('puts delta Cephei at 1 / 3.5551 mas', () =>
    close(distanceOf('delCep'), PARSEC / 3.5551e-3, 1e-9));
  // Inno et al. 2016, arXiv:1609.03554: mu0 = 18.48 mag, 10^(18.48/5 + 1) pc = 49.7 kpc.
  it('puts the Large Magellanic Cloud at 18.48 mag, 49.7 kpc', () => {
    close(distanceOf('lmc'), 10 ** (18.48 / 5 + 1) * PARSEC, 1e-12);
    close(distanceOf('lmc'), 49.66 * KPC, 1e-3);
  });
  // Riess et al. 2012, arXiv:1110.3769: 765 kpc.
  it('puts Andromeda at 765 kpc', () => close(distanceOf('andromeda'), 765 * KPC, 1e-12));
  // Shappee and Stanek 2011, arXiv:1012.3747: "D = 6.4 +- 0.2 (random) +- 0.5 (systematic) Mpc".
  it('puts M101 at 6.4 Mpc', () => close(distanceOf('m101'), 6.4 * MPC, 1e-12));
  // Freedman et al. 2001, arXiv:astro-ph/0012376, Table 8, Virgo: 14.6 +- 0.3 Mpc.
  // Matsunaga et al. 2011, Nature 477, 188, arXiv:1111.6359: the Cepheids of the nuclear bulge,
  // "The mean distance is 7.9 kiloparsecs (kpc), with standard error of the mean +-0.2 kpc".
  it('puts the Cepheids of the Galactic centre at 7.9 kpc', () =>
    close(distanceOf('galcentre'), 7.9 * KPC, 1e-12));

  it('puts the Virgo cluster at 14.6 Mpc', () => close(distanceOf('virgo'), 14.6 * MPC, 1e-12));
  // Jha et al. 2007, arXiv:astro-ph/0612666, Table 4: mu0 + 5 log h65 = 31.187 +- 0.067, read at
  // h65 = 1: 10^((31.187 - 25) / 5) Mpc = 17.3 Mpc.
  it('puts SN 1994D at 17.3 Mpc', () =>
    close(distanceOf('sn1994d'), 10 ** ((31.187 - 25) / 5) * MPC, 1e-12));
  // Scolnic et al. 2025, arXiv:2409.14546: "D_Coma=98.5+-2.2 Mpc".
  it('puts the Coma cluster at 98.5 Mpc', () => close(distanceOf('coma'), 98.5 * MPC, 1e-12));

  // Riess et al. 1998, arXiv:astro-ph/9805201, Table 5 (MLCS fits of the high-z SNe Ia), row
  // "1997cj 0.50 23.19(0.11) 23.29(0.12) -0.04(0.11) 0.00 42.40(0.17)": z = 0.50, mu_0 = 42.40.
  // The luminosity distance 10^((42.40 + 5) / 5) pc = 3019.95 Mpc; the distance today of a flat
  // universe is that divided by 1 + z, 2013.30 Mpc (6.5665 Gly): no cosmology enters.
  it('puts SN 1997cj at the distance today that its distance modulus gives, 2013.3 Mpc', () => {
    close(distanceOf('sn1997cj'), 2013.3 * MPC, 1e-5);
    const one = OBJECTS.find((o) => o.id === 'sn1997cj');
    expect(one.rung).toBe('supernovae');
    expect(one.distanceSource).toBe('https://arxiv.org/abs/astro-ph/9805201');
    expect(OBJECTS.find((o) => o.id === 'iptf16geu')).toBeUndefined();
    expect(distanceOf('sn1997cj')).toBeGreaterThan(1e9 * LIGHT_YEAR);
    expect(distanceOf('sn1997cj')).toBeLessThan(1e10 * LIGHT_YEAR);
  });

  // The distance today of an object placed by its redshift, from a separate integration of the
  // comoving distance (flat, H0 = 67.4, Omega_m = 0.315, Omega_r = 9.21e-5; Simpson's rule in
  // ln(1 + z), 400 000 steps): 0.158339 -> 677.3 Mpc, 0.296 -> 1221.2 Mpc, 0.375 -> 1514.5 Mpc,
  // 1.7 -> 4838.3 Mpc, 14.32 -> 10357.0 Mpc, 1089.92 -> 13864.3 Mpc.
  it('puts the objects of the redshift at the distance today of their redshift, Planck 2018', () => {
    close(distanceOf('quasar3c273'), 677.3 * MPC, 1e-3);
    close(distanceOf('bullet'), 1221.2 * MPC, 1e-3);
    close(distanceOf('abell370'), 1514.5 * MPC, 1e-3);
    close(distanceOf('abell370'), comovingDistance(0.375, COSMOLOGY), 1e-12);
    close(distanceOf('sn1997ff'), 4838.3 * MPC, 1e-3);
    close(distanceOf('jades'), 10357.0 * MPC, 1e-3);
    close(distanceOf('jades'), comovingDistance(14.32, COSMOLOGY), 1e-12);
  });

  // The cosmic microwave background: Planck 2018 VI, arXiv:1807.06209, Table 2, column
  // TT,TE,EE+lowE+lensing (the column of H0 = 67.4 and Omega_m = 0.315): z_* = 1089.92 +- 0.25.
  it('places the microwave background at its redshift, just inside the edge, as a landmark', () => {
    expect(LANDMARKS.map((l) => l.id)).toEqual(['cmb']);
    const cmb = LANDMARKS[0];
    expect(cmb.redshift).toBe(1089.92);
    close(cmb.distance, 13864.3 * MPC, 1e-3);
    close(cmb.distance, comovingDistance(1089.92, COSMOLOGY), 1e-12);
    expect(cmb.distance).toBeGreaterThan(distanceOf('jades'));
    expect(cmb.distance).toBeLessThan(EDGE.distance);
    expect(cmb.source).toMatch(/^https:\/\/arxiv\.org\/abs\/1807\.06209/);
  });

  // The edge: the commonly quoted radius, 46.5 billion light years (Wikipedia, Observable
  // universe: "about 14.26 gigaparsecs (46.5 billion light-years ...)"). The page's own cosmology
  // gives the particle horizon, 14144.4 Mpc (46.13 Gly) by the same separate integration; with the
  // rate of the ladder, 73.04, 42.6 Gly.
  it('shows the edge as the quoted 46.5 Gly, and computes it for the cosmology and for the ladder rate', () => {
    close(EDGE.distance, 46.5e9 * LIGHT_YEAR, 1e-12);
    close(EDGE.computed, 14144.4 * MPC, 1e-3);
    close(EDGE.computed, particleHorizon(COSMOLOGY), 1e-12);
    close(EDGE.ladder, 42.6e9 * LIGHT_YEAR, 2e-3);
    expect(EDGE.ladder).toBeLessThan(EDGE.computed);
    expect(EDGE.computed).toBeLessThan(EDGE.distance);
    expect(EDGE.distance).toBeGreaterThan(distanceOf('jades'));
    expect(EDGE.source).toMatch(/^https:\/\//);
  });

  it('has the axis from the Moon to a little beyond the edge, in log10 of metres', () => {
    expect(AXIS.min).toBeLessThan(Math.log10(distanceOf('moon')));
    expect(AXIS.max).toBeGreaterThan(Math.log10(EDGE.distance));
    expect(AXIS.max - AXIS.min).toBeGreaterThan(17);
    expect(AXIS.max - AXIS.min).toBeLessThan(19);
  });
});

describe('SIM-022 the three further methods, independent of the ladder', () => {
  it('are standard sirens, baryon acoustic oscillations and the microwave background', () => {
    expect(FURTHER_METHODS.map((m) => m.id)).toEqual(['sirens', 'bao', 'cmb']);
    for (const method of FURTHER_METHODS) expect(method.source, method.id).toMatch(/^https:\/\//);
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

  it('turns the rate of Planck into 1 / s for the one cosmology of the page, with the matter density 0.315', () => {
    close(COSMOLOGY.h0, (67.4 * 1000) / MPC, 1e-12);
    expect(COSMOLOGY.omegaM).toBe(0.315);
    // The density of radiation of the cosmology: photons at T0 = 2.7255 K (Fixsen 2009, the value
    // Planck 2018 VI takes, footnote 14) and the standard N_eff = 3.046 (Planck 2018 VI, abstract;
    // Mangano et al. 2005), for H0 = 67.4: Omega_gamma = 5.444e-5 (omega_gamma = 2.473e-5, the
    // value everyone quotes for this temperature), times 1 + 0.2271 N_eff = 1.6918.
    close(COSMOLOGY.omegaR, 9.2096e-5, 2e-4);
    expect(RADIATION.temperature).toBe(2.7255);
    expect(RADIATION.neutrinos).toBe(3.046);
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
  // Single stars reach 3.33 kpc; a cluster averages the parallaxes of many stars, and Chen et al.
  // 2018 measure 47 Tucanae at 4.45 kpc, so the bar runs to there.
  it('parallax: from Proxima to the cluster 47 Tucanae at 4.45 kpc', () => {
    close(rung('parallax').from, PARSEC / 0.7680665, 1e-9);
    close(rung('parallax').to, 4.45 * KPC, 1e-12);
  });

  it('marks inside the parallax rung the four limits of the page on parallax, in order', () => {
    expect(PARALLAX_MARKS.map((m) => m.id)).toEqual(['ground', 'hipparcos', 'hubble', 'gaia']);
    // 1 au / tan(10 sigma): 87.7, 103, 2220 and 3330 pc (docs/models/stellar-parallax.md).
    const pc = PARALLAX_MARKS.map((m) => m.distance / PARSEC);
    close(pc[0], 87.7, 2e-3);
    close(pc[1], 103.1, 2e-3);
    close(pc[2], 2222, 2e-3);
    close(pc[3], 3333, 2e-3);
    expect(PARALLAX_MARKS.at(-1).distance).toBeLessThan(rung('parallax').to);
  });

  // Delta Cephei, the nearest Cepheid among the stars of the page on parallax: 3.5551 mas.
  // Riess et al. 2022: "Cepheids in the hosts of 42 SNe Ia ... at z<0.01".
  it('Cepheids: from the nearest calibrator, delta Cephei, to the hosts at z = 0.01, 44 Mpc', () => {
    close(rung('cepheids').from, PARSEC / 3.5551e-3, 1e-9);
    close(rung('cepheids').to, 44.37 * MPC, 1e-3);
  });

  // Brout et al. 2022, arXiv:2202.04077: "Type Ia supernovae (SNe Ia) ranging in redshift from
  // z=0.001 to 2.26".
  it('supernovae of type Ia: from z = 0.001 to z = 2.26', () => {
    close(rung('supernovae').from, 4.4469 * MPC, 1e-3);
    close(rung('supernovae').to, 5671.0 * MPC, 1e-3);
  });

  // Riess et al. 2022: the SNe of the Hubble flow "at 0.0233 < z < 0.15"; the farthest redshift
  // measured by a spectrum, z=14.32 (Carniani et al. 2024).
  it('the redshift with the law of Hubble: from z = 0.0233 to z = 14.32', () => {
    close(rung('redshift').from, 103.1 * MPC, 2e-3);
    expect(rung('redshift').to).toBe(distanceOf('jades'));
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

// The redshifts are those the sources print, with every digit (SIM-022.5): Clowe et al. 2006,
// arXiv:astro-ph/0608407, "1E0657-558 (z=0.296)"; Riess et al. 2001, arXiv:astro-ph/0104455,
// "z=1.7+/-0.1" for SN 1997ff; Carniani et al. 2024, "z=14.32"; NED for 3C 273, 0.158339;
// Abell 370, "z = 0.375" (arXiv:1805.08789).
describe('SIM-022 the published redshifts of the objects', () => {
  it('keeps the redshift as printed, and none for a distance not computed from one', () => {
    const z = (id) => OBJECTS.find((o) => o.id === id).redshift;
    expect(z('quasar3c273')).toBe(0.158339);
    expect(z('bullet')).toBe(0.296);
    expect(z('abell370')).toBe(0.375);
    expect(z('sn1997cj')).toBe(0.5);
    expect(z('sn1997ff')).toBe(1.7);
    expect(z('jades')).toBe(14.32);
    expect(z('coma')).toBeUndefined();
  });
});
