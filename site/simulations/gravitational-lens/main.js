// SIM-008, the gravitational lens: wires the state, the two views and the interface kit. Every
// user-facing string comes from a locale file.
import {
  PRESETS,
  PRESET_IDS,
  SOURCE_RADIUS,
  SWEEP_DURATION,
  createSession,
  createSimulationClock,
  frameState,
  offsetAt,
} from '../../lib/core/lens-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { PARSEC, SOLAR_RADIUS, SUN_GM } from '../../lib/physics/constants.js';
import { grazingDeflection } from '../../lib/physics/point-lens.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  SIDE_LABELS,
  SKY_LABELS,
  drawSide,
  drawSky,
  exaggeration,
  sideLabels,
  sideLayout,
  skyLabels,
  skyLayout,
} from '../../lib/render/lens-scene.js';
import { generateStars } from '../../lib/render/starfield.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber, formatQuantity } = pageNumbers();

const STAR_SEED = 20261209;
/** The sky of the observer's view is another one. */
const SKY_SEED = STAR_SEED + 100;
const STAR_COUNT = 160;
const ARCSEC = Math.PI / 648000;
const KILOPARSEC = 1000 * PARSEC;
const MEGAPARSEC = 1e6 * PARSEC;
const TRILLION = 1e12;
const SCRUB_STEP = 0.05;

/** The sources the page names, in the order it lists them. */
const SOURCES = [
  ['narayan', 'https://arxiv.org/abs/astro-ph/9606001'],
  ['will', 'https://arxiv.org/abs/1403.7377'],
  ['gaudi', 'https://arxiv.org/abs/1002.0332'],
  ['bettinelli', 'https://arxiv.org/abs/1605.03938'],
  ['limousin', 'https://arxiv.org/abs/astro-ph/0612165'],
  ['coe', 'https://arxiv.org/abs/1005.0398'],
  ['hogg', 'https://arxiv.org/abs/astro-ph/9905116'],
];

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-008');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

/** How many decimals an angle of a preset is shown with: three figures of its Einstein radius. */
const decimalsOf = (/** @type {keyof typeof PRESETS} */ preset) =>
  Math.max(0, 2 - Math.floor(Math.log10(PRESETS[preset].einstein / ARCSEC)));
const arcseconds = (/** @type {number} */ angle, /** @type {number} */ decimals) =>
  `${formatNumber(angle / ARCSEC, decimals)}″`;
/** A number rounded to two figures. */
const roughly = (/** @type {number} */ value) => {
  const power = 10 ** (Math.floor(Math.log10(value)) - 1);
  return formatNumber(Math.round(value / power) * power, 0);
};

/** @param {keyof typeof PRESETS} preset @param {number} mass Solar masses. */
const massText = (preset, mass) =>
  preset === 'star'
    ? formatQuantity(mass, 3, t('sim008.unit.solar'))
    : formatQuantity(mass / TRILLION, preset === 'galaxy' ? 2 : 0, t('sim008.unit.trillion'));
/** @param {keyof typeof PRESETS} preset @param {number} distance m */
const distanceText = (preset, distance) =>
  preset === 'star'
    ? formatQuantity(distance / KILOPARSEC, 2, t('sim008.unit.kpc'))
    : formatQuantity(distance / MEGAPARSEC, 0, t('sim008.unit.mpc'));

const scaleText = (/** @type {keyof typeof PRESETS} */ preset) =>
  t('sim008.scale', { factor: roughly(exaggeration(preset)) });
const assumptionsText = (/** @type {keyof typeof PRESETS} */ preset) =>
  t('sim008.assumptions', {
    radius: formatNumber((SOURCE_RADIUS * PRESETS[preset].einstein) / ARCSEC, decimalsOf(preset)),
  });

