import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT,
  listFiles,
  read,
  findEmDash,
  findNondeterminism,
  findRootAbsoluteUrls,
} from '../_helpers/scan.js';
import { shownStrings } from '../../_shared/sentences.js';

const text = (path) => (existsSync(join(ROOT, path)) ? read(join(ROOT, path)) : '');
// As the page says them with nothing stored (chore c9): the values filled in.
const strings = () => shownStrings('sim-013');
const s = (key) => strings()[`sim013.${key}`] ?? '';
const PAGE = 'site/simulations/stellar-parallax';

describe('policy SIM-013: page', () => {
  it('reads no wall clock, uses relative URLs and writes no canvas text', () => {
    const files = existsSync(join(ROOT, PAGE))
      ? listFiles(join(ROOT, PAGE), ['.js', '.html', '.css'])
      : [];
    expect(files.length).toBeGreaterThanOrEqual(3);
    for (const f of files) {
      expect(findNondeterminism(read(f)), f).toEqual([]);
      expect(findRootAbsoluteUrls(read(f)), f).toEqual([]);
      expect(read(f), f).not.toMatch(/\b(fillText|strokeText)\b/);
    }
  });

  it('is off the reserved list and has its own star field', () => {
    expect(text('site/lib/ui/reserved-list.js')).not.toContain("page('stellar-parallax'");
    expect(text(`${PAGE}/main.js`)).toContain('STAR_SEED = 20261218');
  });

  it('the home page links it among the simulations', () => {
    expect(text('site/index.html')).toContain('href="simulations/stellar-parallax/"');
    expect(JSON.parse(text('site/locales/sk/landing.json'))['landing.link.sim013']).toBe(
      'Paralaxa hviezd',
    );
  });

  it('the README preview lists the page, from the root and under a subpath', () => {
    const readme = text('README.md');
    expect(readme).toContain('http://127.0.0.1:4173/site/simulations/stellar-parallax/');
    expect(readme).toContain('http://127.0.0.1:4174/sub/path/site/simulations/stellar-parallax/');
  });
});

