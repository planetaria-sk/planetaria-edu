import { describe, it, expect } from 'vitest';
import { CATALOGUE_URL, loadCatalogue } from '../../../site/lib/ui/load-catalogue.js';

const FILE = {
  limit: 6.5,
  stars: [[54061, 4301, 165.932325, 61.751033, 1.81, -136.46, -35.25, 'Dubhe', 'Alp', 'UMa']],
};

describe('loading the shared catalogue of stars', () => {
  it('fetches the file next to the shared assets and reads it', async () => {
    const asked = [];
    const fetcher = async (url) => {
      asked.push(String(url));
      return { ok: true, json: async () => FILE };
    };
    const catalogue = await loadCatalogue(fetcher);
    expect(asked).toEqual([CATALOGUE_URL.href]);
    expect(CATALOGUE_URL.pathname).toMatch(
      /\/site\/lib\/ui\/\.\.\/\.\.\/assets\/data\/catalogues\/|\/site\/assets\/data\/catalogues\/hyg-v42-bright\.json$/,
    );
    expect(catalogue.byName.get('Dubhe').hip).toBe(54061);
  });

  it('says so when the file cannot be had', async () => {
    await expect(loadCatalogue(async () => ({ ok: false, status: 404 }))).rejects.toThrow(/404/);
  });
});
