// The landing page: every string comes from a locale file.
import { createI18n } from './lib/i18n/i18n.js';
import { el } from './lib/ui/dom.js';
import { RESERVED_PAGES } from './lib/ui/reserved-list.js';

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('landing');
await i18n.load('reserved');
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
text('[data-testid="link-sim003"]', 'landing.link.sim003');
text('[data-testid="link-sim004"]', 'landing.link.sim004');
text('[data-testid="link-sim005"]', 'landing.link.sim005');
text('[data-testid="link-sim006"]', 'landing.link.sim006');
text('[data-testid="link-sim007"]', 'landing.link.sim007');
text('[data-testid="link-sim008"]', 'landing.link.sim008');
text('[data-testid="link-sim009"]', 'landing.link.sim009');
text('[data-testid="link-sim010"]', 'landing.link.sim010');
text('[data-testid="link-sim011"]', 'landing.link.sim011');
text('[data-testid="link-sim012"]', 'landing.link.sim012');
text('[data-testid="link-sim014"]', 'landing.link.sim014');
text('[data-testid="link-sim013"]', 'landing.link.sim013');
text('[data-testid="link-sim015"]', 'landing.link.sim015');
text('[data-testid="link-sim016"]', 'landing.link.sim016');
text('[data-testid="link-sim022"]', 'landing.link.sim022');
text('#group-published', 'landing.group.published');

// The group of the reserved pages is there only while a page is reserved.
if (RESERVED_PAGES.length > 0) {
  text('#group-reserved', 'landing.group.reserved');
  const list = /** @type {HTMLElement} */ (document.querySelector('[data-testid="list-reserved"]'));
  list.append(
    ...RESERVED_PAGES.map((page) =>
      el('li', {}, [el('a', { href: `simulations/${page.slug}/`, text: t(page.titleKey) })]),
    ),
  );
  for (const part of [document.querySelector('#group-reserved'), list]) {
    part?.removeAttribute('hidden');
  }
}
