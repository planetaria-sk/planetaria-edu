// SIM-007, Cepheids and distance: wires the state, the views and the interface kit. Every
// user-facing string comes from a locale file.
import {
  DEFAULT_SPEED,
  DISTANCE_POSITIONS_OF,
  PERIOD_RANGE,
  PRESETS,
  SPEEDS,
  STEP,
  STEPPED_SPEED,
  createSession,
  createSimulationClock,
  distanceOfPosition,
  frameState,
  positionOfDistance,
  presetParameters,
} from '../../lib/core/cepheid-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { distanceOfCheckStar } from '../../lib/physics/cepheid.js';
import { PARSEC, SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { PLACE_NAMES } from '../../lib/physics/places.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  chartLayout,
  distanceLayout,
  drawChart,
  drawDistance,
  drawSky,
  skyLayout,
} from '../../lib/render/cepheid-scene.js';
import { placeFixed } from '../../lib/render/labels.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

const SOURCES = [
  ['benedict', 'https://arxiv.org/abs/astro-ph/0612465'],
  ['hocde', 'https://arxiv.org/abs/2301.00229'],
  [
    'gcvs',
    'https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=B/gcvs/gcvs_cat&GCVS=U%20Aql&-out.all',
  ],
  ['kervella', 'https://arxiv.org/abs/1408.1697'],
  ['graczyk', 'https://arxiv.org/abs/2010.08754'],
  ['riess', 'https://arxiv.org/abs/1110.3769'],
  ['gravity', 'https://arxiv.org/abs/1904.05721'],
  ['breuval', 'https://arxiv.org/abs/2502.17438'],
  [
    'nasa',
    'https://science.nasa.gov/missions/hubble/hubble-views-the-star-that-changed-the-universe',
  ],
];
const NAMES = /** @type {const} */ (['a', 'b']);
/** The rows of the table with a value for each star: the digits and where the value lies. */
const ROWS = /** @type {const} */ ([
  ['distance', 2, (/** @type {Star} */ star) => star.distance / 1000],
  ['period', 1, (/** @type {Star} */ star) => star.periodDays],
  ['absolute-mean', 2, (/** @type {Star} */ star) => star.absoluteMean],
  ['absolute-now', 2, (/** @type {Star} */ star) => star.absoluteNow],
  ['apparent-mean', 2, (/** @type {Star} */ star) => star.apparentMean],
  ['apparent-now', 2, (/** @type {Star} */ star) => star.apparentNow],
  ['modulus', 2, (/** @type {Star} */ star) => star.modulus],
]);
/** The rows of the ratios of B to A. */
const RATIOS = /** @type {const} */ ([
  ['luminosity', 'luminosity'],
  ['flux-mean', 'fluxMean'],
  ['flux-now', 'fluxNow'],
  ['distance', 'distance'],
  ['brightness', 'distanceFromBrightness'],
  ['fainter', 'fainterBy'],
]);

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-007');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });
/** @param {string} key */
const s = (key) => t(`sim007.${key}`);

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);

document.title = s('title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#scale', 'scale'],
  ['#assumptions', 'assumptions'],
  ['#sky-heading', 'view.sky'],
  ['#space-heading', 'view.space'],
  ['#chart-heading', 'view.chart'],
  ['#sky-note', 'sky.note'],
  ['#space-note', 'space.note'],
  ['#chart-y', 'chart.y'],
  ['#chart-legend', 'chart.legend'],
  ['[data-testid="note-widened"] [data-kind="widened"]', 'chart.widened'],
  ['[data-testid="note-extrapolated"]', 'chart.extrapolated'],
  ['[data-testid="label-sky-a"]', 'label.a'],
  ['[data-testid="label-sky-b"]', 'label.b'],
  ['[data-testid="label-space-observer"]', 'label.observer'],
  ['[data-testid="label-space-a"]', 'label.a'],
  ['[data-testid="label-space-b"]', 'label.b'],
  ['[data-testid="label-chart-a"]', 'label.a'],
  ['[data-testid="label-chart-b"]', 'label.b'],
  ['#preset-label', 'preset'],
  ['#star-a h3', 'star.a'],
  ['#star-b h3', 'star.b'],
  ['#panel-heading', 'panel.heading'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-faint', 'explain.faint'],
  ['#explain-period', 'explain.period'],
  ['#explain-law', 'explain.law'],
  ['#explain-calibration', 'explain.calibration'],
  ['#explain-shape', 'explain.shape'],
  ['#explain-extinction', 'explain.extinction'],
  ['#explain-leavitt', 'explain.leavitt'],
  ['#explain-hubble', 'explain.hubble'],
  ['#explain-places', 'explain.places'],
  ['#map-unit', 'map.unit'],
  ['[data-testid="label-space-milkyWay"]', 'label.milkyWay'],
  ['[data-testid="label-space-smc"]', 'label.smc'],
  ['[data-testid="label-space-andromeda"]', 'label.andromeda'],
  ['#sources-heading', 'sources.heading'],
]) {
  find(selector).textContent = s(key);
}
find('#explain-check').textContent = t('sim007.explain.check', {
  // To ten parsecs: the relation is no sharper than that.
  found: formatNumber(10 * Math.round(distanceOfCheckStar() / PARSEC / 10), 0),
});
byTestId('stage').setAttribute('aria-label', s('stage.sky'));
byTestId('space').setAttribute('aria-label', s('stage.space'));
byTestId('chart').setAttribute('aria-label', s('stage.chart'));
find('#sources').append(
  ...SOURCES.map(([key, href]) => el('li', {}, [el('a', { href, text: s(`source.${key}`) })])),
);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });
let current = session.getState();
/** @typedef {typeof current.stars.a} Star */

