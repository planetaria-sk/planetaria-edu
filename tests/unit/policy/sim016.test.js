import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read, findEmDash } from '../_helpers/scan.js';
import { shownStrings } from '../../_shared/sentences.js';

const CROP = 'nasa-tess-first-light-crop';
const ORIGINAL = 'nasa-tess-first-light-strip';
const FILE = `site/assets/images/${CROP}.png`;
const CREDIT = 'NASA/MIT/TESS';
const PAGE = 'https://science.nasa.gov/svs/nasas-tess-releases-first-science-image/';
const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
const json = (path) => JSON.parse(text(path) || '{}');
const record = (id) => json(`assets/registry/${id}.json`);
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-016');
const s = (key) => strings()[`sim016.${key}`] ?? '';
const bytes = () =>
  existsSync(join(ROOT, FILE)) ? readFileSync(join(ROOT, FILE)) : Buffer.alloc(24);

describe('policy SIM-016: the image', () => {
  it.each([CROP, ORIGINAL])('%s has a record that the schema accepts', (id) => {
    const schema = json('assets/registry/asset-record.schema.json');
    const entry = record(id);
    for (const key of schema.required) expect(entry[key], key).toBeDefined();
    for (const key of Object.keys(entry)) expect(Object.keys(schema.properties)).toContain(key);
    for (const key of schema.properties.permissions.required) {
      expect(schema.$defs.permission.enum, key).toContain(entry.permissions?.[key]);
      expect(entry.permissions[key]).not.toBe('unknown');
    }
    expect(entry.id).toBe(id);
    expect(entry.attribution).toBe(CREDIT);
    expect(entry.licence).toEqual({
      name: 'NASA Images and Media Usage Guidelines',
      url: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
    });
    expect(entry.source_url).toBe(PAGE);
    expect(entry.verified).toEqual({ date: '2026-12-04', by: 'Planetaria.sk' });
    expect(text('assets/registry/README.md')).toContain(`\`${id}.json\``);
  });

  it('records the crop as an adaptation of the published original, with both checksums', () => {
    expect(record(CROP)).toMatchObject({
      class: 'third-party-adapted',
      derived_from: ORIGINAL,
      file: { path: FILE, tier: 'repository' },
      permissions: {
        educational: 'yes',
        localisation: 'yes',
        redistribution: 'yes',
        modification: 'with-conditions',
        animation: 'with-conditions',
        promotional: 'with-conditions',
      },
    });
    expect(record(CROP).restrictions ?? '').toMatch(/500 x 500 pixels.*x 2919, y 3140/);
    expect(record(ORIGINAL)).toMatchObject({
      class: 'third-party-authentic',
      file: {
        tier: 'fetched',
        sha256: 'e41d7634e6cb5595b432c4de6801c9610148ca2985001f5656cbc521a9a2555b',
      },
    });
  });

  it('is a square PNG of 500 pixels, under the size limit, with the recorded checksum', () => {
    const data = bytes();
    expect(data.subarray(1, 4).toString()).toBe('PNG');
    expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([500, 500]);
    expect(statSync(join(ROOT, FILE)).size).toBeLessThan(2 * 1024 * 1024);
    expect(createHash('sha256').update(data).digest('hex')).toBe(record(CROP).file?.sha256);
    // The window the owner chose (A32).
    expect(record(CROP).file?.sha256).toBe(
      'd5d327a97c83d45acbde150b769db8262b6baa88b151cfb78d4935aaf12af817',
    );
  });

  it('has replaced the earlier picture entirely (A28)', () => {
    for (const path of [
      'site/assets/images/nasa-tess-centaurus-crop.png',
      'assets/registry/nasa-tess-centaurus-crop.json',
      'assets/registry/nasa-tess-centaurus-field.json',
    ]) {
      expect(existsSync(join(ROOT, path)), path).toBe(false);
    }
    expect(text('assets/registry/README.md')).not.toContain('centaurus');
    for (const value of Object.values(strings())) expect(value).not.toMatch(/Kentaur|dve sekundy/);
  });

  it('cites the pages of this picture', () => {
    const facts = text('site/simulations/star-field-transits/facts.js');
    expect(facts).toContain(PAGE);
    expect(facts).toContain(
      'https://science.nasa.gov/missions/tess/first-light-tess-shares-first-science-image-in-hunt-to-find-new-worlds/',
    );
    expect(facts).not.toMatch(/tess-200000-stars|initial-test-image/);
    expect(facts).toContain("credit: 'NASA/MIT/TESS',");
  });
});

