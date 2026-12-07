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
