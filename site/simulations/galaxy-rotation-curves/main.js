// SIM-012, galaxy rotation curves: wires the state, the three drawings and the interface kit.
// Every user-facing string comes from a locale file.
import {
  AMOUNT,
  DEFAULT_SPEED,
  DISTANCE,
  MEGAYEAR,
  SPEEDS,
  STEP,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/galaxy-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { PLANETS } from '../../lib/physics/galaxy-rotation.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  chartLayout,
  drawChart,
  drawGalaxy,
  drawSolar,
  galaxyLayout,
  solarLayout,
} from '../../lib/render/galaxy-scene.js';
import { placeFixed } from '../../lib/render/labels.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

/** Where the numbers of the model and the history in the explanation were read. */
const SOURCES = [
  ['paper', 'https://articles.adsabs.harvard.edu/pdf/1985ApJ...295..305V'],
  ['planets', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
  ['sun', 'https://science.nasa.gov/sun/facts/'],
  ['nasa', 'https://science.nasa.gov/dark-matter/'],
  ['cern', 'https://home.cern/science/physics/dark-matter'],
  ['parsec', 'https://arxiv.org/abs/1510.06262'],
  ['bessel', 'https://dlmf.nist.gov/10.32'],
];
const CURVES = /** @type {const} */ (['disc', 'halo', 'total', 'fit']);
/** Masses are shown in this many solar masses. */
const MASS_UNIT = 1e10;
/** The time slider moves in steps of this many million years. */
const SCRUB_STEP = 5;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-012');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);

document.title = t('sim012.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#scale', 'scale'],
  ['#assumptions', 'assumptions'],
  ['#chart-heading', 'view.chart'],
  ['#galaxy-heading', 'view.galaxy'],
  ['#solar-heading', 'view.solar'],
  ['#axis-v', 'axis.v'],
  ['#axis-r', 'axis.r'],
  ['#axis-solar', 'axis.solar'],
  ['#legend', 'legend'],
  ['#galaxy-note', 'galaxy.note'],
  ['#solar-note', 'solar.note'],
  ['#dark-mark', 'dark.mark'],
  ['#stepped', 'stepped'],
  ['#panel-heading', 'panel.heading'],
  ['#panel-note', 'panel.note'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-what', 'explain.what'],
  ['#explain-history', 'explain.history'],
  ['#explain-evidence', 'explain.evidence'],
  ['#explain-unknown', 'explain.unknown'],
  ['#explain-model', 'explain.model'],
  ['#explain-fit', 'explain.fit'],
  ['[data-testid="link-kepler"]', 'link.kepler'],
  ['#sources-heading', 'sources.heading'],
  ['[data-testid="label-galaxy-centre"]', 'galaxy.centre'],
]) {
  find(selector).textContent = t(`sim012.${key}`);
}
for (const [id, key] of [
  ['stage', 'chart'],
  ['galaxy', 'galaxy'],
  ['solar', 'solar'],
]) {
  byTestId(id).setAttribute('aria-label', t(`sim012.stage.${key}`));
}
for (const name of CURVES) byTestId(`label-${name}`).textContent = t(`sim012.curve.${name}`);
for (const { key } of PLANETS) {
  byTestId(`label-planet-${key}`).textContent = t(`sim012.planet.${key}`);
}
find('#sources').append(
  ...SOURCES.map(([key, href]) =>
    el('li', {}, [el('a', { href, text: t(`sim012.source.${key}`) })]),
  ),
);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });

const dark = createLabeledSlider({
  numberFormat,
  id: 'dark',
  testId: 'dark',
  labelKey: 'sim012.dark',
  min: AMOUNT.min,
  max: AMOUNT.max,
  step: AMOUNT.step,
  position: AMOUNT.documented,
  decimals: 0,
  readoutWidth: 13,
  format: (amount) => t('sim012.dark.value', { percent: formatNumber(amount * 100, 0) }),
  onInput: (amount) => session.setAmount(amount),
  t,
});
find('#dark-field').prepend(dark.element);

