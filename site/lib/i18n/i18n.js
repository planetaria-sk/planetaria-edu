/**
 * Localisation loader.
 *
 * Loads `<base>/<lang>/<namespace>.json`, a flat object of whole sentences with `{token}`
 * placeholders. The default base is `site/locales/`, resolved from this module's own URL, so
 * it works from any page depth and under any repository subpath: no root-absolute URL is built.
 *
 * Numbers are not localised here: they arrive as tokens, written by `core/format.js` in the
 * format the visitor has set.
 * Sentences are never assembled from fragments in code (docs/standards/i18n.md).
 */

const DEFAULT_BASE = new URL('../../locales/', import.meta.url);

/**
 * @typedef {object} I18n
 * @property {(namespace: string, baseUrl?: string | URL) => Promise<void>} load
 * @property {(key: string, tokens?: Record<string, string | number>) => string} t
 */

/**
 * @param {{
 *   lang?: string,
 *   baseUrl?: string | URL,
 *   fetchFn?: (url: string | URL) => Promise<{ ok: boolean, status: number, json: () => Promise<any> }>,
 * }} [options]
 * @returns {I18n}
 */
export function createI18n({
  lang = 'sk',
  baseUrl = DEFAULT_BASE,
  fetchFn = globalThis.fetch,
} = {}) {
  /** @type {Map<string, string>} */
  const strings = new Map();
  /** @type {Set<string>} */
  const reported = new Set();

  return {
    async load(namespace, base = baseUrl) {
      const root = String(base).endsWith('/') ? String(base) : `${String(base)}/`;
      const url = `${root}${lang}/${namespace}.json`;
      const response = await fetchFn(url);
      if (!response.ok) throw new Error(`cannot load locale file ${url}: HTTP ${response.status}`);
      const data = await response.json();
      for (const [key, value] of Object.entries(data)) strings.set(key, value);
    },

    t(key, tokens = {}) {
      const sentence = strings.get(key);
      if (sentence === undefined) {
        if (!reported.has(key)) {
          reported.add(key);
          console.warn(`i18n: missing key "${key}" for language "${lang}"`);
        }
        return key;
      }
      return sentence.replace(/\{([A-Za-z][A-Za-z0-9]*)\}/g, (whole, name) =>
        Object.hasOwn(tokens, name) ? String(tokens[name]) : whole,
      );
    },
  };
}
