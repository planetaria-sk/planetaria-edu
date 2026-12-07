import { describe, it, expect } from 'vitest';
import {
  ARCSECOND,
  DEGREE,
  MILLIARCSECOND,
  angleOfObject,
  separation,
  sizeAtAngle,
} from '../../../site/lib/physics/angles.js';
import { ASTRONOMICAL_UNIT, PARSEC, SOLAR_RADIUS } from '../../../site/lib/physics/constants.js';
import {
  COIN_DIAMETER,
  EARTH_OBLIQUITY,
  EYE_LIMIT,
  HAND,
  JUPITER,
  LYRAE_OUTER,
  MIZAR_ALCOR,
  MOON,
  PROXIMA,
  R_DORADUS,
  SEASONS_2027,
  STARS,
  SUN,
  WDS_LYRAE,
  distanceOfStar,
} from '../../../site/lib/physics/sky-catalogue.js';

const between = (a, b) => separation(STARS[a], STARS[b]);
const degrees = (a, b) => between(a, b) / DEGREE;
const arcseconds = (a, b) => between(a, b) / ARCSECOND;
const diameter = (body, distance) => angleOfObject(2 * body.radius, distance) / ARCSECOND;

describe('catalogue positions (Hipparcos, ESA 1997, epoch J1991.25)', () => {
  // The values as printed by VizieR I/239/hip_main, opened 2026-12-05.
  it('holds the printed positions', () => {
    expect(STARS.dubhe.ra / DEGREE).toBeCloseTo(165.93265365, 7);
    expect(STARS.dubhe.dec / DEGREE).toBeCloseTo(61.75111888, 7);
    expect(STARS.alcor.ra / DEGREE).toBeCloseTo(201.30589832, 7);
    expect(STARS.alcor.parallax).toBe(40.19);
    expect(distanceOfStar(STARS.dubhe) / PARSEC).toBeCloseTo(1000 / 26.38, 9);
  });

  // NASA Night Sky Network, "Measure the Night Sky" (nightsky.jpl.nasa.gov/news/236), opened
  // 2026-12-05: Dubhe and Merak 5.5 degrees. EarthSky, "Sky measurements"
  // (earthsky.org/astronomy-essentials/sky-measurements-degrees-arc-minutes-arc-seconds/), same
  // day: the pointers about 5 degrees, the top stars of the bowl 10 degrees. These are guide
  // values given to half a degree: tolerance 0.5 degree.
  it('the two hand-sized distances of the Big Dipper', () => {
    expect(Math.abs(degrees('dubhe', 'merak') - 5.5)).toBeLessThan(0.5);
    expect(Math.abs(degrees('dubhe', 'merak') - 5)).toBeLessThan(0.5);
    expect(Math.abs(degrees('dubhe', 'megrez') - 10)).toBeLessThan(0.5);
    expect(degrees('dubhe', 'merak')).toBeCloseTo(5.37, 2);
    expect(degrees('dubhe', 'megrez')).toBeCloseTo(10.23, 1);
  });

  // Mamajek et al. 2010, arXiv:0911.5028, opened 2026-12-05: Alcor 708.55 arcsec from Mizar A.
  // Tolerance 0.5 arcsec: two epochs, and the pair's proper motions differ by 5 mas a year.
  it('Mizar and Alcor', () => {
    expect(Math.abs(arcseconds('mizar', 'alcor') - 708.55)).toBeLessThan(0.5);
  });

  // The same paper and the Washington Double Star Catalog (VizieR B/wds, STF1744 AB, 14.40
  // arcsec in 2022), opened 2026-12-05. Tolerance 0.1 arcsec: printed to 0.1.
  it('the two components of Mizar', () => {
    expect(Math.abs(arcseconds('mizarA', 'mizarB') - 14.4)).toBeLessThan(0.1);
  });

  // WDS, STFA 37 AB,CD: 207.3 arcsec (1830), 209.4 arcsec (2021), opened 2026-12-05. Tolerance:
  // inside that range widened by 0.5 arcsec.
  it('the two stars the eye sees in epsilon Lyrae', () => {
    const wide = arcseconds('lyrae1', 'lyrae2');
    expect(wide).toBeGreaterThan(206.8);
    expect(wide).toBeLessThan(209.9);
  });

  // WDS, STF2382 AB 2.10 arcsec and STF2383 CD 2.40 arcsec, both 2025, opened 2026-12-05.
  // Tolerance: 0.5 arcsec for AB, whose pair closes by about 0.012 arcsec a year since 1991
  // (Hipparcos component solution); 0.1 arcsec for CD, which hardly changes.
  it('the two close pairs of epsilon Lyrae', () => {
    expect(Math.abs(arcseconds('lyraeA', 'lyraeB') - 2.1)).toBeLessThan(0.5);
    expect(Math.abs(arcseconds('lyraeC', 'lyraeD') - 2.4)).toBeLessThan(0.1);
  });
});