// The wording is a draft for the owner's copy pass; these are the facts it binds.
describe('policy SIM-013: facts the strings must contain', () => {
  it('is titled as approved', () => {
    expect(s('title')).toBe('Paralaxa hviezd');
  });

  it('kind: a scientific simulation, the background stars an illustration', () => {
    expect(s('kind')).toMatch(/[Vv]edecká simulácia/);
    expect(s('kind')).toMatch(/vypočítan/);
    expect(s('kind')).toMatch(/ilustrácia/);
  });

  it('scale: the star far nearer, the angles far larger, one comparison (SIM-013.8)', () => {
    expect(s('scale')).toMatch(/Nie je v mierke/);
    expect(s('scale')).toMatch(/oveľa bližšie/);
    expect(s('scale')).toMatch(/uhly.*oveľa väčšie/);
    expect(s('scale')).toContain('1\u00a0cm');
    expect(s('scale')).toContain('{distance}');
  });

  it('assumptions: a circular orbit of 1 au and no proper motion', () => {
    expect(s('assumptions')).toMatch(/kružnic/);
    expect(s('assumptions')).toContain('1\u00a0au');
    expect(s('assumptions')).toMatch(/[Vv]lastný pohyb/);
  });

  it('history: Bessel, 1838, 61 Cygni, and why not earlier (SIM-013.11)', () => {
    for (const fact of ['Bessel', '1838', '61 Cygni', '0.314″', '0.286″']) {
      expect(s('explain.history')).toContain(fact);
    }
    expect(s('explain.history')).toMatch(/prístroj/);
  });

  it('the parsec is defined by parallax', () => {
    expect(s('explain.parsec')).toMatch(/[Pp]arsek/);
    expect(s('explain.parsec')).toContain('648\u202f000');
    expect(s('explain.parsec')).toContain('{ly}');
  });

  it('what a limit means, and each figure it rests on (SIM-013.14)', () => {
    expect(s('explain.limit')).toMatch(/desatin/);
    for (const figure of ['1.14\u00a0mas', '0.97\u00a0mas', '0.045\u00a0mas', '0.03\u00a0mas']) {
      expect(s('explain.limit')).toContain(figure);
    }
    expect(s('explain.limit')).toContain('0.49\u00a0mas');
    expect(s('explain.limit')).toMatch(/väčšiu neistotu/);
  });

  it('words the link to the page in preparation as such (SIM-013.12)', () => {
    expect(s('angles.link')).toBe('Uhly na oblohe (pripravujeme)');
    expect(s('angles.lead')).toMatch(/vysvetlí/);
  });

  it('says 2p only of positions chosen for it', () => {
    expect(s('explain.geometry')).toMatch(/3\. a 9\. mesiac/);
    expect(s('panel.shift')).toMatch(/Najväčší posun/);
  });

  it('speaks of the data of Hipparcos, which measures no more, and of the scanning of Hubble', () => {
    expect(s('explain.reach')).toMatch(/údaje družice Hipparcos/);
    expect(s('explain.reach')).toMatch(/skenovan/);
    expect(s('panel.limit')).toBe('Dosah prístroja');
  });

  it('says that the second star shares the direction of the first', () => {
    expect(s('legend.sky')).toMatch(/Druhá hviezda.*tom istom smere/);
  });

  it('keeps the hedge of the source of the history', () => {
    expect(s('explain.history')).toMatch(/všeobecne/);
  });

  it('how far today, and that radio networks are more precise', () => {
    for (const token of ['{ground}', '{hipparcos}', '{hubble}', '{gaia}']) {
      expect(s('explain.reach')).toContain(token);
    }
    expect(s('explain.reach')).toMatch(/rádiotele/);
    expect(s('instrument.ground')).toMatch(/Zem/);
    expect(s('instrumentName.ground')).toMatch(/optick/);
  });

  it('the uncertainty and the verdict in words', () => {
    expect(s('uncertainty.drawn')).toMatch(/^Kruh:.*mierke/);
    expect(s('uncertainty.hidden')).toMatch(/menšia ako značka hviezdy/);
    expect(s('verdict.yes')).toBe('dá sa zmerať');
    expect(s('verdict.no')).toBe('nedá sa zmerať');
  });

  it('the time scale and the magnification are stated', () => {
    expect(s('timescale')).toContain('{seconds}\u00a0s');
    expect(s('magnification')).toContain('{factor}×');
  });

  it('no em dash', () => {
    expect(Object.keys(strings()).length).toBeGreaterThan(60);
    expect(findEmDash(JSON.stringify(strings()))).toEqual([]);
  });
});

describe('policy SIM-013: model page', () => {
  const page = () => text('docs/models/stellar-parallax.md');

  it('is complete, has no em dash and is indexed', () => {
    for (const heading of [
      'Equations',
      'Assumptions',
      'Drawing',
      'Validity',
      'Limitations',
      'References',
      'Validation',
      'Slovak terminology',
    ]) {
      expect(page(), heading).toMatch(new RegExp(`^## .*${heading}`, 'm'));
    }
    expect(findEmDash(page())).toEqual([]);
    expect(text('docs/models/README.md')).toContain('stellar-parallax.md');
  });

  it('quotes the sentence behind every limit', () => {
    for (const quoted of [
      'The mean error on the parallax for the CTIOPI sample is 1.14 mas.',
      'Median σπ 0.97 mas',
      'mean precision of 45 microarcseconds',
      'The median uncertainty in parallax and annual proper motion is 0.02-0.03 mas',
    ]) {
      expect(page()).toContain(quoted);
    }
  });

  it('cites what was opened, with tolerances and their reasons', () => {
    expect(page()).toMatch(/\| Tolerance \| Reason \|/);
    for (const cited of [
      '2026-12-05',
      '1706.00709',
      '1997A%26A...323L..49P',
      '1801.01120',
      '2012.03380',
      '1312.2871',
      '2009.11913',
      '1510.06262',
      'I/355/gaiadr3',
      'I/239/hip_main',
      'astro_par.html',
      'approx_pos.html',
    ]) {
      expect(page()).toContain(cited);
    }
  });
});
