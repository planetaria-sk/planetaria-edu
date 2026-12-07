import { describe, it, expect } from 'vitest';
import {
  FULL_FILE,
  extractStars,
  parseCsv,
  renderCatalogue,
} from '../../../scripts/build-star-catalogue.js';

const HEAD =
  '"id","hip","hd","hr","gl","bf","proper","ra","dec","dist","pmra","pmdec","rv","mag","absmag","spect","ci","x","y","z","vx","vy","vz","rarad","decrad","pmrarad","pmdecrad","bayer","flam","con","comp","comp_primary","base","lum","var","var_min","var_max"';
// The columns this script does not read are left empty.
const NAMES = HEAD.replaceAll('"', '').split(',');
const row = (id, hip, hr, proper, ra, dec, pmra, pmdec, mag, bayer, con) => {
  const values = { id, hip, hr, proper, ra, dec, pmra, pmdec, mag, bayer, con };
  return NAMES.map((name) => (name in values ? values[name] : '')).join(',');
};
const CSV = [
  HEAD,
  row(0, '', '', 'Sol', 0, 0, 0, 0, -26.7, '', ''),
  row(1, 54061, 4301, 'Dubhe', 11.062155, 61.751033, -136.46, -35.25, 1.81, 'Alp', 'UMa'),
  row(2, 11767, 424, '"Polaris"', 2.52975, 89.264109, 44.22, -11.74, 1.97, 'Alp', 'UMi'),
  row(3, 99999, '', '', 1.5, -10, 0.5, -0.5, 6.6, '', 'Cet'),
  row(4, '', 1234, '', 12, 20.5, 1, 2, 6.5, '', 'Leo'),
  row(5, 7, '', '', 0.0, 0, 0, 0, 0.5, 'Bet', 'Cen'),
].join('\n');

describe('the reading of the catalogue file', () => {
  it('reads quoted values and empty fields', () => {
    const rows = parseCsv('a,"b,c",d\n1,"x ""q"" y",\n');
    expect(rows).toEqual([
      ['a', 'b,c', 'd'],
      ['1', 'x "q" y', ''],
    ]);
  });
});

describe('the extract of stars to magnitude 6.5', () => {
  const data = extractStars(CSV);

  it('leaves out the Sun and the stars fainter than the limit, and sorts by magnitude', () => {
    expect(data.stars.map((s) => s[4])).toEqual([0.5, 1.81, 1.97, 6.5]);
  });

  it('turns hours of right ascension into degrees, with the proper motion, name and designation', () => {
    expect(data.columns).toEqual([
      'hip',
      'hr',
      'raDeg',
      'decDeg',
      'mag',
      'pmRaMas',
      'pmDecMas',
      'proper',
      'bayer',
      'con',
    ]);
    // Dubhe: 11.062155 h is 165.932325 degrees.
    expect(data.stars[1]).toEqual([
      54061,
      4301,
      165.932325,
      61.751033,
      1.81,
      -136.46,
      -35.25,
      'Dubhe',
      'Alp',
      'UMa',
    ]);
    // A star without a number in the Hipparcos Catalogue keeps the number of the Yale one.
    expect(data.stars[3].slice(0, 2)).toEqual([0, 1234]);
    expect(data.stars[3][2]).toBe(180);
    expect(data.stars[0][7]).toBe('');
  });

  it('can take another limit, and says what it is made from', () => {
    expect(extractStars(CSV, 1.9).stars).toHaveLength(2);
    expect(data.catalogue).toMatch(/HYG/);
    expect(data.licence).toBe('CC BY-SA 4.0');
    expect(data.frame).toMatch(/J2000/);
    expect(data.limit).toBe(6.5);
  });

  it('renders one star to a line, and the same text again', () => {
    const text = renderCatalogue(data);
    expect(text.split('\n').filter((line) => line.startsWith('    [')).length).toBe(4);
    expect(JSON.parse(text)).toEqual(data);
    expect(renderCatalogue(extractStars(CSV))).toBe(text);
  });

  it('names the full file it is made from, by address and checksum', () => {
    expect(FULL_FILE.url).toBe('https://www.astronexus.com/downloads/catalogs/hygdata_v42.csv.gz');
    expect(FULL_FILE.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
});
