// Writes the extract of the HYG star database used by the pages of the platform:
//
//   node scripts/build-star-catalogue.js <hygdata_v42.csv> [site/assets/data/catalogues/hyg-v42-bright.json]
//
// The full file is not stored in the repository. Fetch it from FULL_FILE.url (a gzip file),
// unpack it, and check that its sha256 is FULL_FILE.sha256 (the script checks the unpacked file).
// The extract keeps the stars to V = 6.5 with the columns of EXTRACT_COLUMNS.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** The full database this extract is made from: address of the gzip file, and the sha256 of the unpacked CSV. */
export const FULL_FILE = Object.freeze({
  url: 'https://www.astronexus.com/downloads/catalogs/hygdata_v42.csv.gz',
  gzipSha256: '5ca9431ff364c8002a4a3efa91b2b9296746aea1543374db4cb6b4fab049d601',
  sha256: 'b2983a8d934e4f031cdb67bdd6c3437f8c5143cd6606a9573a9a9ac4b6375fd2',
});

export const EXTRACT_COLUMNS = Object.freeze([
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

/** The rows of a CSV text, fields in quotes allowed to hold commas and doubled quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const round = (value, places) => Math.round(value * 10 ** places) / 10 ** places;

/**
 * The extract of a text of the full file: stars to the magnitude `limit`, without the Sun
 * (which the file lists as its first row), right ascension in degrees, sorted by magnitude.
 */
export function extractStars(text, limit = 6.5) {
  const [head, ...rows] = parseCsv(text);
  const at = Object.fromEntries(head.map((name, i) => [name, i]));
  const stars = rows
    .filter((r) => r.length === head.length && r[at.id] !== '0' && Number(r[at.mag]) <= limit)
    .map((r) => ({
      id: Number(r[at.id]),
      star: [
        r[at.hip] ? Number(r[at.hip]) : 0,
        r[at.hr] ? Number(r[at.hr]) : 0,
        round(Number(r[at.ra]) * 15, 6),
        round(Number(r[at.dec]), 6),
        Number(r[at.mag]),
        Number(r[at.pmra]),
        Number(r[at.pmdec]),
        r[at.proper],
        r[at.bayer],
        r[at.con],
      ],
    }))
    .sort((a, b) => a.star[4] - b.star[4] || a.id - b.id)
    .map(({ star }) => star);
  return {
    catalogue: 'HYG database v4.2 (astronexus.com/projects/hyg), extract',
    licence: 'CC BY-SA 4.0',
    frame:
      'equator and equinox J2000.0, positions as in the database; proper motion in mas per year',
    limit,
    columns: [...EXTRACT_COLUMNS],
    stars,
  };
}

/** The text of the extract: the head, then one star to a line. */
export function renderCatalogue(data) {
  const { stars, ...head } = data;
  const lines = stars.map((s) => `    ${JSON.stringify(s)}`).join(',\n');
  return `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "stars": [\n${lines}\n  ]\n}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [input, output = 'site/assets/data/catalogues/hyg-v42-bright.json'] = process.argv.slice(2);
  if (!input) throw new Error('Give the unpacked file hygdata_v42.csv as the first argument.');
  const bytes = readFileSync(input);
  const sum = createHash('sha256').update(bytes).digest('hex');
  if (sum !== FULL_FILE.sha256)
    throw new Error(`The file has the sha256 ${sum}, not ${FULL_FILE.sha256}.`);
  const text = renderCatalogue(extractStars(bytes.toString('utf8')));
  writeFileSync(output, text);
  console.log(
    `${output}: ${text.length} bytes, sha256 ${createHash('sha256').update(text).digest('hex')}`,
  );
}
