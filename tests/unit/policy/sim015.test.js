import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT,
  listFiles,
  read,
  findEmDash,
  findNondeterminism,
  findRootAbsoluteUrls,
} from '../_helpers/scan.js';

const SLUG = 'image-cutouts';
const PAGE = `site/simulations/${SLUG}`;
const ID = 'esahubble-heic0406a';
const CREDIT = 'NASA, ESA, and S. Beckwith (STScI) and the HUDF Team';
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const json = (path) => JSON.parse(text(path) || '{}');
const strings = () => json('site/locales/sk/sim-015.json');
const s = (key) => strings()[`sim015.${key}`] ?? '';
const data = await import('../../../site/simulations/image-cutouts/facts.js').catch(() => ({}));

describe('policy SIM-015: the page', () => {
  it('exists, reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = listFiles(join(ROOT, PAGE), ['.js', '.html', '.css']);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      expect(findNondeterminism(read(file)), file).toEqual([]);
      expect(findRootAbsoluteUrls(read(file)), file).toEqual([]);
      expect(read(file), file).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('is a stepped demonstration: no time controls and no time scale (SIM-015.12)', () => {
    const main = text(`${PAGE}/main.js`);
    expect(main).not.toBe('');
    expect(main).not.toMatch(/createPlaybackControls|createLabeledSlider|timescale/);
  });

  it('types no position, box or count of an object by hand (SIM-015.3)', () => {
    const main = text(`${PAGE}/main.js`);
    expect(main).toMatch(/findObjects\(/);
    expect(main + text(`${PAGE}/facts.js`)).not.toMatch(/\b(224|216|1002|975|985)\b/);
  });

  it('does not use the placement that chooses between positions (label rule)', () => {
    const main = text(`${PAGE}/main.js`);
    expect(main).not.toBe('');
    expect(main).not.toMatch(/render\/labels\.js/);
  });
});

describe('policy SIM-015: strings', () => {
  it('holds no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    for (const [key, value] of Object.entries(strings()))
      expect(findEmDash(value), key).toEqual([]);
  });

  it('carries the title and the two buttons as the requirement words them', () => {
    expect(s('title')).toBe('Od snímky ku knižnici objektov');
    expect(s('button.find')).toBe('Nájsť objekty na ďalšie štúdium');
    expect(s('button.save')).toBe('Uložiť výrezy do knižnice');
    expect(s('kind')).toBe('Autentické pozorovanie s vypočítaným výberom');
  });

  it('states the honesty rules near the picture (SIM-015.8)', () => {
    const statement = s('statement');
    expect(statement).toMatch(/skutočné pozorovanie/);
    expect(statement).toMatch(/jednoduchým prahom jasu/);
    expect(statement).toMatch(/Nepoužíva strojové učenie/);
    expect(statement).toMatch(/Skutočné prehliadky oblohy .*zložitejšie metódy/);
  });

  it('speaks of machine learning only to deny it here and to report the cited search', () => {
    const naming = Object.entries(strings())
      .filter(([, value]) => /strojov|umel\p{L}+ inteligenci/iu.test(value))
      .map(([key]) => key);
    expect(naming).toEqual(['sim015.statement', 'sim015.explain.anomaly']);
    expect(s('explain.anomaly')).toContain('AnomalyMatch');
  });

  it('says that cut-outs are enlarged or reduced and not brightened (SIM-015.10)', () => {
    expect(s('library.note')).toMatch(/zväčšený alebo zmenšený/);
    expect(s('library.note')).toMatch(/Jas sa neupravuje/);
  });

  it('says that the method errs, merges neighbours and also takes stars', () => {
    const limits = s('explain.limits');
    expect(limits).toMatch(/spojiť do jedného/);
    expect(limits).toMatch(/hviezdu od galaxie nerozlíši/);
    expect(limits).toMatch(/hviezd z našej Galaxie/);
  });

  it('says how the background is taken and which regions at the edge are dropped (A7)', () => {
    const method = s('explain.method');
    expect(method).toContain(
      'Pozadie sa odhaduje z mediánov v štvorcoch {tile} x {tile} bodov a medzi ich stredmi ' +
        'sa plynulo mení.',
    );
    expect(method).toContain('oblasti, ktoré sa dotýkajú okraja snímky');
    expect(method).not.toContain('pri okraji');
    const model = text('docs/models/object-finding.md').replace(/\s+/g, ' ');
    expect(model).toContain('medzi ich stredmi sa plynulo mení');
    expect(model).toContain('oblasti, ktoré sa dotýkajú okraja snímky');
  });

  it('states the parameters of the method from the code, not typed in the text', () => {
    for (const token of ['{tile}', '{threshold}', '{area}'])
      expect(s('explain.method')).toContain(token);
    expect(s('status.filled')).toContain('{shown}');
    for (const category of ['one', 'few', 'many', 'other']) {
      expect(s(`status.marked.${category}`), category).toContain('{count}');
      expect(s(`status.marked.${category}`), category).toContain('{shown}');
    }
  });
});

describe('policy SIM-015: the cited facts (A2)', () => {
  const contract = () => text('.planning/epics/m2-8-image-cutouts.md');

  it('holds the figures of the sources, each quoted in the contract', () => {
    expect(data.VALUES).toEqual({
      galaxies: 10000,
      exposures: 800,
      days: 11.3,
      participants: 100000,
      classifications: 40000000,
      cutouts: 100000000,
      anomalies: 1300,
    });
    for (const quoted of [
      'nearly 10,000 galaxies',
      '800 exposures',
      '11.3 days',
      '40,000,000 individual classifications made by ~100,000 participants',
      'nearly 100 million image cutouts',
      'more than 1300 were true anomalies',
    ]) {
      expect(contract(), quoted).toContain(quoted);
    }
  });

  it('types none of those figures into a string: each comes in as a token', () => {
    const explained = ['image', 'library', 'anomaly'].map((k) => s(`explain.${k}`)).join(' ');
    expect(explained.replace(/\[\d\]/g, '')).not.toMatch(/\d/);
    for (const token of Object.keys(data.VALUES ?? { missing: 1 }))
      expect(explained, token).toContain(`{${token}}`);
  });

  it('gives every source an address, a title and the date it was opened', () => {
    expect(data.SOURCES?.map((source) => source.url)).toEqual([
      'https://esahubble.org/images/heic0406a/',
      'https://arxiv.org/abs/0804.4483',
      'https://esahubble.org/news/heic2603/',
    ]);
    for (const source of data.SOURCES ?? []) expect(s(`source.${source.id}`)).not.toBe('');
    expect(data.OPENED).toEqual({ year: 2026, month: 12, day: 4 });
    expect(s('sources.heading')).toContain('{date}');
  });
});

describe('policy SIM-015: the image', () => {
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
    expect(text('assets/registry/README.md')).toContain(`${ID}.json`);
  });

  it('keeps the credit verbatim and names the licence and the pages', () => {
    const entry = record();
    expect(entry.attribution).toBe(CREDIT);
    expect(entry.licence).toEqual({
      name: 'Creative Commons Attribution 4.0 International',
      url: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(entry.source_url).toBe('https://esahubble.org/images/heic0406a/');
    expect(entry.download_url).toBe(
      'https://cdn.esahubble.org/archives/images/screen/heic0406a.jpg',
    );
    expect(data.IMAGE?.credit).toBe(CREDIT);
    expect(data.IMAGE?.page).toBe(entry.source_url);
    expect(data.IMAGE?.licence).toBe(entry.licence.url);
  });

  it('is the unmodified published file, within the size limit (SIM-015.13)', () => {
    const { file } = record();
    expect(file?.path).toBe(`site/assets/images/${ID}.jpg`);
    expect(file.sha256).toBe('ef641d530d0aafd2c711030d538e75eceed86bc78a38313d492ee5121b2ccba5');
    const bytes = readFileSync(join(ROOT, file.path));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(file.sha256);
    expect(statSync(join(ROOT, file.path)).size).toBe(313355);
    expect(data.IMAGE?.file).toBe(`../../assets/images/${ID}.jpg`);
    expect([data.IMAGE?.width, data.IMAGE?.height]).toEqual([1280, 1280]);
  });
});

describe('policy SIM-015: the number of objects shown (chore c7)', () => {
  const flat = (path) => text(path).replace(/\s+/g, ' ');

  it('is stated the same in the requirement and on the model page as in the code', async () => {
    const { SHOWN } = await import('../../../site/lib/core/cutouts-scene.js');
    expect(SHOWN).toBe(35);
    expect(flat('docs/requirements/simulations/sim-015-image-cutouts.md')).toContain(
      `highest-ranked objects (${SHOWN})`,
    );
    expect(flat('docs/models/object-finding.md')).toContain(`shows the first ${SHOWN} objects`);
  });
});

describe('policy SIM-015: the model page', () => {
  it('documents the method with the parameters the code uses', async () => {
    const { DETECTION } = await import('../../../site/lib/core/find-objects.js');
    const page = text('docs/models/object-finding.md');
    expect(page).toContain(`tile of ${DETECTION.tileSize}`);
    expect(page).toContain(`threshold of ${DETECTION.threshold}`);
    expect(page).toContain(`minimum area of ${DETECTION.minArea}`);
    expect(page).toMatch(/8-connected/);
    expect(page).toMatch(/Limitations/);
    expect(text('docs/models/README.md')).toContain('object-finding.md');
  });
});
