// SIM-003, Kepler's second law: wires the state, the renderer and the interface kit.
// Every user-facing string comes from a locale file.
import {
  DEFAULT_ECCENTRICITY,
  DEFAULT_INTERVAL,
  DEFAULT_TIME_SCALE,
  ECCENTRICITY_RANGE,
  INTERVAL_RANGE,
  PERIOD,
  TIME_SCALES,
  createComparisonClock,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/kepler-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { ASTRONOMICAL_UNIT, SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  comparisonLayout,
  drawComparison,
  drawScene,
  sceneLayout,
  stageLabels,
} from '../../lib/render/kepler-scene.js';
import { generateStars } from '../../lib/render/starfield.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber, formatQuantity } = pageNumbers();

const STAR_SEED = 20261204;
const STAR_COUNT = 260;
const METRES_PER_KM = 1000;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-003');
/**
 * The loader, with the symbol of the astronomical unit filled into every string that names it.
 * @param {string} key
 * @param {Record<string, string | number>} [tokens]
 */
const t = (key, tokens = {}) => i18n.t(key, { au: i18n.t('sim003.unit.au'), ...tokens });

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

document.title = t('sim003.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-region="scale"]', 'scale'],
  ['[data-testid="step"]', 'step'],
  ['#panel-heading', 'panel.heading'],
  ['[data-testid="compare"]', 'compare.button'],
  ['[data-testid="comparison-equals"]', 'compare.equals'],
  ['#caption-a', 'label.a'],
  ['#caption-b', 'label.b'],
  ['[data-testid="apsides-note"]', 'apsides'],
  ['[data-testid="circle-note"]', 'circle'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-law', 'explain.law'],
  ['#explain-speed', 'explain.speed'],
  ['#explain-model', 'explain.model'],
]) {
  setText(selector, t(`sim003.${key}`));
}
setText(
  '[data-region="orbit"]',
  t('sim003.orbit', {
    days: formatNumber(PERIOD / SECONDS_PER_DAY, 2),
    squareAu: t('sim003.unit.squareAu'),
  }),
);
byTestId('stage').setAttribute('aria-label', t('sim003.stage'));
find('[data-region="comparison"]').setAttribute('aria-label', t('sim003.compare.name'));
byTestId('comparison-equals').setAttribute('aria-label', t('sim003.compare.equalsLabel'));
const LABELS = /** @type {const} */ (['sun', 'planet', 'perihelion', 'aphelion', 'a', 'b']);
for (const name of LABELS) byTestId(`label-${name}`).textContent = t(`sim003.label.${name}`);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const comparisonClock = createComparisonClock();
const session = createSession({ clock, comparisonClock, reducedMotion });

const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    { key: 'time', labelKey: 'sim003.panel.time', unitKey: 'units.day', decimals: 0 },
    { key: 'distance', labelKey: 'sim003.panel.distance', unitKey: 'sim003.unit.au', decimals: 3 },
    {
      key: 'speed',
      labelKey: 'sim003.panel.speed',
      unitKey: 'sim003.unit.kmPerSecond',
      decimals: 1,
    },
    { key: 'areaA', labelKey: 'sim003.panel.areaA', unitKey: 'sim003.unit.squareAu', decimals: 3 },
    { key: 'areaB', labelKey: 'sim003.panel.areaB', unitKey: 'sim003.unit.squareAu', decimals: 3 },
    { key: 'ratio', labelKey: 'sim003.panel.ratio', decimals: 3 },
  ],
});
find('#panel').append(panel.element);

// A circle has no apsides, so there the area rows name none. Each of the two labels keeps the room
// of the longer wording, so that the change moves nothing.
const areaLabels = /** @type {const} */ (['areaA', 'areaB']).map((key) => {
  const label = find(`[data-row="${key}"] .label`);
  const words = document.createElement('span');
  label.dataset.reserve = t(`sim003.panel.${key}`);
  label.replaceChildren(words);
  return { key, words };
});

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

/** Whole days gone by since the start of the run. @param {number} time */
const wholeDays = (time) => Math.floor(time / SECONDS_PER_DAY + 1e-9);

const playback = createPlaybackControls({
  numberFormat,
  clock,
  t,
  onReset: () => {
    labels.reset();
    session.reset();
  },
  // The step is a hair under a thousandth of the period, so that rounding never leaves the end
  // of the run beyond the last step of the slider; a position within a second of it is the end.
  scrubStep: (PERIOD / 1000) * (1 - 1e-12),
  onSeek: (time) => session.scrub(PERIOD - time < 1 ? PERIOD : time),
  formatScrub: (time) => formatQuantity(wholeDays(time), 0, t('units.day')),
});
find('#playback').append(playback.element);

// The time scale: the slider holds the index of a step. It sits beside the playback buttons,
// ahead of the time scrub, so that the keyboard meets the controls in the order they are seen.
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim003.speed',
  unitKey: 'units.dayPerSecond',
  min: 0,
  max: TIME_SCALES.length - 1,
  step: 1,
  position: TIME_SCALES.indexOf(DEFAULT_TIME_SCALE),
  decimals: 0,
  readoutWidth: 3,
  toValue: (position) => TIME_SCALES[position],
  onInput: (days) => session.setTimeScale(days),
  t,
});
speed.element.classList.add('speed');
playback.element.querySelector('.playback-buttons')?.after(speed.element);