const distance = createLabeledSlider({
  numberFormat,
  id: 'distance',
  testId: 'distance',
  labelKey: 'sim012.distance',
  unitKey: 'sim012.unit.kpc',
  min: DISTANCE.min,
  max: DISTANCE.max,
  step: DISTANCE.step,
  position: DISTANCE.initial,
  decimals: 1,
  readoutWidth: 5,
  onInput: (kpc) => session.setDistance(kpc),
  t,
});
find('#distance-field').append(distance.element);

/**
 * @param {string} key
 * @param {string} unit
 * @param {number} decimals
 */
const row = (key, unit, decimals) => ({
  key,
  labelKey: `sim012.panel.${key}`,
  unitKey: `sim012.unit.${unit}`,
  decimals,
});
const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    row('distance', 'kpc', 1),
    row('speed', 'kms', 0),
    row('speed-none', 'kms', 0),
    row('period', 'myr', 0),
    row('period-none', 'myr', 0),
    row('mass', 'mass', 2),
    row('mass-none', 'mass', 2),
  ],
});
find('#panel').append(panel.element);

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);
// The widest the sentence with the share can be: two of the widest digits.
find('#share-sizer').textContent = t('sim012.share', { share: '88' });
find('#stepped').hidden = !reducedMotion;

const playback = createPlaybackControls({
  numberFormat,
  clock,
  t,
  onReset: () => {
    labels.reset();
    session.reset();
  },
  onSeek: (offset) => session.scrub(offset),
  // With reduced motion, the steps the picture takes.
  scrubStep: reducedMotion ? STEP : SCRUB_STEP * MEGAYEAR,
  scrubLabelKey: 'sim012.scrub',
  formatScrub: () => t('sim012.time', { myr: formatNumber(session.getState().time / MEGAYEAR, 0) }),
});
find('#playback').append(playback.element);

/** With reduced motion the thumb stands at the time shown, not at the time the clock has run. */
function holdThumb() {
  if (reducedMotion) byTestId('scrub').value = String(session.getState().time);
}
// After the subscription of the playback controls, which puts the thumb at the time of the clock.
clock.subscribe(holdThumb);

// The time scale: the slider holds the index of a step. It sits beside the playback buttons,
// ahead of the time scrub, so that the keyboard meets the controls in the order they are seen.
const speeds = /** @type {readonly number[]} */ (SPEEDS);
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim012.speed',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(DEFAULT_SPEED),
  decimals: 0,
  readoutWidth: 19,
  toValue: (position) => speeds[position],
  format: (myr) =>
    reducedMotion
      ? t('sim012.timescaleStepped')
      : t('sim012.timescale', { myr: formatNumber(myr, 0) }),
  onInput: (myr) => session.setSpeed(myr),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
speed.element.querySelector('.value')?.setAttribute('data-testid', 'timescale');
speed.input.disabled = reducedMotion;
playback.element.querySelector('.playback-buttons')?.after(speed.element);

// ---- Pictures ----
const views = {
  chart: { canvas: byTestId('stage'), size: { width: 0, height: 0 } },
  galaxy: { canvas: byTestId('galaxy'), size: { width: 0, height: 0 } },
  solar: { canvas: byTestId('solar'), size: { width: 0, height: 0 } },
};
let current = session.getState();

/** Fits a canvas to its box. @param {keyof typeof views} name */
function prepare(name) {
  const view = views[name];
  const rect = view.canvas.getBoundingClientRect();
  view.size = { width: rect.width, height: rect.height };
  const ctx = fitCanvas(view.canvas, { ...view.size, dpr: window.devicePixelRatio });
  return { ctx, size: view.size };
}

/**
 * Shows a label at its one fixed offset from what it names; it slides along an edge of its view
 * only where the offset would leave it.
 * @param {string} id
 * @param {import('../../lib/render/labels.js').Anchor | undefined} anchor
 * @param {{ width: number, height: number }} stage
 */
