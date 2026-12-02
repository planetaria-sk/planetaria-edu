import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { createI18n } from '../../../site/lib/i18n/i18n.js';

afterEach(() => vi.restoreAllMocks());

function fakeFetch(files) {
  return vi.fn(async (url) => {
    const key = String(url);
    if (!(key in files)) return { ok: false, status: 404, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => files[key] };
  });
}

const BASE = 'http://host.test/sub/path/locales/';

describe('i18n: loading', () => {
  it('requests <base>/<lang>/<namespace>.json', async () => {
    const f = fakeFetch({ [`${BASE}sk/common.json`]: { a: 'x' } });
    const i = createI18n({ lang: 'sk', fetchFn: f, baseUrl: BASE });
    await i.load('common');
    expect(f).toHaveBeenCalledTimes(1);
    expect(String(f.mock.calls[0][0])).toBe(`${BASE}sk/common.json`);
  });

  it('the language selects the folder', async () => {
    const f = fakeFetch({ [`${BASE}en/common.json`]: { a: 'x' } });
    const i = createI18n({ lang: 'en', fetchFn: f, baseUrl: BASE });
    await i.load('common');
    expect(i.t('a')).toBe('x');
  });

  it('by default the base is site/locales resolved from the module URL, never root-absolute', async () => {
    const f = fakeFetch({});
    const i = createI18n({ fetchFn: f });
    await i.load('common').catch(() => {});
    const url = String(f.mock.calls[0][0]);
    expect(url).toMatch(/^[a-z][a-z0-9+.-]*:\/\//);
    expect(url).toMatch(/\/site\/locales\/sk\/common\.json$/);
  });

  it('a base URL can be passed per load, for a namespace stored elsewhere', async () => {
    const other = 'http://host.test/sub/path/tests/showcase/locales/';
    const f = fakeFetch({ [`${other}sk/showcase.json`]: { s: 'y' } });
    const i = createI18n({ fetchFn: f, baseUrl: BASE });
    await i.load('showcase', other);
    expect(i.t('s')).toBe('y');
  });

  it('several namespaces merge into one lookup', async () => {
    const f = fakeFetch({
      [`${BASE}sk/common.json`]: { a: 'A' },
      [`${BASE}sk/other.json`]: { b: 'B' },
    });
    const i = createI18n({ fetchFn: f, baseUrl: BASE });
    await i.load('common');
    await i.load('other');
    expect(i.t('a')).toBe('A');
    expect(i.t('b')).toBe('B');
  });

  it('a response that is not ok rejects with an error naming the URL and status', async () => {
    const i = createI18n({ fetchFn: fakeFetch({}), baseUrl: BASE });
    await expect(i.load('missing')).rejects.toThrow(/404.*missing\.json|missing\.json.*404/);
  });

  it('a network failure rejects instead of leaving a silent empty locale', async () => {
    const f = vi.fn(async () => {
      throw new TypeError('network down');
    });
    const i = createI18n({ fetchFn: f, baseUrl: BASE });
    await expect(i.load('common')).rejects.toThrow('network down');
  });
});

describe('i18n: t()', () => {
  async function loaded(data) {
    const i = createI18n({
      fetchFn: fakeFetch({ [`${BASE}sk/common.json`]: data }),
      baseUrl: BASE,
    });
    await i.load('common');
    return i;
  }

  it('returns the whole sentence for a key', async () => {
    const i = await loaded({ 'controls.play': 'Spustiť' });
    expect(i.t('controls.play')).toBe('Spustiť');
  });

  it('replaces {tokens}, every occurrence, with the given values', async () => {
    const i = await loaded({ s: '{n} z {total}, spolu {total}' });
    expect(i.t('s', { n: 2, total: 5 })).toBe('2 z 5, spolu 5');
  });

  it('replaces a token whose value is 0 or an empty string', async () => {
    const i = await loaded({ s: 'a{x}b{y}c' });
    expect(i.t('s', { x: 0, y: '' })).toBe('a0bc');
  });

  it('leaves a token with no value visible', async () => {
    const i = await loaded({ s: 'a {x} b' });
    expect(i.t('s', {})).toBe('a {x} b');
    expect(i.t('s')).toBe('a {x} b');
  });

  it('does not re-expand braces that arrive inside a token value', async () => {
    const i = await loaded({ s: '{x}' });
    expect(i.t('s', { x: '{y}', y: 'no' })).toBe('{y}');
  });

  it('a missing key returns the key itself', async () => {
    const i = await loaded({});
    expect(i.t('no.such.key')).toBe('no.such.key');
  });

  it('a missing key is reported once, as a console warning that names the key', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const i = await loaded({});
    i.t('no.such.key');
    i.t('no.such.key');
    i.t('another.key');
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[0][0])).toContain('no.such.key');
    expect(String(warn.mock.calls[1][0])).toContain('another.key');
  });

  it('before anything is loaded, every key is missing', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const i = createI18n({ fetchFn: fakeFetch({}), baseUrl: BASE });
    expect(i.t('controls.play')).toBe('controls.play');
  });
});

describe('i18n: Slovak locale files', () => {
  const files = {
    common: new URL('../../../site/locales/sk/common.json', import.meta.url),
    showcase: new URL('../../showcase/locales/sk/showcase.json', import.meta.url),
  };
  const load = (u) => JSON.parse(readFileSync(u, 'utf8'));

  it('common.json has the shared-kit keys', () => {
    const data = load(files.common);
    for (const key of [
      'controls.group',
      'controls.play',
      'controls.pause',
      'controls.resume',
      'controls.reset',
      'controls.scrub',
      'panel.noValue',
      'units.second',
      'units.secondPerSecond',
      'units.metre',
    ]) {
      expect(typeof data[key], key).toBe('string');
    }
  });

  it('showcase.json has the fixture keys', () => {
    const data = load(files.showcase);
    for (const key of [
      'showcase.title',
      'showcase.kind',
      'showcase.scale',
      'showcase.stage',
      'showcase.panelHeading',
      'showcase.slidersHeading',
      'panel.time',
      'panel.rate',
      'panel.steps',
      'panel.magnitude',
      'slider.rate',
      'slider.magnitude',
    ]) {
      expect(typeof data[key], key).toBe('string');
    }
  });

  it.each(Object.entries(files))(
    '%s: every value is a non-empty string without an em dash',
    (_n, u) => {
      for (const [key, value] of Object.entries(load(u))) {
        expect(typeof value, key).toBe('string');
        expect(value.trim().length, key).toBeGreaterThan(0);
        expect(value, key).not.toContain(String.fromCodePoint(0x2014));
      }
    },
  );

  it.each(Object.entries(files))(
    '%s: tokens are well-formed {name} and braces are balanced',
    (_n, u) => {
      for (const [key, value] of Object.entries(load(u))) {
        const stripped = value.replace(/\{[A-Za-z][A-Za-z0-9]*\}/g, '');
        expect(stripped, key).not.toMatch(/[{}]/);
      }
    },
  );
});