const eccentricity = createLabeledSlider({
  numberFormat,
  id: 'eccentricity',
  testId: 'eccentricity',
  labelKey: 'sim003.eccentricity',
  ...ECCENTRICITY_RANGE,
  position: DEFAULT_ECCENTRICITY,
  decimals: 2,
  readoutWidth: 4,
  onInput: (value) => session.setEccentricity(value),
  t,
});
const interval = createLabeledSlider({
  numberFormat,
  id: 'interval',
  testId: 'interval',
  labelKey: 'sim003.interval',
  unitKey: 'units.day',
  ...INTERVAL_RANGE,
  position: DEFAULT_INTERVAL,
  decimals: 0,
  readoutWidth: 3,
  onInput: (days) => session.setIntervalDays(days),
  t,
});
find('#params').prepend(eccentricity.element, interval.element);

// The step moves through time, so it stands beside the time scrub, which makes room for it.
const step = byTestId('step');
step.hidden = !reducedMotion;
playback.element.classList.toggle('stepping', reducedMotion);
playback.element.querySelector('[data-testid="scrub"]')?.closest('.slider')?.classList.add('time');
playback.element.append(step);
step.addEventListener('click', () => session.step());

// ---- Picture ----
const canvas = byTestId('stage');
const comparison = byTestId('comparison-canvas');
let current = session.getState();
let size = { width: 0, height: 0 };
/** @type {import('../../lib/render/starfield.js').Star[]} */
let stars = [];

/** @param {typeof LABELS[number]} name */
const stageLabel = (name) => byTestId(`label-${name}`);

/** @param {ReturnType<typeof sceneLayout>} layout */
function placeLabels(layout) {
  const extents = Object.fromEntries(
    LABELS.filter((name) => !stageLabel(name).hidden).map((name) => {
      const { offsetWidth: width, offsetHeight: height } = stageLabel(name);
      return [name, { width, height }];
    }),
  );
  for (const [name, { x, y }] of Object.entries(stageLabels(layout, extents))) {
    byTestId(`label-${name}`).style.transform = `translate(${x}px, ${y}px)`;
  }
}

/** @param {HTMLCanvasElement} target */
function fit(target) {
  const { width, height } = target.getBoundingClientRect();
  return { ctx: fitCanvas(target, { width, height, dpr: window.devicePixelRatio }), width, height };
}

function drawStage() {
  const { ctx, width, height } = fit(canvas);
  if (width !== size.width || height !== size.height) {
    size = { width, height };
    stars = generateStars({ seed: STAR_SEED, count: STAR_COUNT, ...size });
  }
  drawScene(ctx, current, size, stars);
  placeLabels(sceneLayout(current, size));
}

const compareButton = byTestId('compare');
compareButton.addEventListener('click', () => session.compare());
const equals = byTestId('comparison-equals');

/** The drawing of the comparison, with the words that stand in places of the drawing. */
function drawAreas() {
  const { ctx, width, height } = fit(comparison);
  drawComparison(ctx, current, { width, height });
  const layout = comparisonLayout(current, { width, height });
  for (const name of ['a', 'b']) {
    find(`[data-column="${name}"]`).style.left =
      `${layout[/** @type {'a' | 'b'} */ (name)].centre}px`;
  }
  const { available, requested } = current.comparison;
  compareButton.disabled = !available;
  compareButton.style.visibility = requested ? 'hidden' : 'visible';
  equals.style.visibility = layout.equals ? 'visible' : 'hidden';
  if (layout.equals) {
    equals.style.left = `${layout.equals.x}px`;
    equals.style.top = `${layout.equals.y}px`;
  }
}

/**
 * Shows one state: panel, controls, comparison and picture.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  const { a, b } = state.sectors;
  const squareAu = ASTRONOMICAL_UNIT ** 2;
  panel.setValue('time', wholeDays(state.time));
  panel.setValue('distance', state.distance / ASTRONOMICAL_UNIT);
  panel.setValue('speed', state.speed / METRES_PER_KM);
  panel.setValue('areaA', a.swept / squareAu);
  panel.setValue('areaB', b.swept / squareAu);
  panel.setValue('ratio', state.ratio);

  for (const [name, sector] of Object.entries({ a, b })) {
    // Written from the start and shown when the comparison has ended, so that the caption never
    // changes its width.
    const value = byTestId(`cmp-area-${name}`);
    value.textContent = formatQuantity(sector.area / squareAu, 3, t('sim003.unit.squareAu'));
    value.style.visibility = state.comparison.progress === 1 ? 'visible' : 'hidden';
  }
  for (const { key, words } of areaLabels) {
    words.textContent = t(`sim003.panel.${key}${state.circle ? '.circle' : ''}`);
  }
  byTestId('apsides-note').style.visibility = state.circle ? 'hidden' : 'visible';
  byTestId('circle-note').style.visibility = state.circle ? 'visible' : 'hidden';
  for (const name of ['perihelion', 'aphelion']) byTestId(`label-${name}`).hidden = state.circle;

  step.disabled = !state.canStep;
  eccentricity.setPosition(state.eccentricity);
  interval.setPosition(state.intervalDays);
  speed.setPosition(TIME_SCALES.indexOf(state.daysPerSecond));
  setText(
    '[data-testid="scale-time"]',
    t('sim003.timescale', { days: formatNumber(state.daysPerSecond, 0) }),
  );
  drawStage();
  drawAreas();
}

session.subscribe(() => show(session.getState()));
show(current);
new ResizeObserver(drawStage).observe(canvas);
new ResizeObserver(drawAreas).observe(comparison);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim003: {
    clock,
    session,
    panel,
    layout: () => sceneLayout(current, size),
    /**
     * Shows video frame n for a set of parameters, independently of the live clock and of
     * the label switch: labels are shown unless the parameters say otherwise.
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      // A live run would draw over the frame.
      clock.pause();
      comparisonClock.pause();
      const state = frameState(parameters, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
