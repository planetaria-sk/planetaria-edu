import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';
import { regionView } from '../../../site/lib/core/region-view.js';
import { readCatalogue } from '../../../site/lib/physics/star-catalogue.js';
import { regionSentence } from '../../../site/simulations/angles-on-the-sky/region-text.js';

// The words of the second owner review of SIM-014 (stage two, revision 3), read as the owner asked.
const strings = JSON.parse(readFileSync(join(ROOT, 'site/locales/sk/sim-014.json'), 'utf8'));
const s = (key) => strings[`sim014.${key}`] ?? '';
const catalogue = readCatalogue(
  JSON.parse(readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8')),
);
const number = (value, decimals) => value.toFixed(decimals);

describe('the Slovak words of the night part', () => {
  it('calls the first region "Veľký voz", a wagon has no bowl: no "misa" in any string', () => {
    expect(s('region.name.bowl')).toBe('Veľký voz');
    expect(s('eye.view.bowl0')).toBe('Veľký voz');
    for (const [key, value] of Object.entries(strings)) {
      expect(value, key).not.toMatch(/\bmis(a|y|e|u|ou|ka|ky|ke|ku|kou)\b/i);
    }
  });

  it('has no snow left anywhere: the landscape is green', () => {
    for (const [key, value] of Object.entries(strings)) {
      expect(value, key).not.toMatch(/zasne|sneh/i);
    }
  });

  it('says under the picture, in two short lines besides the date, that the figures are flat at one scale and what is an illustration', () => {
    expect(s('night.flat')).toMatch(/ploché/);
    expect(s('night.flat')).toMatch(/jednej mierke/);
    expect(s('night.flat')).toMatch(/ilustrácia/);
    expect(s('night.larger')).toContain('{factor}');
    expect(s('night.larger')).toMatch(/Plejády/);
    expect(s('night.larger')).toMatch(/bodky pozadia sú ilustrácia/);
    expect(s('night.larger')).toMatch(/Alcor a dvojica ε Lýry/);
    // What was said under the picture before moves to the explanation or goes.
    expect(strings['sim014.night.stars']).toBeUndefined();
    expect(strings['sim014.night.composed']).toBeUndefined();
    expect(strings['sim014.night.shapes']).toBeUndefined();
    expect(s('night.lean')).not.toContain('{picture}');
  });

  it('has no planet in the night part and no further views of epsilon Lyrae', () => {
    // (The chart of part 3 keeps its planets.)
    for (const key of Object.keys(strings).filter((k) => !k.startsWith('sim014.chart.'))) {
      expect(key, key).not.toMatch(/planet|lyrae[12]/);
    }
    expect(s('text.lyrae0')).toContain('{factor}');
    expect(s('eye.enlarged')).toContain('{factor}');
  });

  it('says in region 2 that Alcor is drawn farther from Mizar than it is, and that the enlarged view shows the gap truly', () => {
    expect(s('text.mizar0')).toMatch(/Alcor nakreslený ďalej od Mizaru, než naozaj je/);
    expect(s('text.mizar0')).toMatch(/odstup skutočný/);
  });

  it('says that the pole stands due north at the altitude of the latitude, and Polaris near it', () => {
    expect(s('night.pole')).toContain('{altitude}');
    expect(s('night.pole')).toContain('{distance}');
    expect(s('night.pole')).toMatch(/pól/);
    expect(s('night.pole')).toMatch(/sever/);
    expect(s('night.pole')).toMatch(/Polárk/);
    // The label of the picture no longer puts Polaris itself at the latitude.
    expect(s('night.polarisNote')).not.toMatch(/Polárka|Polárky/);
    expect(s('night.polarisNote')).toMatch(/pól/);
  });

  it('names Mizar A and Mizar B in the first view, and says what the pairs are', () => {
    expect(s('star.mizar0.a')).toBe('Mizar A');
    expect(s('star.mizar0.b')).toBe('Mizar B');
    expect(s('text.mizar0')).toMatch(/dvojhviezd/);
    expect(s('text.mizar0')).toContain('{pair}');
    expect(s('text.lyrae0')).toMatch(/dvojhviezd/);
    expect(s('text.lyrae0')).toMatch(/oveľa menš/);
    expect(s('text.lyrae0')).toMatch(/zväčšen/);
  });

  it('tells where north lies on the turned picture of the Pleiades', () => {
    expect(s('text.pleiades')).toContain('{turn}');
    expect(s('text.pleiades')).toMatch(/sever/);
    expect(s('text.pleiades')).toMatch(/hodinových ručičiek/);
    const sentence = regionSentence(regionView({ catalogue, region: 'pleiades' }), number);
    expect(sentence.tokens.turn).toBe('17');
  });

  it('has the sentences of the pairs fill in their gaps', () => {
    const mizar = regionSentence(regionView({ catalogue, region: 'mizar' }), number);
    expect(Number(mizar.tokens.pair)).toBeCloseTo(14.4, 0);
    const lyrae = regionSentence(regionView({ catalogue, region: 'lyrae' }), number);
    expect(Number(lyrae.tokens.first)).toBeGreaterThan(1.5);
    expect(Number(lyrae.tokens.second)).toBeGreaterThan(2);
  });
});

describe('the Slovak words of the chart', () => {
  it('has no label on the enlarged disc for the dark spot, and says once that the features are illustrations', () => {
    expect(strings['sim014.chart.spot']).toBeUndefined();
    expect(s('chart.composed')).toMatch(/ilustrácia/);
  });

  it('names the two pairs of epsilon Lyrae on the chart', () => {
    expect(s('chart.lyrae-ab')).toContain('ε¹ Lýry');
    expect(s('chart.lyrae-cd')).toContain('ε² Lýry');
    expect(s('chart.lyrae-ab')).toContain('{separation}');
  });

  it('labels the bar of the parallax and the bar of the diameter of Neptune', () => {
    expect(s('chart.parallaxBar')).toContain('{mas}');
    expect(s('chart.neptuneBar')).toContain('{diameter}');
    expect(s('chart.neptuneBar')).toMatch(/Neptún/);
  });
});

describe('the seas of the Moon are the schematic drawing of the page (owner, stage three)', () => {
  it('says that the seas are the own approved drawing of the page and not a map', () => {
    expect(s('explain.sea')).toMatch(/schematick/);
    expect(s('explain.sea')).toMatch(/nie je mapa|nie mapa|nie sú mapa/);
    expect(s('explain.sea')).not.toMatch(/zverejnen|stredov|priemer/);
  });

  it('no longer cites the gazetteer of planetary names as the source of the seas', () => {
    expect(strings['sim014.source.maria']).toBeUndefined();
    const main = readFileSync(join(ROOT, 'site/simulations/angles-on-the-sky/main.js'), 'utf8');
    expect(main).not.toMatch(/planetarynames/);
  });
});
