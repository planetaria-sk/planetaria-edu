// SIM-006, Supernova Refsdal: an illustration beside the cited facts of the real event. Wires
// the scene, the renderer and the interface kit. Every user-facing string comes from a locale
// file.
import {
  ARRIVAL_ORDER,
  PATHS,
  createSceneClock,
  createSession,
  frameState,
  sceneState,
} from '../../lib/core/refsdal-scene.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  drawSideView,
  drawTelescopeView,
  sideLayout,
  telescopeLayout,
} from '../../lib/render/refsdal-scene.js';
import { generateStars } from '../../lib/render/starfield.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { FACTS, IMAGE, OPENED, SOURCES, VALUES } from './facts.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

const STAR_SEED = 20261207;
const TELESCOPE_SEED = 20261214;
const STAR_COUNT = 150;
/** How finely the scrub slider moves along the animation. */
const SCRUB_STEP = 0.001;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-006');
const t = i18n.t;

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

document.title = t('sim006.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-region="statement"]', 'statement'],
  ['#caption-side', 'view.side'],
  ['#caption-telescope', 'view.telescope'],
  ['[data-testid="step"]', 'step'],
  ['#facts-heading', 'facts.heading'],
  ['#image-heading', 'image.heading'],
  ['#image-caption', 'image.caption'],
  ['[data-testid="image-page"]', 'image.link'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-bend', 'explain.bend'],
  ['#explain-delay', 'explain.delay'],
  ['#explain-clock', 'explain.clock'],
  ['#explain-left-out', 'explain.leftOut'],
]) {
  setText(selector, t(`sim006.${key}`));
}
byTestId('stage').setAttribute('aria-label', t('sim006.aria.side'));
byTestId('stage-telescope').setAttribute('aria-label', t('sim006.aria.telescope'));
for (const name of [
  'supernova',
  'source',
  'cluster',
  'galaxy',
  'earth',
  'zone',
  'light',
  'lens',
  'arcs',
  'fifth',
]) {
  byTestId(`label-${name}`).textContent = t(`sim006.label.${name}`);
}

// ---- The real event: cited facts, the authentic image, the sources ----
const tokens = {
  found: { date: formatDate(VALUES.found, t) },
  earlier: { from: String(VALUES.earlier.from), to: String(VALUES.earlier.to) },
  fifth: { date: formatDate(VALUES.fifth, t) },
  delay: {
    days: formatNumber(VALUES.delayDays, 0),
    error: formatNumber(VALUES.delayErrorDays, 0),
  },
};
const number = (/** @type {string} */ id) => SOURCES.findIndex((source) => source.id === id) + 1;

find('#facts').append(
  ...FACTS.map((fact) => {
    const refs = fact.sources.flatMap((id, i) => [
      ...(i ? [','] : []),
      el('a', { href: `#source-${id}`, text: String(number(id)) }),
    ]);
    const given = /** @type {Record<string, Record<string, string>>} */ (tokens)[fact.id];
    return el('li', { 'data-fact': fact.id }, [
      el('span', { class: 'fact-text', text: t(`sim006.facts.${fact.id}`, given) }),
      el('span', { class: 'refs' }, refs),
    ]);
  }),
);

const image = find('#image');
image.alt = t('sim006.image.alt');
image.src = IMAGE.file;
find('.credit').append(
  el('span', { text: t('sim006.image.credit', { credit: IMAGE.credit }) }),
  ' ',
  el('a', { href: IMAGE.licence, rel: 'license', text: t('sim006.image.licence') }),
);
byTestId('image-page').href = IMAGE.page;

setText('#sources-heading', t('sim006.sources.heading', { date: formatDate(OPENED, t) }));
find('#sources').append(
  ...SOURCES.map(({ id, url }) =>
    el('li', { id: `source-${id}` }, [el('a', { href: url, text: t(`sim006.source.${id}`) })]),
  ),
);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSceneClock();
const session = createSession({ clock });

/** @param {string} phase */
const phaseText = (phase) => t(`sim006.status.${phase}`);

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

const playback = createPlaybackControls({
  numberFormat,
  clock,
  t,
  onReset: () => {
    labels.reset();
    session.reset();
  },
  scrubStep: SCRUB_STEP,
  scrubLabelKey: 'sim006.scrub',
  // The animation has no time of its own to show: the readout says what has happened.
  formatScrub: (progress) => phaseText(sceneState(progress).phase),
});
find('#playback').append(playback.element);
// The readout is the one status of the page, and a change of it is announced.
byTestId('scrub-readout').setAttribute('aria-live', 'polite');