describe('policy SIM-016: strings', () => {
  it('says what the whole picture shows and when it was taken (A28)', () => {
    expect(s('image.caption')).toMatch(
      /prvej vedeckej snímky.*pás južnej oblohy.*všetkých štyroch kamier.*30\u00a0minút.*7\.\u00a0augusta 2018/,
    );
    expect(s('source.image')).toMatch(/TESS Releases First Science Image/);
    expect(s('source.release')).toMatch(/First Light! TESS Shares First Science Image/);
  });

  it('has the approved title and honesty statements', () => {
    expect(s('title')).toBe('Od hviezdneho poľa k exoplanéte');
    expect(s('kind')).toBe('Skutočná snímka s ilustráciou');
    // The periods are an illustration; only the depth is said to be enlarged (A37).
    expect(s('statement')).toBe(
      'Snímka je skutočná. Poklesy jasnosti, ich periódy, kolísanie jasnosti, erupcia aj svetelné krivky sú iba ilustrácia. Hĺbku poklesov sme nesmierne zväčšili. Hviezdy sme vybrali na ukážku a nič o nich netvrdíme.',
    );
    expect(s('depth')).toMatch(/veľká ako Jupiter.*asi o 1\u00a0%, menšia planéta ešte menej\.$/);
    // No source says what would be seen in a picture, so the page does not say it (A37).
    expect(s('depth')).not.toMatch(/vidno/);
    expect(s('timescale')).toMatch(/1\u00a0s = 20\u00a0dní.*Hĺbka aj trvanie.*zveličené/);
    expect(s('start')).toBe('Začať pozorovanie');
  });

  it('names the step after what it goes to, the next change of state (A19)', () => {
    expect(s('step')).toBe('Ďalšia zmena');
  });

  it('names the MIT page by the heading it shows (A38)', () => {
    expect(s('source.mission')).toBe('MIT: TESS Mission');
  });

  it('says that the picture is an enlarged cut of a larger one (A24)', () => {
    expect(s('magnified')).toBe('Snímka je zväčšený výrez z väčšej snímky.');
  });

  it('says beside the axis that the scatter is illustrative (A45)', () => {
    expect(s('axis.brightness')).toMatch(/pokles je zväčšený.*šum je ilustračný/);
  });

  it('tells each case in two or three sentences, for each state (A51)', () => {
    for (const group of ['plain', 'moon', 'variable']) {
      for (const status of ['one', 'candidate', 'repeated']) {
        const text = s(`case.${group}.${status}`);
        const sentences = text.match(/[^.]+\./g) ?? [];
        expect(sentences.join(''), `${group}.${status}`).toBe(text);
        expect(sentences.length, `${group}.${status}`).toBeGreaterThanOrEqual(2);
        expect(sentences.length, `${group}.${status}`).toBeLessThanOrEqual(3);
        // After one dip or two, the text says what is still missing.
        if (status !== 'repeated') expect(text).toMatch(/chýba|nestačí|nedá zistiť/);
        if (group === 'moon') expect(text).toMatch(/schodík.*mesiac/i);
        if (group === 'variable') expect(text).toMatch(/kolí[sš]/);
      }
    }
    expect(s('case.plain.repeated')).toMatch(/pravidelných odstupoch.*obežná doba/);
    expect(s('case.variable.repeated')).toMatch(/dva rytmy/);
  });

  it('says why the step of the moon stands now before, now after, and is sometimes missing (A63)', () => {
    for (const status of ['one', 'candidate', 'repeated']) {
      const text = s(`case.moon.${status}`);
      expect(text, status).toMatch(/ilustruje veľký mesiac, ktorý obieha planétu/);
      expect(text, status).toMatch(/zákryte.*nepridá nič/);
      // Every text names all the ways the step can look.
      expect(text, status).toMatch(/dlhší.*kratší/);
      if (status !== 'repeated') expect(text).toMatch(/chýba (dôkaz|tretí)/);
    }
    expect(s('case.moon.one')).toMatch(/zakaždým inak ďaleko pred ňou alebo za ňou/);
  });

  it('says on the candidate and the confirmed star what the moon can do, not what was seen (A66)', () => {
    for (const status of ['candidate', 'repeated']) {
      const text = s(`case.moon.${status}`);
      expect(text, status).toMatch(/Pri každom prechode je mesiac na inom mieste okolo planéty/);
      expect(text, status).toMatch(
        /môže stáť pred poklesom aj za ním, môže byť dlhší či kratší a môže aj chýbať/,
      );
      expect(text, status).not.toMatch(/bol |býva|niekedy|\braz\b/i);
    }
  });

  it('says of the rings that the shoulders illustrate them, for each state (A59)', () => {
    for (const status of ['one', 'candidate', 'repeated']) {
      const text = s(`case.rings.${status}`);
      const sentences = text.match(/[^.]+\./g) ?? [];
      expect(sentences.join(''), status).toBe(text);
      expect([2, 3]).toContain(sentences.length);
      expect(text).toMatch(/schodík.*ilustruj.*prstenc.*skôr ako planéta a ešte aj po nej/);
      if (status !== 'repeated') expect(text).toMatch(/chýba/);
      // "pred planétou" would read as a place, in front of the planet.
      expect(text).not.toMatch(/pred planétou/);
    }
  });

  it('says of the single dip both possibilities, and that one dip cannot tell them apart (A60)', () => {
    expect(s('case.year.one')).toMatch(
      /jednorazová udalosť, ktorá nebola prechodom.*planéty s veľmi dlhým rokom.*jedného poklesu.*nerozlíšime/,
    );
    // It never gets further, so there is nothing else to say of it.
    for (const status of ['candidate', 'repeated']) expect(s(`case.year.${status}`)).toBe('');
  });

  it('explains the eruption in one sentence, as an illustration and no dip (A61)', () => {
    const text = s('case.year.eruption');
    expect(text.match(/[^.]+\./g)).toEqual([text]);
    expect(text).toMatch(/zjasnenie.*ilustruje erupciu.*nie je to pokles.*stav hviezdy nemení/);
  });

  it('has moved the sentences on the moon and the variable star into the open rows (A50, A51)', () => {
    for (const key of ['row.moon', 'explain.moon', 'explain.variable']) expect(s(key)).toBe('');
  });

  it('explains repetition, the year, the size and the need to confirm', () => {
    expect(s('explain.cause')).toMatch(/pravidelných odstupoch/);
    expect(s('explain.year')).toMatch(/obežná doba planéty/);
    expect(s('explain.size')).toMatch(/aká veľká je planéta/);
    expect(s('explain.confirm')).toMatch(/kandidát.*neoveria/);
  });

  it('names the three states, and says what the third does not confirm (A17, A18)', () => {
    expect(s('state.one')).toBe('jeden pokles, nepotvrdené');
    expect(s('state.candidate')).toBe('kandidát');
    expect(s('state.repeated')).toBe('opakovanie potvrdené');
    expect(s('aria.starState')).toBe('Hviezda {number}: {state}');
    expect(s('library.heading')).toBe('Katalóg hviezd s možnými exoplanétami');
    expect(s('library.waiting')).toBe('Svetelná krivka');
    expect(s('explain.repeat')).toBe(
      'Tri pravidelné poklesy potvrdia, že sa signál opakuje. Že ho spôsobuje planéta, musia astronómovia ešte overiť ďalšími pozorovaniami.',
    );
    expect(s('explain.confirm')).toMatch(/opakujúci sa signál ostáva iba kandidátom/);
  });

  it('states the cited figures', () => {
    expect(s('facts.field')).toMatch(/24 × 90 stupňov.*27\u00a0dní/);
    expect(s('facts.candidates')).toMatch(/tisíce kandidátov/);
    expect(s('facts.checked')).toMatch(/999 kandidátov.*144/);
    // The run is not offered as one of the strips of TESS (A15).
    expect(s('facts.run')).toMatch(/400\u00a0dní.*ilustračné.*nie.*27\u00a0dní/);
  });

  it('keeps the credit with the crop named', () => {
    expect(s('image.credit')).toBe('Zdroj: {credit}. Upravené: výrez.');
  });

  it('holds no em dash and claims no machine learning', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(30);
    for (const [key, value] of Object.entries(strings())) {
      expect(findEmDash(value), key).toEqual([]);
      expect(value, key).not.toMatch(/strojové učenie|umelá inteligencia/i);
    }
  });
});

