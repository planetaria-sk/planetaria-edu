import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import {
  ROOT,
  listFiles,
  read,
  findEmDash,
  findNondeterminism,
  findRootAbsoluteUrls,
} from '../_helpers/scan.js';
import { PHASES } from '../../../site/lib/core/refsdal-scene.js';

const SLUG = 'supernova-refsdal';
const PAGE = `site/simulations/${SLUG}`;
const ID = 'esahubble-heic1525a';
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const json = (path) => JSON.parse(text(path) || '{}');
const strings = () => json('site/locales/sk/sim-006.json');
const s = (key) => strings()[`sim006.${key}`] ?? '';
const data = await import('../../../site/simulations/supernova-refsdal/facts.js').catch(() => ({}));
const FACTS = [
  'lens',
  'galaxy',
  'found',
  'earlier',
  'predicted',
  'fifth',
  'delay',
  'order',
  'name',
];

describe('policy SIM-006: the page', () => {
  it('exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      expect(findNondeterminism(read(file)), file).toEqual([]);
      expect(findRootAbsoluteUrls(read(file)), file).toEqual([]);
      expect(read(file), file).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  // The lens page links to it as the real example (SIM-008.10, epic E2.1).
  it('can move: only the home page and the link of SIM-008 name its directory', () => {
    const naming = listFiles(join(ROOT, 'site'), ['.js', '.html', '.css', '.json']).flatMap(
      (file) => Array(read(file).split(SLUG).length - 1).fill(relative(ROOT, file)),
    );
    expect(naming).toEqual(['site/index.html', 'site/simulations/gravitational-lens/index.html']);
  });

  it('says the state of the animation in one place only: there is no status card (A13)', () => {
    expect(text(`${PAGE}/index.html`)).toContain('data-region="playback"');
    expect(text(`${PAGE}/index.html`)).not.toContain('data-region="status"');
    expect(text(`${PAGE}/main.js`)).not.toContain('createNumericPanel');
    expect(Object.keys(strings())).not.toContain('sim006.status.label');
  });

  it('has no time scale: no time-scale row and no unit of time in the animation', () => {
    const page = text(`${PAGE}/index.html`) + text(`${PAGE}/main.js`);
    expect(page).not.toBe(text(`${PAGE}/index.html`));
    expect(page).not.toMatch(/timescale|units\./);
  });
});

describe('policy SIM-006: strings', () => {
  it('has a text for every phase, in words without a number', () => {
    for (const phase of PHASES) expect(s(`status.${phase}`), phase).toMatch(/\p{L}/u);
  });

  it('holds no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(40);
    for (const [key, value] of Object.entries(strings()))
      expect(findEmDash(value), key).toEqual([]);
  });

  it('holds no digit outside the title, the facts, the credit and the sources', () => {
    const cited = /^sim006\.(title|facts\.|source\.|image\.licence$)/;
    const rest = Object.entries(strings()).filter(([key]) => !cited.test(key));
    expect(rest.length).toBeGreaterThan(30);
    expect(rest.filter(([, value]) => /\d/.test(value))).toEqual([]);
  });

  it('states the honesty rules near the picture', () => {
    expect(s('kind')).toMatch(/Ilustrácia/);
    expect(s('kind')).toMatch(/hviezdne pozadie/);
    const statement = s('statement');
    expect(statement).toMatch(/Šošovka sa tu nepočíta/);
    expect(statement).toMatch(/Vzdialenosti .*stlačené/);
    expect(statement).toMatch(/Čas .*skrátený .*mierke/);
    expect(statement).toMatch(/schéma, nie snímka/);
  });

  it('explains the two parts of a delay without a formula or a number (SIM-006.5)', () => {
    expect(s('explain.delay')).toMatch(/cesta je dlhšia/);
    expect(s('explain.delay')).toMatch(/čas pomalšie/);
    expect(s('explain.delay')).not.toMatch(/=/);
  });

  it('says why there is no time scale, in the approved wording (A12)', () => {
    expect(s('explain.clock')).toBe(
      'Animácia nemá mierku času, lebo časy príchodu v nej nie sú vypočítané. Kresba ukazuje dve príčiny oneskorenia: dlhšiu cestu a pomalšie plynutie času pri veľkej hmote. Pri pohľade zďaleka to vyzerá, akoby sa tam svetlo spomalilo. Dĺžky ciest aj miera spomalenia sú nakreslené, nie vypočítané.',
    );
  });

  it('carries the approved sentence on the name (A9)', () => {
    expect(s('facts.name')).toBe(
      'Supernova nesie meno nórskeho astronóma Sjura Refsdala, ktorý v roku 1964 navrhol využiť takto oneskorené obrazy supernovy na skúmanie rozpínania vesmíru.',
    );
  });

  it('states what the facts bind', () => {
    expect(s('facts.lens')).toContain('MACS J1149.5+2223');
    expect(s('facts.earlier')).toMatch(/Podľa výpočtov .*\{from\} až \{to\}.*nepozoroval/);
    expect(s('facts.found')).toContain('{date}');
    expect(s('facts.delay')).toMatch(/\{days\}\u00a0dní.*\{error\}\u00a0dní/);
    // The date of the prediction is that of the preprint; the source list gives the journal year.
    expect(s('facts.predicted')).toMatch(/v októbri 2015 bolo v predbežnej verzii zverejnené/);
    expect(s('facts.predicted')).not.toMatch(/vyšlo/);
    expect(s('facts.predicted')).toMatch(/v prvej polovici roka 2016/);
    expect(s('facts.order')).toBe(
      'Obrazy kríža prišli v rozpätí niekoľkých týždňov. Poradie prvých troch nie je z meraní isté, štvrtý prišiel ako posledný. Poradie v animácii je iba kresba.',
    );
    const drawn = Object.values(strings()).join(' ');
    expect(drawn).not.toMatch(/\bS[1-4]\b/);
  });
});

