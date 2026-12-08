import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// One term for the microwave background on the whole page (owner, round 7): "reliktné žiarenie",
// with "(kozmické mikrovlnné pozadie)" once, where the landmark is first explained.
const EM_DASH = String.fromCharCode(0x2014);
const locale = JSON.parse(
  readFileSync(new URL('../../../site/locales/sk/sim-022.json', import.meta.url), 'utf8'),
);

describe('SIM-022 the term for the microwave background', () => {
  const entries = Object.entries(locale);
  it('is "reliktné žiarenie" in the label, the further method, the picture and the cosmology', () => {
    expect(locale['sim022.object.cmb']).toBe('reliktné žiarenie');
    expect(locale['sim022.method.cmb']).toBe('Reliktné žiarenie');
    expect(locale['sim022.pictures.shows.cmb']).toContain('reliktného žiarenia');
    expect(locale['sim022.explain.cosmology']).toContain('reliktného žiarenia');
  });
  it('names the other term once, in the first explanation of the landmark', () => {
    const withOther = entries.filter(([, v]) => /mikrovln/i.test(v)).map(([k]) => k);
    expect(withOther).toEqual(['sim022.caption.cmb']);
    expect(locale['sim022.caption.cmb']).toMatch(
      /^Reliktné žiarenie \(kozmické mikrovlnné pozadie\)/,
    );
  });
  it('has no other form of the adjective', () => {
    expect(entries.filter(([, v]) => /relikt(ov|éý)/i.test(v) && !/reliktn/i.test(v))).toEqual([]);
    expect(entries.filter(([, v]) => /reliktov/i.test(v))).toEqual([]);
  });
});

describe('SIM-022 the sentences about the speed above c', () => {
  it('says relativity, with a simple dash and no em dash', () => {
    const note = locale['sim022.example.redshift.note'];
    expect(note).toContain(
      'Rýchlosť väčšia než c nie je v rozpore s teóriou relativity - rýchlosť vzniká rozpínaním priestoru, nie pohybom telesa priestorom (Davis a Lineweaver 2004).',
    );
    expect(note).not.toContain(EM_DASH);
  });
  it('words the two ratios as fixed text with the number from the formatter', () => {
    const text = locale['sim022.example.redshift.third'] + locale['sim022.example.redshift.double'];
    expect(locale['sim022.example.redshift.third']).toContain(
      'čo je tretina rýchlosti svetla ({ratio} c)',
    );
    expect(locale['sim022.example.redshift.double']).toContain(
      'čo je viac než dvojnásobok rýchlosti svetla ({ratio} c)',
    );
    expect(text).not.toContain(EM_DASH);
  });
});
