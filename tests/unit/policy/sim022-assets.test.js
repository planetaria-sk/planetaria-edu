// SIM-022.6: every picture is a photograph with a verified free licence, a registry record and a
// credit, or a drawing labelled as one; none costs a fee; every file is small.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../_helpers/scan.js';
import { LANDMARKS, OBJECTS } from '../../../site/lib/physics/ladder-data.js';
import { PICTURES } from '../../../site/lib/core/ladder-pictures.js';

const MAX_BYTES = 21000;
const schema = JSON.parse(read(join(ROOT, 'assets/registry/asset-record.schema.json')));
const record = (id) => JSON.parse(read(join(ROOT, `assets/registry/ladder-${id}.json`)));

describe('policy SIM-022: the pictures of the objects', () => {
  const BY = (/** @type {string} */ id) =>
    [...OBJECTS, ...LANDMARKS].find((o) => o.id === id)?.picture ?? '';
  const locale = JSON.parse(read(join(ROOT, 'site/locales/sk/sim-022.json')));
  // The photographs that say what they show, by object, with the page and the licence read.
  const CC = 'Creative Commons Attribution 4.0 International';
  const PHOTOS = {
    delCep: [
      'https://www.spitzer.caltech.edu/image/ssc2011-01a-standard-candle-in-the-wind',
      'Spitzer Image Use Policy',
    ],
    tuc47: ['https://eso.org/public/images/eso0620a/', CC],
    lmc: ['https://eso.org/public/images/eso1914a/', CC],
    andromeda: [
      'https://commons.wikimedia.org/wiki/File:Andromeda_Galaxy_M31.jpg',
      'Creative Commons Attribution-ShareAlike 4.0 International',
    ],
    virgo: ['https://eso.org/public/images/eso1525a/', CC],
    coma: ['https://commons.wikimedia.org/wiki/File:Coma_cluster_from_Estonia.jpg', CC],
    sn1997ff: ['https://esahubble.org/images/opo0109b/', CC],
    bullet: ['https://esawebb.org/images/bullet-cluster/', CC],
    sn1997cj: ['https://esahubble.org/images/opo9802a/', CC],
    cmb: ['https://commons.wikimedia.org/wiki/File:Cosmic_Microwave_Background_(CMB).jpeg', CC],
    abell370: ['https://esahubble.org/images/heic1711a/', CC],
    venus: [
      'https://science.nasa.gov/photojournal/venus-computer-simulated-global-view-centered-at-180-degrees-east-longitude',
      'JPL Image Use Policy',
    ],
    polaris: ['https://esahubble.org/images/opo0602d/', CC],
    vega: [
      'https://commons.wikimedia.org/wiki/File:Star-Vega.png',
      'Creative Commons Zero 1.0 Universal',
    ],
  };

  it('shows a photograph, with its own file and the page and licence read, for these objects', () => {
    for (const [id, [page, licence]] of Object.entries(PHOTOS)) {
      const picture = PICTURES[BY(id)];
      expect(picture, id).toBeDefined();
      expect(picture.kind, id).toBe('photo');
      expect(picture.page, id).toBe(page);
      expect(picture.licence, id).toBe(licence);
    }
    const files = Object.keys(PHOTOS).map(BY);
    expect(new Set(files).size).toBe(files.length);
  });

  it('shows, for the Cepheids at the centre of the Galaxy, the drawing of one star', () => {
    const picture = PICTURES[BY('galcentre')];
    expect(picture.kind).toBe('drawing');
    expect(picture.file).toBe('ladder-drawing-star.svg');
    expect(picture.credit).toBe('Planetaria.sk');
    expect(Object.values(PICTURES).filter((p) => p.kind === 'drawing')).toHaveLength(1);
    const svg = read(join(ROOT, 'site/assets/images/ladder-drawing-star.svg'));
    expect(svg).not.toMatch(/<rect/);
    expect(svg.match(/<circle/g)?.length ?? 0).toBeLessThanOrEqual(2);
  });

  it('says in a few words what each of them shows, where it is not the object itself', () => {
    for (const id of Object.keys(PHOTOS)) {
      const picture = PICTURES[BY(id)];
      expect(picture.shows, id).toBe(true);
      const text = locale[`sim022.pictures.shows.${BY(id)}`];
      expect(text, id).toMatch(/\S/);
      expect(text.length, id).toBeLessThan(110);
    }
    expect(locale['sim022.pictures.shows.virgo']).toMatch(/M87/);
    expect(locale['sim022.pictures.shows.bullet']).toMatch(/infračerven/);
    expect(locale['sim022.pictures.shows.delcep']).toMatch(/infračerven/);
    expect(locale['sim022.pictures.shows.venus']).toMatch(/radar/);
    expect(locale['sim022.pictures.shows.andromeda']).toMatch(/M32/);
    expect(locale['sim022.pictures.shows.andromeda']).toMatch(/M110/);
  });

  // Hard rule 4: a picture that is not simply the object says what it is (audit of round 7).
  it('says what it is for the pictures that are a mosaic, a false colour, a whole galaxy or a crop', () => {
    for (const id of ['sun', 'moon', 'sn1994d', 'quasar3c273', 'jades']) {
      const picture = PICTURES[BY(id)];
      expect(picture.shows, id).toBe(true);
      const text = locale[`sim022.pictures.shows.${BY(id)}`];
      expect(text, id).toMatch(/\S/);
      expect(text.length, id).toBeLessThan(110);
    }
    expect(locale['sim022.pictures.shows.moon']).toMatch(/mozaika/);
    expect(locale['sim022.pictures.shows.quasar3c273']).toMatch(/koronograf/);
    expect(locale['sim022.pictures.shows.sun']).toMatch(/umelé farby/);
  });

  it('every object has a picture that is listed', () => {
    for (const object of [...OBJECTS, ...LANDMARKS])
      expect(PICTURES, object.id).toHaveProperty(object.picture);
    const used = new Set([...OBJECTS, ...LANDMARKS].map((o) => o.picture));
    for (const id of Object.keys(PICTURES)) expect(used.has(id), `${id} is unused`).toBe(true);
  });

  for (const [id, picture] of Object.entries(PICTURES)) {
    describe(id, () => {
      it('has a file within the size limit, which is the one the record names by hash', () => {
        const path = join(ROOT, 'site/assets/images', picture.file);
        expect(existsSync(path)).toBe(true);
        expect(statSync(path).size).toBeLessThan(MAX_BYTES);
        const entry = record(id);
        expect(entry.file.path).toBe(`site/assets/images/${picture.file}`);
        expect(createHash('sha256').update(readFileSync(path)).digest('hex')).toBe(
          entry.file.sha256,
        );
      });

      it('has a record that the schema accepts, with no permission unknown or refused', () => {
        const entry = record(id);
        for (const key of schema.required) expect(entry[key], key).toBeDefined();
        for (const key of Object.keys(entry)) expect(Object.keys(schema.properties)).toContain(key);
        for (const key of schema.properties.permissions.required) {
          expect(['yes', 'with-conditions']).toContain(entry.permissions[key]);
        }
        expect(entry.id).toBe(`ladder-${id}`);
        expect(read(join(ROOT, 'assets/registry/README.md'))).toContain(`ladder-${id}.json`);
        expect(entry.licence.name).not.toMatch(/fee|paid|licen[cs]e required/i);
      });

      it('shows its credit as the record gives it, and a drawing says it is a drawing', () => {
        const entry = record(id);
        expect(picture.credit.length).toBeGreaterThan(0);
        if (picture.kind === 'photo') {
          expect(entry.class).toBe('third-party-adapted');
          expect(entry.attribution).toContain(picture.credit);
          expect(entry.source_url).toBe(picture.page);
          expect(entry.licence.name).toBe(picture.licence);
          expect(entry.verified.date).toMatch(/^2026-12-0[78]$/);
        } else {
          expect(id).toMatch(/^drawing-/);
          expect(entry.class).toBe('original');
          expect(entry.kind).toBe('illustration');
        }
      });
    });
  }
});
