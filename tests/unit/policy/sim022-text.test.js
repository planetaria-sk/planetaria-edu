// SIM-022: no Slovak text typed in code, no number typed in a sentence (audit of round 7).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sentenceValues } from '../../../site/simulations/cosmic-distance-ladder/sentence-values.js';

const file = (path) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const locale = JSON.parse(file('site/locales/sk/sim-022.json'));
const plain = (value, decimals) => value.toFixed(decimals);

describe('SIM-022 text outside the locale file', () => {
  it('takes the unit of a time in years from the locale file', () => {
    expect(file('site/simulations/cosmic-distance-ladder/main.js')).not.toMatch(
      /mld\.|mil\. rokov/,
    );
    expect(locale['sim022.time.years.G']).toBe('{value} mld. rokov');
    expect(locale['sim022.time.years.M']).toBe('{value} mil. rokov');
  });
  it('writes the redshift of the supernova of 1997 through the formatter', () => {
    expect(locale['sim022.caption.sn1997ff']).not.toMatch(/\d/);
    expect(locale['sim022.caption.sn1997ff']).toContain('{z}');
    expect(sentenceValues(plain)['sim022.caption.sn1997ff']).toEqual({ z: '1.7' });
  });
  it('reads the redshifts and the distance of the Moon in the sentences from the data', () => {
    const values = sentenceValues(plain);
    expect(values['sim022.caption.sn1997cj'].z).toBe('0.50');
    expect(values['sim022.caption.moon'].axis).toBe('0.3844');
  });
});

describe('SIM-022 the end of the ladder', () => {
  it('says that the size of the edge depends on H0', () => {
    expect(locale['sim022.ladder.edge.value']).toMatch(/H₀/);
  });
});
