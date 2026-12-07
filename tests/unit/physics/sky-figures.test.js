import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';
import { FIGURES } from '../../../site/lib/physics/sky-figures.js';
import { readCatalogue } from '../../../site/lib/physics/star-catalogue.js';

const catalogue = readCatalogue(
  JSON.parse(readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8')),
);

describe("the page's own figures of the constellations", () => {
  it('joins stars that are in the shared catalogue, each in the constellation of its figure', () => {
    expect(Object.keys(FIGURES).length).toBeGreaterThanOrEqual(20);
    for (const [name, chains] of Object.entries(FIGURES)) {
      expect(chains.length, name).toBeGreaterThan(0);
      for (const chain of chains) {
        expect(chain.length, name).toBeGreaterThan(1);
        for (const hip of chain) {
          const star = catalogue.byHip.get(hip);
          expect(star, `${name} ${hip}`).toBeTruthy();
          expect(star.constellation, `${name} ${hip}`).toBe(name);
        }
      }
    }
  });

  it('draws the Big Dipper from its seven stars, Dubhe to Alkaid', () => {
    const dipper = new Set(FIGURES.UMa.flat());
    for (const name of ['Dubhe', 'Merak', 'Phecda', 'Megrez', 'Alioth', 'Mizar', 'Alkaid']) {
      expect(dipper.has(catalogue.byName.get(name).hip), name).toBe(true);
    }
  });
});