describe('how the close pairs of epsilon Lyrae stand today', () => {
  // WDS (VizieR B/wds), opened 2026-12-05: STF2382 AB 2.10 arcsec, STF2383 CD 2.40 arcsec,
  // both measured in 2025. Stated beside the separations of 1991, because AB has closed since.
  it('holds the last measured separations and their year', () => {
    expect(WDS_LYRAE).toEqual({ year: 2025, ab: 2.1, cd: 2.4 });
  });
});

describe('bodies of the ladder', () => {
  // NASA Moon Fact Sheet, opened 2026-12-05: mean apparent diameter at opposition 1896 arcsec
  // at 378 000 km. Tolerance 1 arcsec: printed to the arcsecond.
  it('the Moon', () => {
    expect(MOON.published).toEqual({ distance: 378e6, arcsec: 1896 });
    expect(Math.abs(diameter(MOON, MOON.published.distance) - 1896)).toBeLessThan(1);
    // At the semi-major axis of its orbit, which the page calls its mean distance.
    expect(diameter(MOON, MOON.distance) / 3600).toBeCloseTo(0.518, 3);
  });

  // NASA Sun Fact Sheet, opened 2026-12-05: 1919 arcsec at 1 au, 1887 to 1952 over the year,
  // at 147.1 to 152.1 million km. Tolerance 1.5 arcsec: the radius is the nominal one and the
  // distances are printed to 0.1 million km.
  it('the Sun', () => {
    expect(SUN.radius).toBe(SOLAR_RADIUS);
    expect(SUN.distance).toBe(ASTRONOMICAL_UNIT);
    expect(Math.abs(diameter(SUN, SUN.distance) - 1919)).toBeLessThan(1.5);
    expect(Math.abs(diameter(SUN, SUN.far) - 1887)).toBeLessThan(1.5);
    expect(Math.abs(diameter(SUN, SUN.near) - 1952)).toBeLessThan(1.5);
  });

  // "About 400 times larger and about 400 times farther" (SIM-014.7).
  it('the Sun is about 400 times as large and about 400 times as far as the Moon', () => {
    expect(SUN.radius / MOON.radius).toBeCloseTo(400.4, 1);
    expect(SUN.distance / MOON.distance).toBeCloseTo(389.2, 1);
  });

  // NASA Jupiter Fact Sheet, opened 2026-12-05: 46.9 arcsec at the mean opposition distance of
  // 628.81 million km; the equatorial radius. Tolerance 0.1 arcsec: printed to 0.1.
  it('Jupiter', () => {
    expect(Math.abs(diameter(JUPITER, JUPITER.distance) - 46.9)).toBeLessThan(0.1);
    expect(JUPITER.arcsec).toEqual({ least: 30.5, most: 50.1 });
  });

  // Bedding et al. 1997, arXiv:astro-ph/9701021, opened 2026-12-05: 57 +- 5 mas, 61 +- 7 pc.
  // The diameter that follows: 57 mas x 61 pc = 3.48 au.
  it('R Doradus', () => {
    expect(R_DORADUS.angle / MILLIARCSECOND).toBeCloseTo(57, 9);
    expect(R_DORADUS.distance / PARSEC).toBeCloseTo(61, 9);
    expect(sizeAtAngle(R_DORADUS.angle, R_DORADUS.distance) / ASTRONOMICAL_UNIT).toBeCloseTo(
      3.48,
      2,
    );
  });

  // Gaia DR3 (VizieR I/355, source 5853498713190525696), opened 2026-12-05: parallax
  // 768.0665 mas. By the definition of the parsec 1 au at that distance spans the parallax;
  // tolerance 0.001 mas: the arctangent and the angle itself differ by far less.
  it('the parallax of Proxima Centauri', () => {
    expect(PROXIMA.parallax).toBe(768.0665);
    const distance = (1000 / PROXIMA.parallax) * PARSEC;
    expect(
      Math.abs(angleOfObject(ASTRONOMICAL_UNIT, distance) / MILLIARCSECOND - 768.0665),
    ).toBeLessThan(0.001);
  });
});

