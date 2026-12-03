// A reserved page: the permanent address of a simulation that is still in preparation. The page
// names itself on its <main>; everything else comes from the reserved list and the locale files.
import { createI18n } from '../i18n/i18n.js';
import { fitCanvas } from '../render/canvas.js';
import { drawStars, generateStars } from '../render/starfield.js';
import { el } from './dom.js';
import { createPlaybackButtons } from './playback.js';
import { RESERVED_PAGES } from './reserved-list.js';

const STAR_COUNT = 260;
/** The home page and the published simulations, relative to a page under site/simulations/. */
const LINKS = [
  { id: 'link-home', href: '../../', key: 'reserved.link.home' },
  { id: 'link-sim001', href: '../earth-mars-communication/', key: 'landing.link.sim001' },
  { id: 'link-sim002', href: '../hohmann-transfer/', key: 'landing.link.sim002' },
];

const main = /** @type {HTMLElement} */ (document.querySelector('main[data-reserved]'));
const page = RESERVED_PAGES.find((entry) => entry.slug === main.dataset.reserved);
if (!page) throw new Error(`no reserved page "${main.dataset.reserved}"`);
const { titleKey, descriptionKey, seed } = page;

const i18n = createI18n({ lang: document.documentElement.lang });
for (const namespace of ['common', 'landing', 'reserved']) await i18n.load(namespace);
const t = i18n.t;

const canvas = /** @type {HTMLCanvasElement} */ (
  el('canvas', { 'data-testid': 'stage', role: 'img', 'aria-label': t('reserved.stage') })
);
const notice = el('div', { class: 'notice', 'data-testid': 'notice' }, [
  el('h2', { text: t('reserved.notice.heading') }),
  el('p', { text: t('reserved.notice.text') }),
]);

const buttons = createPlaybackButtons({ t });
buttons.reset.disabled = true;
buttons.toggle.disabled = true;

const links = LINKS.map(({ id, href, key }) =>
  el('li', {}, [el('a', { 'data-testid': id, href, text: t(key) })]),
);

document.title = t(titleKey);
main.append(
  el('header', { class: 'sim-header' }, [
    el('h1', { 'data-region': 'title', text: t(titleKey) }),
    el('p', {
      'data-region': 'description',
      'data-testid': 'description',
      text: t(descriptionKey),
    }),
  ]),
  el('div', { class: 'sim-body' }, [
    el('div', { class: 'stage-box', 'data-region': 'stage' }, [canvas, notice]),
    el('div', { class: 'sim-side' }, [
      el(
        'div',
        {
          class: 'playback',
          'data-region': 'playback',
          role: 'group',
          'aria-label': t('controls.group'),
        },
        [buttons.element],
      ),
      el('nav', { 'data-region': 'links', 'aria-label': t('reserved.links') }, [
        el('ul', {}, links),
      ]),
    ]),
  ]),
);

/** The stage holds the star field and nothing else. */
function drawStage() {
  const { width, height } = canvas.getBoundingClientRect();
  const ctx = fitCanvas(canvas, { width, height, dpr: window.devicePixelRatio });
  drawStars(ctx, generateStars({ seed, count: STAR_COUNT, width, height }));
}

drawStage();
new ResizeObserver(drawStage).observe(canvas);
document.documentElement.dataset.ready = 'true';