// With reduced motion nothing runs: play stays disabled and a button steps between arrivals.
const step = byTestId('step');
const toggle = byTestId('play-toggle');
step.hidden = !reducedMotion;
step.addEventListener('click', () => session.step());
function holdStill() {
  if (reducedMotion) toggle.disabled = true;
  step.disabled = clock.finished;
}

// ---- Picture ----
const sideCanvas = byTestId('stage');
const telescopeCanvas = byTestId('stage-telescope');
let current = session.getState();

/** @param {HTMLCanvasElement} canvas @param {number} seed */
function createStage(canvas, seed) {
  let size = { width: 0, height: 0 };
  /** @type {import('../../lib/render/starfield.js').Star[]} */
  let stars = [];
  return {
    size: () => size,
    /** @param {typeof drawSideView} draw */
    draw(draw) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width !== size.width || rect.height !== size.height) {
        size = { width: rect.width, height: rect.height };
        stars = generateStars({ seed, count: STAR_COUNT, ...size });
      }
      draw(fitCanvas(canvas, { ...size, dpr: window.devicePixelRatio }), current, size, stars);
    },
  };
}
const side = createStage(sideCanvas, STAR_SEED);
const telescope = createStage(telescopeCanvas, TELESCOPE_SEED);

const layout = (state = current) => ({
  side: sideLayout(state, side.size()),
  telescope: telescopeLayout(state, telescope.size()),
});

/**
 * Puts the top of a label at a height, centred on or starting at a place, inside its stage.
 * @param {string} name
 * @param {{ width: number, height: number }} size Of the stage.
 * @param {number} x
 * @param {number} y
 * @param {number} [anchor] Share of the label's width that lies left of x.
 */
function putLabel(name, size, x, y, anchor = 0.5) {
  const label = byTestId(`label-${name}`);
  const left = Math.min(
    Math.max(x - anchor * label.offsetWidth, 2),
    size.width - label.offsetWidth - 2,
  );
  const top = Math.min(Math.max(y, 2), size.height - label.offsetHeight - 2);
  label.style.transform = `translate(${left}px, ${top}px)`;
}

function placeLabels() {
  const { side: s, telescope: v } = layout();
  const a = side.size();
  const line = byTestId('label-earth').offsetHeight;
  putLabel('supernova', a, s.source.x, s.source.y - s.source.radius - line);
  putLabel('source', a, s.source.x, s.source.y + s.source.radius);
  putLabel('galaxy', a, s.galaxy.x + s.galaxy.radius + 4, s.galaxy.y - line / 2, 0);
  // Inside the zone, just below the lowest galaxy of the cluster.
  const lowest = Math.max(...s.members.map((m) => m.y + m.radius));
  putLabel('cluster', a, s.cluster.x, lowest + 1);
  putLabel('earth', a, s.earth.x, s.earth.y + s.earth.radius + 4);
  // Outside the zone, under its edge.
  putLabel('zone', a, s.zone.x, s.zone.y + s.zone.radius + 5);

  const b = telescope.size();
  const second = v.hosts[1]; // the image of the host galaxy that gets the fifth image
  putLabel('light', b, v.clusterLight.x, v.clusterLight.y - v.clusterLight.radius * 0.45 - line);
  putLabel('lens', b, v.lens.x, v.hosts[0].y + v.hosts[0].radius);
  putLabel('arcs', b, second.x, second.y + second.radius);
  putLabel('fifth', b, second.x, second.y - second.radius - line);
}

function drawStage() {
  side.draw(drawSideView);
  telescope.draw(drawTelescopeView);
  placeLabels();
}

/** @param {typeof current} state */
function show(state) {
  current = state;
  byTestId('label-fifth').hidden = !state.images.find((i) => i.id === 'e')?.visible;
  holdStill();
  drawStage();
}

session.subscribe(() => show(session.getState()));
show(current);
const observer = new ResizeObserver(drawStage);
observer.observe(sideCanvas);
observer.observe(telescopeCanvas);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim006: {
    clock,
    session,
    layout,
    order: ARRIVAL_ORDER,
    arrivals: ARRIVAL_ORDER.map((id) => PATHS.find((p) => p.id === id)?.arrival),
    /**
     * Shows video frame n, independently of the live clock and of the label switch: labels are
     * shown unless the parameters say otherwise.
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      const state = frameState(parameters, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