describe('other reference data', () => {
  // European Central Bank, common sides of the euro coins, opened 2026-12-05: 23.25 mm.
  it('the 1 euro coin', () => {
    expect(COIN_DIAMETER).toBe(0.02325);
  });

  // plus.maths.org, "What can we see?", opened 2026-12-05: about 1 arcminute.
  it('the limit of the unaided eye', () => {
    expect(EYE_LIMIT / ARCSECOND).toBeCloseTo(60, 9);
  });

  // EarthSky and the NASA Night Sky Network, as above.
  it('the hand at arm’s length', () => {
    expect(
      Object.fromEntries(Object.entries(HAND).map(([k, v]) => [k, Math.round(v / DEGREE)])),
    ).toEqual({ fist: 10, threeFingers: 5, littleFinger: 1 });
  });

  // NASA Earth Fact Sheet: obliquity 23.44 degrees. U.S. Naval Observatory, Earth's seasons
  // 2027 (aa.usno.navy.mil/api/seasons?year=2027), universal time. Both opened 2026-12-05.
  it('the obliquity and the seasons of 2027', () => {
    expect(EARTH_OBLIQUITY / DEGREE).toBeCloseTo(23.44, 9);
    expect(SEASONS_2027).toEqual({
      march: { year: 2027, month: 3, day: 20 },
      june: { year: 2027, month: 6, day: 21 },
      september: { year: 2027, month: 9, day: 23 },
      december: { year: 2027, month: 12, day: 22 },
    });
  });
});

describe('what is said about the pairs and the star', () => {
  // Mamajek et al. 2010, arXiv:0911.5028, opened 2026-12-05: 0.36 +- 0.19 pc.
  it('Mizar and Alcor in space', () => {
    expect(MIZAR_ALCOR).toEqual({ apart: 0.36, error: 0.19 });
  });

  // Hipparcos standard errors of the parallaxes of HIP 91919 and 91926, and Tokovinin 2021,
  // arXiv:2109.09118, table 2: roughly 450 thousand years. Opened 2026-12-05.
  it('epsilon Lyrae as one system: parallaxes that agree within their errors', () => {
    expect(LYRAE_OUTER).toEqual({ errors: [0.76, 0.77], period: 450000 });
    const apart = STARS.lyrae2.parallax - STARS.lyrae1.parallax;
    expect(apart).toBeLessThan(Math.hypot(...LYRAE_OUTER.errors));
  });

  // Bedding et al. 1997, arXiv:astro-ph/9701021, opened 2026-12-05: measured at 1.25 micrometres;
  // "larger in apparent size than every star except the Sun".
  it('the wavelength and the year of the diameter of R Doradus', () => {
    expect(R_DORADUS.wavelength).toBe(1.25e-6);
    expect(R_DORADUS.year).toBe(1997);
  });
});