document.title = t('sim008.title');
// The star has the longest numbers: its sentences keep their room for the others.
find('[data-region="scale"]').dataset.reserve = scaleText('star');
find('[data-region="assumptions"]').dataset.reserve = assumptionsText('star');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#side-heading', 'view.side'],
  ['#sky-heading', 'view.sky'],
  ['#side-legend', 'legend'],
  ['#undeflected-label', 'undeflected'],
  ['#drag-hint', 'drag'],
  ['#real', 'real'],
  ['[data-testid="note-star"]', 'note.star'],
  ['[data-testid="note-galaxy"]', 'note.galaxy'],
  ['[data-testid="note-cluster"]', 'note.cluster'],
  ['[data-testid="step"]', 'step'],
  ['#presets-heading', 'presets'],
  ['#panel-heading', 'panel.heading'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-idea', 'explain.idea'],
  ['#explain-ring', 'explain.ring'],
  ['#explain-brightening', 'explain.brightening'],
  ['#explain-model', 'explain.model'],
  ['#explain-distances', 'explain.distances'],
  ['#refsdal-lead', 'refsdal.lead'],
  ['[data-testid="link-refsdal"]', 'refsdal.link'],
  ['#sources-heading', 'sources'],
]) {
  setText(selector, t(`sim008.${key}`));
}
setText(
  '#explain-sun',
  t('sim008.explain.sun', {
    sun: formatNumber(grazingDeflection(SUN_GM, SOLAR_RADIUS) / ARCSEC, 2),
  }),
);
setText(
  '[data-region="timescale"]',
  t('sim008.timescale', { seconds: formatNumber(SWEEP_DURATION, 0) }),
);
find('#sources').append(
  ...SOURCES.map(([id, href]) =>
    el('li', {}, [el('a', { class: 'muted', href, text: t(`sim008.source.${id}`) })]),
  ),
);
byTestId('stage').setAttribute('aria-label', t('sim008.stage.side'));
byTestId('sky').setAttribute('aria-label', t('sim008.stage.sky'));
for (const name of SIDE_LABELS)
  byTestId(`label-side-${name}`).textContent = t(`sim008.label.side.${name}`);
for (const name of SKY_LABELS) {
  if (name !== 'scale') byTestId(`label-sky-${name}`).textContent = t(`sim008.label.sky.${name}`);
}

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });
let current = session.getState();

const buttons = PRESET_IDS.map((preset) => {
  const button = el('button', {
    type: 'button',
    class: 'preset',
    'data-testid': `preset-${preset}`,
    text: t(`sim008.preset.${preset}`),
  });
  button.addEventListener('click', () => session.choose(preset));
  return { preset, button };
});
find('.preset-grid').append(...buttons.map(({ button }) => button));

const mass = createLabeledSlider({
  numberFormat,
  id: 'mass',
  testId: 'mass',
  labelKey: 'sim008.mass',
  // A factor of four either way, evenly in the logarithm of the mass.
  min: -1,
  max: 1,
  step: 0.05,
  position: 0,
  decimals: 2,
  readoutWidth: 16,
  toValue: (position) => 4 ** position,
  format: (factor) => {
    const { preset } = session.getState();
    return massText(preset, factor * PRESETS[preset].mass);
  },
  onInput: (factor) => session.setMass(factor),
  t,
});
find('#mass-control').append(mass.element);

const textRow = (/** @type {string} */ key, /** @type {string[]} */ reserve) => ({
  key,
  labelKey: `sim008.panel.${key}`,
  type: /** @type {const} */ ('text'),
  reserve,
});
const DISTANCES = [
  distanceText('galaxy', 8888 * MEGAPARSEC),
  distanceText('star', 8.88 * KILOPARSEC),
];
const ANGLES = [`−${formatNumber(0, 6)}″`, `−${formatNumber(888.8, 1)}″`];
const MASSES = [massText('star', 0.888), massText('galaxy', 8.88e12), massText('cluster', 888e12)];
const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    textRow('mass', MASSES),
    textRow('dl', DISTANCES),
    textRow('ds', DISTANCES),
    textRow('dls', DISTANCES),
    textRow('einstein', ANGLES),
    {
      key: 'offset',
      labelKey: 'sim008.panel.offset',
      unitKey: 'sim008.unit.einstein',
      decimals: 2,
    },
    textRow('upper', ANGLES),
    textRow('lower', ANGLES),
    {
      key: 'brightening',
      labelKey: 'sim008.panel.brightening',
      unitKey: 'sim008.unit.times',
      decimals: 2,
    },
  ],
});
find('#panel').append(panel.element);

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
  scrubLabelKey: 'sim008.scrub',
  // The position of the source: its angle from the lens.
  formatScrub: (time) => {
    const { preset } = session.getState();
    return arcseconds(offsetAt(time) * PRESETS[preset].einstein, decimalsOf(preset));
  },
  // A hand on the slider stops the sweep.
  onSeek: (time) => session.setOffset(offsetAt(time)),
});
find('#playback').append(playback.element);

const step = byTestId('step');
step.hidden = !reducedMotion;
playback.element.classList.toggle('stepping', reducedMotion);
playback.element.append(step);
step.addEventListener('click', () => session.step());

/** @type {HTMLInputElement} */
const undeflected = byTestId('undeflected');
undeflected.addEventListener('change', () => session.setUndeflected(undeflected.checked));