/** @param {number} parsecs */
const distanceText = (parsecs) =>
  parsecs < 1000
    ? t('sim007.value.pc', { value: formatNumber(parsecs, 0) })
    : t('sim007.value.kpc', {
        value: formatNumber(parsecs / 1000, parsecs < 10000 ? 2 : parsecs < 100000 ? 1 : 0),
      });
/** @param {number} days */
const daysText = (days) => t('sim007.value.days', { value: formatNumber(days, 1) });
/** A ratio to three figures. @param {number} value */
const ratioText = (value) => {
  const rounded = Number(value.toPrecision(3));
  return formatNumber(rounded, Math.max(0, 2 - Math.floor(Math.log10(rounded) + 1e-9)));
};

// ---- The table ----
find('#table-head').append(
  el('th', { scope: 'col', text: s('table.quantity') }),
  ...NAMES.map((name) => el('th', { scope: 'col', text: s(`label.${name}`) })),
);
const cells = ROWS.map(([row, decimals, read]) => {
  const values = NAMES.map(() => el('span', { class: 'value' }));
  find('#table-body').append(
    el('tr', { 'data-row': row }, [
      el('th', { scope: 'row', class: 'label', text: s(`row.${row}`) }),
      ...NAMES.map((name, i) => el('td', { 'data-star': name }, [values[i]])),
    ]),
  );
  return { decimals, read, values };
});
find('#ratio-body').append(
  el('tr', {}, [el('th', { colspan: '3', scope: 'colgroup', text: s('table.ratios') })]),
);
const ratios = RATIOS.map(([row, field]) => {
  const label = el('th', {
    scope: 'row',
    class: 'label',
    text: row === 'brightness' ? '' : s(`ratio.${row}`),
  });
  const value = el('span', { class: 'value' });
  find('#ratio-body').append(
    el('tr', { 'data-row': `ratio-${row}` }, [label, el('td', { colspan: '2' }, [value])]),
  );
  return { row, field, label, value };
});

// ---- Controls ----
const preset = /** @type {HTMLSelectElement} */ (byTestId('preset'));
preset.append(
  ...PRESETS.map((key) => el('option', { value: key, text: s(`preset.${key}`) })),
  el('option', { value: 'custom', hidden: '', disabled: '', text: s('preset.custom') }),
);
preset.addEventListener('change', () => {
  session.setPreset(preset.value);
  placeSliders();
});

/** The distances the readouts of the sliders show. */
const shownDistance = { a: current.stars.a.distance, b: current.stars.b.distance };
const initial = presetParameters(current.preset ?? 'flux');
const sliders = NAMES.map((name) => {
  const letter = s(`label.${name}`);
  const upper = /** @type {'A' | 'B'} */ (name.toUpperCase());
  const period = createLabeledSlider({
    numberFormat,
    id: `period-${name}`,
    testId: `period-${name}`,
    labelKey: 'sim007.period',
    min: PERIOD_RANGE.min,
    max: PERIOD_RANGE.max,
    step: PERIOD_RANGE.step,
    position: initial[`period${upper}`],
    decimals: 1,
    readoutWidth: 7,
    format: daysText,
    onInput: (days) => session.setPeriod(name, days),
    t,
  });
  period.input.setAttribute('aria-label', t('sim007.period.aria', { star: letter }));
  const distance = createLabeledSlider({
    numberFormat,
    id: `distance-${name}`,
    testId: `distance-${name}`,
    labelKey: 'sim007.distance',
    min: DISTANCE_POSITIONS_OF[name].min,
    max: DISTANCE_POSITIONS_OF[name].max,
    step: 1,
    position: positionOfDistance(initial[`distance${upper}`]),
    decimals: 0,
    readoutWidth: 7,
    toValue: distanceOfPosition,
    onInput: (parsecs) => session.setDistance(name, parsecs),
    // A distance set by a preset is shown as it is, not as the nearest position of the slider.
    format: () => distanceText(shownDistance[name]),
    t,
  });
  distance.input.setAttribute('aria-label', t('sim007.distance.aria', { star: letter }));
  find(`#star-${name}`).append(period.element, distance.element);
  return { name, period, distance };
});

