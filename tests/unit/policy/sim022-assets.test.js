// SIM-022.6: every picture is a photograph with a verified free licence, a registry record and a
// credit, or a drawing labelled as one; none costs a fee; every file is small.
import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../_helpers/scan.js';
import { OBJECTS } from '../../../site/lib/physics/ladder-data.js';
import { PICTURES } from '../../../site/lib/core/ladder-pictures.js';

const MAX_BYTES = 21000;
const schema = JSON.parse(read(join(ROOT, 'assets/registry/asset-record.schema.json')));
const record = (id) => JSON.parse(read(join(ROOT, `assets/registry/ladder-${id}.json`)));

describe('policy SIM-022: the pictures of the objects', () => {
  const NINE = [
    'delCep',
    'tuc47',
    'galcentre',
    'lmc',
    'andromeda',
    'virgo',
    'coma',
    'sn1997ff',
    'bullet',
  ];
  const locale = JSON.parse(read(join(ROOT, 'site/locales/sk/sim-022.json')));

  it('shows a photograph, with its own file, for each object that was a drawing', () => {
    for (const id of NINE) {
      const picture = PICTURES[OBJECTS.find((o) => o.id === id)?.picture ?? ''];
      expect(picture, id).toBeDefined();
      expect(picture.kind, id).toBe('photo');
    }
    const files = NINE.map((id) => OBJECTS.find((o) => o.id === id)?.picture);
    expect(new Set(files).size).toBe(NINE.length);
  });

  it('says in a few words what each of them shows, where it is not the object itself', () => {
    for (const id of NINE) {
      const picture = PICTURES[OBJECTS.find((o) => o.id === id)?.picture ?? ''];
      expect(picture.shows, id).toBe(true);
      const text = locale[`sim022.pictures.shows.${OBJECTS.find((o) => o.id === id)?.picture}`];
      expect(text, id).toMatch(/\S/);
      expect(text.length, id).toBeLessThan(110);
    }
    expect(locale['sim022.pictures.shows.galcentre']).toMatch(/nie samotné cefeidy/);
    expect(locale['sim022.pictures.shows.virgo']).toMatch(/M87/);
    expect(locale['sim022.pictures.shows.bullet']).toMatch(/infračerven/);
    expect(locale['sim022.pictures.shows.delcep']).toMatch(/infračerven/);
  });

  it('uses the pages and the licences that were read, for the nine', () => {
    const SOURCES = {
      delcep: 'https://www.spitzer.caltech.edu/image/ssc2011-01a-standard-candle-in-the-wind',
      tuc47: 'https://eso.org/public/images/eso0620a/',
      galcentre: 'https://eso.org/public/images/eso0226a/',
      lmc: 'https://eso.org/public/images/eso1914a/',
      andromeda: 'https://esahubble.org/images/heic1502a/',
      virgo: 'https://eso.org/public/images/eso1525a/',
      coma: 'https://esahubble.org/images/heic0813a/',
      sn1997ff: 'https://esahubble.org/images/opo0109b/',
      bullet: 'https://esawebb.org/images/bullet-cluster/',
    };
    for (const [id, page] of Object.entries(SOURCES)) {
      expect(PICTURES[id].page, id).toBe(page);
      expect(PICTURES[id].kind, id).toBe('photo');
    }
    expect(PICTURES.delcep.licence).toBe('Spitzer Image Use Policy');
  });

  it('every object has a picture that is listed', () => {
    for (const object of OBJECTS) expect(PICTURES, object.id).toHaveProperty(object.picture);
    const used = new Set(OBJECTS.map((o) => o.picture));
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
          expect(entry.verified.date).toBe('2026-12-07');
        } else {
          expect(id).toMatch(/^drawing-/);
          expect(entry.class).toBe('original');
          expect(entry.kind).toBe('illustration');
        }
      });
    });
  }
});