// ---- Pictures ----
/**
 * One view: its canvas, its stars and its labels.
 * @param {{
 *   canvas: string, view: 'side' | 'sky', names: readonly string[], seed: number,
 *   draw: typeof drawSide, layout: typeof sideLayout | typeof skyLayout,
 *   place: typeof sideLabels,
 * }} options
 */
function createView({ canvas: id, view, names, seed, draw, layout, place }) {
  const canvas = byTestId(id);
  let size = { width: 0, height: 0 };
  /** @type {import('../../lib/render/starfield.js').Star[]} */
  let stars = [];
  const label = (/** @type {string} */ name) => byTestId(`label-${view}-${name}`);

  function paint() {
    const { width, height } = canvas.getBoundingClientRect();
    const ctx = fitCanvas(canvas, { width, height, dpr: window.devicePixelRatio });
    if (width !== size.width || height !== size.height) {
      size = { width, height };
      stars = generateStars({ seed, count: STAR_COUNT, ...size });
    }
    draw(ctx, current, size, stars);
    const now = /** @type {ReturnType<typeof sideLayout>} */ (layout(current, size));
    for (const name of names) label(name).hidden = !Object.hasOwn(now.anchors, name);
    const scale = /** @type {any} */ (now).scale;
    if (scale) {
      const decimals = Math.max(0, -Math.floor(Math.log10(scale.arcsec) + 1e-9));
      label('scale').textContent = `${formatNumber(scale.arcsec, decimals)}″`;
    }
    const extents = Object.fromEntries(
      names
        .filter((name) => !label(name).hidden)
        .map((name) => {
          const { offsetWidth, offsetHeight } = label(name);
          return [name, { width: offsetWidth, height: offsetHeight }];
        }),
    );
    for (const [name, { x, y }] of Object.entries(place(now, extents))) {
      label(name).style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  new ResizeObserver(paint).observe(canvas);
  return { canvas, paint, layout: () => layout(current, size) };
}

const side = createView({
  canvas: 'stage',
  view: 'side',
  names: SIDE_LABELS,
  seed: STAR_SEED,
  draw: drawSide,
  layout: sideLayout,
  place: sideLabels,
});
const sky = createView({
  canvas: 'sky',
  view: 'sky',
  names: SKY_LABELS,
  seed: SKY_SEED,
  draw: drawSky,
  layout: skyLayout,
  place: skyLabels,
});

// The source is dragged up and down in the view of the observer.
const drag = (/** @type {PointerEvent} */ event) => {
  const box = sky.canvas.getBoundingClientRect();
  const { unit } = /** @type {ReturnType<typeof skyLayout>} */ (sky.layout());
  session.setOffset((box.height / 2 - (event.clientY - box.top)) / unit);
};
sky.canvas.addEventListener('pointerdown', (/** @type {PointerEvent} */ event) => {
  if (event.button !== 0) return;
  event.preventDefault();
  sky.canvas.setPointerCapture(event.pointerId);
  drag(event);
});
sky.canvas.addEventListener('pointermove', (/** @type {PointerEvent} */ event) => {
  if (sky.canvas.hasPointerCapture(event.pointerId)) drag(event);
});

/**
 * Shows one state: texts, controls, panel and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  const { preset, distances } = state;
  const decimals = decimalsOf(preset);
  setText('[data-region="scale"] span', scaleText(preset));
  setText('[data-region="assumptions"] span', assumptionsText(preset));
  panel.setText('mass', massText(preset, state.mass));
  for (const key of /** @type {const} */ (['dl', 'ds', 'dls'])) {
    panel.setText(key, distanceText(preset, distances[key]));
  }
  panel.setText('einstein', arcseconds(state.thetaE, decimals));
  panel.setValue('offset', state.u);
  panel.setText('upper', arcseconds(state.images.upper, decimals));
  panel.setText('lower', arcseconds(state.images.lower, decimals));
  panel.setValue('brightening', state.brightening);

  for (const { preset: id, button } of buttons) {
    button.setAttribute('aria-pressed', String(id === preset));
    byTestId(`note-${id}`).style.visibility = id === preset ? 'visible' : 'hidden';
  }
  mass.setPosition(Math.log(state.massFactor) / Math.log(4));
  undeflected.checked = state.undeflected;
  step.disabled = !state.canStep;
  playback.refresh();
  side.paint();
  sky.paint();
}

session.subscribe(() => show(session.getState()));
show(current);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim008: {
    clock,
    session,
    panel,
    layout: () => ({ side: side.layout(), sky: sky.layout() }),
    /**
     * Shows video frame n for a set of parameters, independently of the live clock and of the
     * label switch: labels are shown unless the parameters say otherwise.
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      // A live run would draw over the frame.
      clock.pause();
      const state = frameState(parameters, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