describe('policy SIM-016: the colours of the states', () => {
  /** The value of a custom property of a stylesheet. */
  const colour = (path, name) =>
    new RegExp(`${name}:\\s*(#[0-9a-f]{6})\\b`).exec(text(path))?.[1] ?? null;
  const page = (name) => colour('site/simulations/star-field-transits/page.css', name);
  const base = (name) => colour('site/lib/ui/base.css', name);
  const light = (hex) =>
    [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
      .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => {
    const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
    return (high + 0.05) / (low + 0.05);
  };

  it.each(['one', 'candidate', 'repeated'])(
    'the colour of the state %s stands out from its white symbol and from the dark grounds',
    (status) => {
      const ground = page(`--star-${status}`);
      expect(ground).not.toBeNull();
      for (const other of [page('--star-symbol'), base('--color-surface'), base('--color-stage')]) {
        // The least contrast of a graphical object against what it lies on (WCAG 2.1, 1.4.11).
        expect(contrast(ground, other), other).toBeGreaterThanOrEqual(3);
      }
    },
  );
});

describe('policy SIM-016: the page', () => {
  const main = () => text('site/simulations/star-field-transits/main.js');

  it('searches the picture with the shared detection and the values of this picture', () => {
    expect(main()).toContain("from '../../lib/core/find-objects.js'");
    expect(main()).toMatch(/findObjects\([^;]*STAR_DETECTION/);
  });

  it('types no position of a star', () => {
    expect(main()).not.toBe('');
    for (const name of ['main.js', 'facts.js']) {
      const source = text(`site/simulations/star-field-transits/${name}`);
      expect(source, name).not.toBe('');
      expect(source, name).not.toMatch(/(?<![\w.])[xy]:\s*\d/);
    }
  });

  it('is linked from the home page under its title', () => {
    expect(json('site/locales/sk/landing.json')['landing.link.sim016']).toBe(s('title'));
  });
});