// Star B is put in one of the three places by this control, or by its distance slider; both agree.
const place = /** @type {HTMLSelectElement} */ (
  el('select', { 'data-testid': 'place-b', id: 'place-b' }, [
    ...PLACE_NAMES.map((key) => el('option', { value: key, text: s(`place.${key}`) })),
  ])
);
place.addEventListener('change', () => {
  session.setPlace('b', place.value);
  placeSliders();
});
place.setAttribute('aria-label', s('place.label'));
place.title = s('place.label');
// The control has a row of its own across both stars, wide enough for the longest name.
find('[data-region="sliders"]').append(
  el('div', { class: 'place-row' }, [
    el('label', { class: 'place-name', for: 'place-b', text: s('place.label') }),
    place,
  ]),
);

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

/** Puts the distance sliders where their distances lie, after a preset or a reset. */
function placeSliders() {
  for (const { name, distance } of sliders) {
    distance.setPosition(Math.round(positionOfDistance(current.stars[name].distance)));
  }
}

// With reduced motion the picture goes in steps: the time slider shows the time of the picture.
const shownClock = Object.create(clock, { time: { get: () => session.getState().time } });

const playback = createPlaybackControls({
  numberFormat,
  clock: shownClock,
  t,
  onReset: () => {
    labels.reset();
    session.reset();
    placeSliders();
  },
  onSeek: (time) => session.scrub(time),
  scrubStep: reducedMotion ? STEP : SECONDS_PER_DAY / 10,
  scrubLabelKey: 'sim007.scrub',
  formatScrub: (time) => daysText(time / SECONDS_PER_DAY),
});
find('#playback').append(playback.element);

const step = /** @type {HTMLButtonElement} */ (
  el('button', { type: 'button', 'data-testid': 'step', text: s('step') })
);
step.hidden = !reducedMotion;
step.addEventListener('click', () => session.step());
const buttons = /** @type {HTMLElement} */ (playback.element.querySelector('.playback-buttons'));
buttons.append(step);

const speeds = /** @type {readonly number[]} */ (SPEEDS);
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim007.speed',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(reducedMotion ? STEPPED_SPEED : DEFAULT_SPEED),
  decimals: 0,
  readoutWidth: 14,
  toValue: (position) => speeds[position],
  format: (days) =>
    reducedMotion ? s('timescaleStepped') : t('sim007.timescale', { days: formatNumber(days, 0) }),
  onInput: (days) => session.setSpeed(days),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
speed.element.querySelector('.value')?.setAttribute('data-testid', 'timescale');
speed.input.disabled = reducedMotion;
buttons.after(speed.element);

// ---- Pictures ----
/** @param {HTMLCanvasElement} canvas */
function prepare(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const size = { width, height };
  return { ctx: fitCanvas(canvas, { ...size, dpr: window.devicePixelRatio }), size };
}

/**
 * Shows a label at its one fixed offset from what it names; at an edge of its view it slides
 * along the edge, and keeps its side.
 * @param {string} prefix
 * @param {import('../../lib/render/cepheid-scene.js').Label[]} anchors
 * @param {{ width: number, height: number }} stage
 */
function putLabels(prefix, anchors, stage) {
  for (const anchor of anchors) {
    const label = /** @type {HTMLElement} */ (byTestId(`label-${prefix}-${anchor.name}`));
    const size = { width: label.offsetWidth, height: label.offsetHeight };
    const { x, y } = placeFixed(anchor, size, stage);
    label.style.transform = `translate(${x}px, ${y}px)`;
  }
}

/** The numbers along the axes. They are not names of bodies: the label switch leaves them. */
const tickPool = new Map(
  ['distance', 'day', 'magnitude', 'break'].map((kind) => [
    kind,
    /** @type {HTMLElement[]} */ ([]),
  ]),
);

/**
 * @param {'distance' | 'day' | 'magnitude' | 'break'} kind
 * @param {string} view
 * @param {{ text: string, x: number, y: number }[]} ticks The point each number belongs to.
 */
function putTicks(kind, view, ticks) {
  const pool = /** @type {HTMLElement[]} */ (tickPool.get(kind));
  while (pool.length < ticks.length) {
    const node = el('span', { class: `tick ${kind}` });
    find(view).append(node);
    pool.push(node);
  }
  pool.forEach((node, i) => {
    const tick = ticks[i];
    node.hidden = tick === undefined;
    if (!tick) return;
    node.textContent = tick.text;
    const side = kind === 'magnitude' || kind === 'break';
    const x = tick.x - (side ? node.offsetWidth : node.offsetWidth / 2);
    const y = tick.y - (side ? node.offsetHeight / 2 : 0);
    node.style.transform = `translate(${x}px, ${y}px)`;
  });
}

