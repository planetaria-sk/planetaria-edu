import { describe, it, expect } from 'vitest';
import { transferBetween, windowAt } from '../../../site/lib/physics/launch-windows.js';
import { DAY, at } from '../_helpers/orbit.js';

const time = (iso) => at(...iso.split('-').map(Number));

// Launch and arrival dates from space-agency pages, opened 2026-12-03.
const NASA = 'https://science.nasa.gov/mission/';
const MISSIONS = [
  ['Mars Odyssey', '2001-04-07', '2001-10-24', 200, `${NASA}odyssey/`],
  [
    'Mars Express',
    '2003-06-02',
    '2003-12-25',
    206,
    'https://sci.esa.int/web/mars-express/-/47364-fact-sheet',
  ],
  ['Spirit', '2003-06-10', '2004-01-03', 207, `${NASA}mer-spirit/`],
  // UTC dates; the page gives 7 July PDT and 24 January PST.
  ['Opportunity', '2003-07-08', '2004-01-25', 201, `${NASA}mer-opportunity/`],
  ['MRO', '2005-08-12', '2006-03-10', 210, `${NASA}mars-reconnaissance-orbiter/`],
  ['Phoenix', '2007-08-04', '2008-05-25', 295, `${NASA}mars-phoenix/`],
  ['Curiosity', '2011-11-26', '2012-08-06', 254, `${NASA}msl-curiosity/`],
  ['MAVEN', '2013-11-18', '2014-09-21', 307, `${NASA}maven/`],
  [
    'ExoMars TGO',
    '2016-03-14',
    '2016-10-19',
    219,
    'https://exploration.esa.int/web/mars/-/46124-mission-overview',
  ],
  ['InSight', '2018-05-05', '2018-11-26', 205, `${NASA}insight/`],
  ['Perseverance', '2020-07-30', '2021-02-18', 203, `${NASA}mars-2020-perseverance/`],
];

describe('real missions', () => {
  // The window limit was calibrated so that these fall inside (A2, A9): this is a check of
  // the calibration, not an independent validation.
  it.each(MISSIONS)('%s was launched inside a model window', (_name, launch) => {
    expect(windowAt(time(launch))).not.toBe(null);
  });

  it.each(MISSIONS)(
    '%s: the model flies between the real dates',
    (_name, launch, arrival, days) => {
      const t = transferBetween(time(launch), time(arrival) - time(launch));
      expect(t.duration).toBe(days * DAY);
      expect(t.cost).toBeGreaterThan(5000);
      expect(t.cost).toBeLessThan(8100);
    },
  );
});

// Departure energy C3, km^2/s^2, opened 2026-12-03. Tolerance 0.3: the model has mean
// elements, no planetary gravity, and takes 00:00 of the date. Fixed after the prototype
// results had been seen.
const MAVEN_PAPER = 'https://ntrs.nasa.gov/api/citations/20160000802/downloads/20160000802.pdf';
const ULA = 'https://www.ulalaunch.com/docs/default-source/launch-booklets/';
const C3 = [
  ['MAVEN, opening', '2013-11-18', '2014-09-22', 12.07, `${MAVEN_PAPER} table 1`],
  ['MAVEN, closing', '2013-12-07', '2014-09-28', 9.4, `${MAVEN_PAPER} table 1`],
  ['InSight', '2018-05-05', '2018-11-26', 8.19, `${ULA}mob_insightfinal.pdf`],
  ['Perseverance', '2020-07-30', '2021-02-18', 14.49, `${ULA}mars2020_mobrochure_200717.pdf`],
];

describe('departure energy on the actual dates', () => {
  it.each(C3)('%s', (_name, launch, arrival, published) => {
    const t = transferBetween(time(launch), time(arrival) - time(launch));
    expect(Math.abs(t.c3 / 1e6 - published)).toBeLessThan(0.3);
  });
});

// Minimum departure energy of each launch opportunity, km^2/s^2, computed by their authors on
// a precise ephemeris: the strongest independent check of the model (A1). Opened 2026-12-03.
// GK: George and Kos, NASA/TM-1998-208533, tables 2 and 3,
// https://ntrs.nasa.gov/api/citations/19980210557/downloads/19980210557.pdf
// BFM: Burke, Falck and McGuire, NASA/TM-2010-216764, table 1,
// https://ntrs.nasa.gov/api/citations/20100037210/downloads/20100037210.pdf
// The dates only centre the search; BFM's dates for 2035 to 2039 do not reproduce BFM's own
// energies, so no date is taken from either handbook here.
// Tolerance 0.05, fixed after the prototype results (within 0.011) had been seen (A10).
const MINIMA = [
  ['GK 2000', '2001-04-16', 7.85],
  ['GK 2002', '2003-06-07', 8.81],
  ['GK 2005', '2005-09-02', 15.45],
  ['GK 2007', '2007-09-23', 12.75],
  ['GK 2009', '2009-10-14', 10.27],
  ['GK 2011', '2011-11-08', 8.95],
  ['GK 2013', '2014-01-01', 8.78],
  ['GK 2016', '2016-03-22', 7.99],
  ['GK 2018', '2018-05-18', 7.74],
  ['GK 2020', '2020-07-19', 13.17],
  ['GK 2022', '2022-09-15', 13.79],
  ['GK 2024', '2024-10-05', 11.19],
  ['BFM 2026', '2026-10-30', 9.144],
  ['BFM 2028', '2028-12-02', 8.928],
  ['BFM 2031', '2031-02-24', 8.237],
  ['BFM 2033', '2033-04-29', 7.781],
  ['BFM 2035', '2035-06-23', 10.19],
  ['BFM 2037', '2037-09-07', 14.84],
  ['BFM 2039', '2039-09-28', 12.17],
  ['BFM 2041', '2041-10-20', 9.818],
  ['BFM 2043', '2043-11-16', 8.969],
  ['BFM 2045', '2046-01-24', 8.587],
];

/** The smallest C3 within 40 days of a date, over flight times of 100 to 450 days. */
function minimumC3(centre) {
  const c3 = (d, f) => transferBetween(d, f).c3 / 1e6;
  let best = { value: Infinity, d: centre, f: 100 * DAY };
  for (let d = centre - 40 * DAY; d <= centre + 40 * DAY; d += 4 * DAY) {
    for (let f = 100 * DAY; f <= 450 * DAY; f += 3 * DAY) {
      const value = c3(d, f);
      if (value < best.value) best = { value, d, f };
    }
  }
  for (let step = 2 * DAY; step > DAY / 50; step /= 2) {
    let moved = true;
    while (moved) {
      moved = false;
      for (const [x, y] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, 1],
        [-1, -1],
        [1, -1],
        [-1, 1],
      ]) {
        const d = best.d + x * step;
        const f = best.f + y * step;
        const value = c3(d, f);
        if (value < best.value) {
          best = { value, d, f };
          moved = true;
        }
      }
    }
  }
  return best.value;
}

describe('minimum departure energy of each opportunity, against the NASA handbooks', () => {
  it.each(MINIMA)('%s', (_name, centre, published) => {
    expect(Math.abs(minimumC3(time(centre)) - published)).toBeLessThan(0.05);
  });

  // GK table 2 and table 9: departure 2009-10-14, 327 d, C3 10.27, arrival excess 2.47 km/s.
  it('the 2009 optimum on its printed dates', () => {
    const t = transferBetween(time('2009-10-14'), 327 * DAY);
    expect(Math.abs(t.c3 / 1e6 - 10.27)).toBeLessThan(0.05);
    expect(Math.abs(t.arrivalExcess / 1000 - 2.47)).toBeLessThan(0.01);
  });
});