describe('policy SIM-006: the cited facts', () => {
  it('has the approved rows, each with a listed source', () => {
    expect(data.FACTS?.map((f) => f.id)).toEqual(FACTS);
    const listed = new Set(data.SOURCES?.map((source) => source.id));
    for (const fact of data.FACTS ?? []) {
      expect(s(`facts.${fact.id}`), fact.id).not.toBe('');
      expect(fact.sources.length, fact.id).toBeGreaterThanOrEqual(1);
      for (const id of fact.sources) expect(listed).toContain(id);
    }
    expect(data.FACTS?.find((f) => f.id === 'earlier').sources).toEqual(['treu', 'heic1525']);
    // Both delay papers stand behind the order of the cross (A18).
    expect(data.FACTS?.find((f) => f.id === 'order').sources).toEqual(['rodney', 'kelly2023']);
  });

  it('gives every source an address, a title and the date it was opened', () => {
    expect(data.SOURCES?.length).toBeGreaterThanOrEqual(6);
    for (const source of data.SOURCES ?? []) {
      expect(source.url).toMatch(/^https:\/\/(arxiv\.org|esahubble\.org|doi\.org)\//);
      expect(s(`source.${source.id}`), source.id).not.toBe('');
    }
    expect(data.OPENED).toEqual({ year: 2026, month: 12, day: 4 });
    expect(s('sources.heading')).toContain('{date}');
  });

  it('cites the 2023 delay paper by its journal and year (A16)', () => {
    expect(data.SOURCES?.find((source) => source.id === 'kelly2023')?.url).toBe(
      'https://doi.org/10.3847/1538-4357/ac4ccb',
    );
    expect(s('source.kelly2023')).toMatch(
      /^Kelly a spoluautori, The Astrophysical Journal, 2023: /,
    );
    expect(s('source.kelly2023')).not.toMatch(/arXiv/);
  });

  it('holds the numbers of the sources', () => {
    expect(data.VALUES).toEqual({
      found: { year: 2014, month: 11, day: 10 },
      earlier: { from: 1994, to: 2004 },
      fifth: { year: 2015, month: 12, day: 11 },
      delayDays: 376,
      delayErrorDays: 6,
    });
  });
});

describe('policy SIM-006: the comparison image', () => {
  const record = () => json(`assets/registry/${ID}.json`);

  it('has a record that the schema accepts', () => {
    const schema = json('assets/registry/asset-record.schema.json');
    const entry = record();
    for (const key of schema.required) expect(entry[key], key).toBeDefined();
    for (const key of Object.keys(entry)) expect(Object.keys(schema.properties)).toContain(key);
    for (const key of schema.properties.permissions.required) {
      expect(schema.$defs.permission.enum, key).toContain(entry.permissions[key]);
      expect(entry.permissions[key]).not.toBe('unknown');
    }
    expect(entry.id).toBe(ID);
    expect(schema.properties.class.enum).toContain(entry.class);
  });

  it('keeps the credit verbatim, names the licence and who verified it (A7)', () => {
    const entry = record();
    expect(entry.attribution).toBe('NASA & ESA and P. Kelly (University of California, Berkeley)');
    expect(entry.licence).toEqual({
      name: 'Creative Commons Attribution 4.0 International',
      url: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(entry.verified).toEqual({ date: '2026-12-03', by: 'Planetaria.sk' });
    expect(entry.source_url).toBe('https://esahubble.org/images/heic1525a/');
    expect(data.IMAGE?.credit).toBe(entry.attribution);
    expect(data.IMAGE?.page).toBe(entry.source_url);
    expect(data.IMAGE?.licence).toBe(entry.licence.url);
  });

  it('is the unmodified file the record describes', () => {
    const { file } = record();
    expect(file?.path).toBe(`site/assets/images/${ID}.jpg`);
    expect(file.sha256).toBe('1b16952cd2b28c428ad9699059f5ccac0ac819a73cdad4f38514b15bf9b3c16a');
    const bytes = readFileSync(join(ROOT, file.path));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(file.sha256);
  });
});

describe('policy: the scientific standard', () => {
  it('carries the rule for illustrations', () => {
    const standard = text('docs/standards/scientific.md').replace(/\s+/g, ' ');
    expect(standard).toContain(
      '5. A page whose kind is Illustration (section 4) may draw schematic geometry and timing',
    );
  });
});