function drawViews() {
  const sky = prepare(byTestId('stage'));
  drawSky(sky.ctx, current, sky.size);
  putLabels('sky', skyLayout(sky.size).labels, sky.size);

  const space = prepare(byTestId('space'));
  drawDistance(space.ctx, current, space.size);
  const placed = distanceLayout(current, space.size);
  putLabels('space', placed.labels, space.size);
  putTicks(
    'distance',
    '.view-space',
    placed.ticks.map(({ distance, x }) => ({
      text: formatNumber(distance / 1000, distance < 1000 ? 1 : 0),
      x,
      y: placed.axis.y + 5,
    })),
  );

  const chart = prepare(byTestId('chart'));
  drawChart(chart.ctx, current, chart.size);
  const graph = chartLayout(current, chart.size);
  putLabels('chart', graph.labels, chart.size);
  putTicks(
    'day',
    '.view-chart',
    graph.xTicks.map(({ days, x }) => ({
      text: formatNumber(days, 0),
      x,
      y: graph.plot.bottom + 4,
    })),
  );
  // The difference of the two means, told in the gap of a broken axis, at its right end.
  putTicks(
    'break',
    '.view-chart',
    graph.break
      ? [
          {
            text: t('sim007.chart.break', { value: formatNumber(graph.break.difference, 1) }),
            x: graph.plot.right - 4,
            y: graph.break.y,
          },
        ]
      : [],
  );
  putTicks(
    'magnitude',
    '.view-chart',
    graph.yTicks.map(({ magnitude, y }) => ({
      text: formatNumber(magnitude, 0),
      x: graph.plot.left - 6,
      y,
    })),
  );
}

/**
 * Shows one state: controls, values and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  preset.value = state.preset ?? 'custom';
  place.value = state.places.b;
  for (const { name, period, distance } of sliders) {
    shownDistance[name] = state.stars[name].distance;
    period.setPosition(state.stars[name].periodDays);
    // Neighbouring positions can give one distance: a position that already gives it stays, or
    // the arrow keys would be thrown back.
    const held = distance.position;
    const stays = distanceOfPosition(held) === state.stars[name].distance;
    distance.setPosition(stays ? held : Math.round(positionOfDistance(state.stars[name].distance)));
  }
  for (const { decimals, read, values } of cells) {
    NAMES.forEach((name, i) => {
      values[i].textContent = formatNumber(read(state.stars[name]), decimals);
    });
  }
  for (const { row, field, label, value } of ratios) {
    if (row === 'brightness') {
      label.textContent = s(`ratio.brightness${state.ratios.samePeriod ? 'Right' : 'Wrong'}`);
    }
    value.textContent = ratioText(state.ratios[field]);
  }
  const widenedNote = byTestId('note-widened');
  widenedNote.toggleAttribute('data-off', !state.axis.widened && !state.axis.broken);
  // Both texts stay in the page, one over the other, so the note keeps one height for either.
  widenedNote.querySelector('[data-kind="broken"]').textContent = t('sim007.chart.broken', {
    value: formatNumber(state.axis.difference, 1),
  });
  widenedNote.querySelector('[data-kind="widened"]').toggleAttribute('data-off', state.axis.broken);
  widenedNote.querySelector('[data-kind="broken"]').toggleAttribute('data-off', !state.axis.broken);
  byTestId('note-extrapolated').toggleAttribute(
    'data-off',
    !NAMES.some((name) => state.stars[name].extrapolated),
  );
  step.disabled = !state.canStep;
  speed.setPosition(speeds.indexOf(state.daysPerSecond));
  playback.refresh();
  drawViews();
}

session.subscribe(() => show(session.getState()));
show(current);
const resized = new ResizeObserver(drawViews);
for (const id of ['stage', 'space', 'chart']) resized.observe(byTestId(id));

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
const sizeOf = (/** @type {string} */ id) => byTestId(id).getBoundingClientRect();
Object.assign(window, {
  sim007: {
    clock,
    session,
    skyLayout: () => ({ labels: skyLayout(sizeOf('stage')).labels }),
    distanceLayout: () => ({ labels: distanceLayout(current, sizeOf('space')).labels }),
    chartLayout: () => {
      const {
        labels,
        plot,
        bands,
        break: mark,
        curves,
        yTicks,
        points,
      } = chartLayout(current, sizeOf('chart'));
      return { labels, plot, bands, break: mark, curves, yTicks, points };
    },
    /**
     * Shows video frame n for a set of parameters, independently of the live clock and of the
     * label switch: labels are shown unless the parameters say otherwise.
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      clock.pause();
      const state = frameState(parameters, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      placeSliders();
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
