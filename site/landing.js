// The landing page: every string comes from a locale file.
import { createI18n } from './lib/i18n/i18n.js';

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('landing');
const t = i18n.t;

/** @param {string} selector @param {string} key */
function text(selector, key) {
  const node = document.querySelector(selector);
  if (node) node.textContent = t(key);
}

document.title = t('landing.title');
text('h1', 'landing.title');
text('[data-testid="sentence"]', 'landing.sentence');
text('[data-testid="link-sim001"]', 'landing.link.sim001');
text('[data-testid="link-sim002"]', 'landing.link.sim002');