function putLabel(id, anchor, stage) {
  const label = byTestId(`label-${id}`);
  label.hidden = anchor === undefined;
  if (!anchor) return;
  const size = { width: label.offsetWidth, height: label.offsetHeight };
  const { x, y } = placeFixed(anchor, size, stage);
  label.style.transform = `translate(${x}px, ${y}px)`;
}

/**
 * The numbers of two axes. They are not labels of objects: the label switch leaves them.
 * @param {string} box
 * @param {ReturnType<typeof chartLayout>['ticks']} ticks
 * @param {ReturnType<typeof chartLayout>['plot']} plot
 */
function drawTicks(box, ticks, plot) {
  /** @param {number} value @param {string} axis @param {string} place */
  const number = (value, axis, place) => {
    const node = el('span', { class: `tick tick-${axis}`, text: formatNumber(value, 0) });
    node.style.cssText = place;
    return node;
  };
  find(box).replaceChildren(
    ...ticks.x.map(({ value, x }) => number(value, 'x', `left: ${x}px; top: ${plot.bottom}px`)),
    ...ticks.y.map(({ value, y }) => number(value, 'y', `top: ${y}px; width: ${plot.left}px`)),
  );
}

/** What stands still while the time runs: the chart of the planets and the numbers of the axes. */
function drawFixed() {
  const solar = prepare('solar');
  drawSolar(solar.ctx, solar.size);
  const layout = solarLayout(solar.size);
  drawTicks('#solar-ticks', layout.ticks, layout.plot);
  for (const anchor of layout.labels) putLabel(`planet-${anchor.name}`, anchor, solar.size);
}

function drawViews() {
  const chart = prepare('chart');
  drawChart(chart.ctx, current, chart.size);
  const layout = chartLayout(current, chart.size);
  drawTicks('#chart-ticks', layout.ticks, layout.plot);
  const anchors = new Map(layout.labels.map((label) => [label.name, label]));
  for (const name of CURVES) putLabel(name, anchors.get(name), chart.size);

  const galaxy = prepare('galaxy');
  drawGalaxy(galaxy.ctx, current, galaxy.size);
  for (const anchor of galaxyLayout(current, galaxy.size).labels) {
    putLabel(`galaxy-${anchor.name}`, anchor, galaxy.size);
  }
}

/**
 * Shows one state: values, controls and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  const { selected } = state;
  panel.setValue('distance', selected.radius);
  panel.setValue('speed', selected.speed);
  panel.setValue('speed-none', selected.speedNone);
  panel.setValue('period', selected.period);
  panel.setValue('period-none', selected.periodNone);
  panel.setValue('mass', selected.mass / MASS_UNIT);
  panel.setValue('mass-none', selected.massNone / MASS_UNIT);

  const share = t('sim012.share', { share: formatNumber(state.share * 100, 0) });
  if (find('#share').textContent !== share) find('#share').textContent = share;
  dark.setPosition(state.amount);
  distance.setPosition(state.distance);
  speed.setPosition(speeds.indexOf(state.speed));
  playback.refresh();
  holdThumb();
  drawViews();
}

session.subscribe(() => show(session.getState()));
drawFixed();
show(current);
const resized = new ResizeObserver(() => {
  drawFixed();
  drawViews();
});
for (const { canvas } of Object.values(views)) resized.observe(canvas);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
// It feeds the session, which passes the time on to the clock.
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim012: {
    clock,
    session,
    panel,
    chartLayout: () => chartLayout(current, views.chart.size),
    galaxyLayout: () => galaxyLayout(current, views.galaxy.size),
    solarLayout: () => solarLayout(views.solar.size),
    /**
     * Shows video frame n for a set of parameters, independently of the live clock and of
     * the label switch: labels are shown unless the parameters say otherwise.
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
