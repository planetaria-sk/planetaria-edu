// SIM-010, the apparent retrograde motion of Mars: wires the state, the two views and the
// interface kit. Every user-facing string comes from a locale file.
import { dateOfTime } from '../../lib/core/calendar.js';
import {
  DEFAULT_SPEED,
  SPEEDS,
  createSession,
  createSimulationClock,
  defaultIndex,
  frameState,
  oppositionList,
} from '../../lib/core/retrograde-state.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { placeFixed } from '../../lib/render/fixed-label.js';
import { drawSkyScene, skyLayout } from '../../lib/render/retrograde-sky-scene.js';
import { drawTopScene, topLayout } from '../../lib/render/retrograde-top-scene.js';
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
const { numberFormat, formatNumber } = pageNumbers();

/** The illustrative star fields: this seed above, this seed plus the opposition for the sky. */
const STAR_SEED = 20261213;
const STAR_COUNT = { top: 220, sky: 180 };
const METRES_PER_MILLION_KM = 1e9;
const DEGREES = 180 / Math.PI;
/** A tick number closer than this to an edge of the sky view is left out, logical pixels. */
const TICK_ROOM = { side: 20, top: 30, bottom: 34 };
/** Where the history in the explanation was read. */
const SOURCES = [
  ['pennState', 'https://courses.ems.psu.edu/astro801/content/l2_p4.html'],
  ['weberState', 'https://physics.weber.edu/Schroeder/Ua/BeforeCopernicus.html'],
  [
    'virginia',
    'https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/MarsLineOfSight/mars_sight.html',
  ],
];
const MARKERS = /** @type {const} */ (['station1', 'opposition', 'station2']);
const OTHERS = ['jupiter', 'saturn'];

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-010');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);

document.title = t('sim010.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#scale-top', 'scale'],
  ['#scale-sky', 'skyScale'],
  ['#symbols', 'symbols'],
  ['#frame', 'frame'],
  ['#inner-planets', 'innerPlanets'],
  ['[data-testid="label-jupiter"]', 'label.jupiter'],
  ['[data-testid="label-saturn"]', 'label.saturn'],
  ['#view-top-heading', 'view.top'],
  ['#view-sky-heading', 'view.sky'],
  ['#axis-latitude', 'axis.lat'],
  ['#axis-longitude', 'axis.lon'],
  ['[data-region="legend"]', 'legend'],
  ['#opposition-label', 'opposition.select'],
  ['#lines-label', 'lines'],
  ['[data-testid="step"]', 'step'],
  ['#panel-heading', 'panel.heading'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-what', 'explain.what'],
  ['#explain-geocentric', 'explain.geocentric'],
  ['#explain-heliocentric', 'explain.heliocentric'],
  ['#explain-history', 'explain.history'],
  ['#accuracy', 'accuracy'],
  ['[data-testid="link-models"]', 'link.models'],
  ['[data-testid="link-moons"]', 'link.moons'],
  ['#sources-heading', 'sources.heading'],
  ['[data-testid="label-ecliptic"]', 'label.ecliptic'],
]) {
  find(selector).textContent = t(`sim010.${key}`);
}
byTestId('stage').setAttribute('aria-label', t('sim010.stage.top'));
byTestId('sky').setAttribute('aria-label', t('sim010.stage.sky'));
for (const name of ['sun', 'earth', 'mars']) {
  byTestId(`label-${name}`).textContent = t(`sim010.label.${name}`);
}
byTestId('label-sky-mars').textContent = t('sim010.label.mars');
find('#sources').append(
  ...SOURCES.map(([key, href]) =>
    el('li', {}, [el('a', { href, text: t(`sim010.source.${key}`) })]),
  ),
);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });

/** The longest date of each month, so that no date can change the height of a row. */
const longestDates = Array.from({ length: 12 }, (_, i) =>
  formatDate({ year: 2028, month: i + 1, day: 28 }, t),
);
/** @param {string} key */
const dateRow = (key) => ({
  key,
  labelKey: `sim010.panel.${key}`,
  type: /** @type {const} */ ('text'),
  reserve: longestDates,
});

const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    dateRow('date'),
    {
      key: 'distance',
      labelKey: 'sim010.panel.distance',
      unitKey: 'units.millionKm',
      decimals: 1,
    },
    { key: 'longitude', labelKey: 'sim010.panel.longitude', unitKey: 'units.degree', decimals: 1 },
    {
      key: 'motion',
      labelKey: 'sim010.panel.motion',
      type: 'text',
      reserve: ['direct', 'retrograde', 'station'].map((motion) => t(`sim010.motion.${motion}`)),
    },
    dateRow('opposition'),
    dateRow('station1'),
    dateRow('station2'),
    { key: 'days', labelKey: 'sim010.panel.days', unitKey: 'units.day', decimals: 0 },
    { key: 'arc', labelKey: 'sim010.panel.arc', unitKey: 'units.degree', decimals: 1 },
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
  onSeek: (offset) => session.scrub(offset),
  scrubStep: SECONDS_PER_DAY,
  scrubLabelKey: 'sim010.scrub',
  formatScrub: (offset) => formatDate(dateOfTime(session.getState().window.start + offset), t),
});
find('#playback').append(playback.element);

// The time scale: the slider holds the index of a step. It sits beside the playback buttons,
// ahead of the date scrub, so that the keyboard meets the controls in the order they are seen.
const speeds = /** @type {readonly number[]} */ (SPEEDS);
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim010.speed',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(DEFAULT_SPEED),
  decimals: 0,
  readoutWidth: 12,
  toValue: (position) => speeds[position],
  format: (days) => t('sim010.timescale', { days: formatNumber(days, 0) }),
  onInput: (days) => session.setSpeed(days),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
speed.element.querySelector('.value')?.setAttribute('data-testid', 'timescale');
playback.element.querySelector('.playback-buttons')?.after(speed.element);

const select = byTestId('opposition');
select.append(
  ...oppositionList().map(({ date }, index) =>
    el('option', { value: String(index), text: formatDate(date, t) }),
  ),
);
select.addEventListener('change', () => session.choose(Number(select.value)));
const lines = byTestId('lines-switch');
lines.addEventListener('change', () => session.setLines(lines.checked));
const step = byTestId('step');
step.hidden = !reducedMotion;
step.addEventListener('click', () => session.step());

// ---- Pictures ----
const views = {
  top: { canvas: byTestId('stage'), size: { width: 0, height: 0 }, seed: 0, stars: [] },
  sky: { canvas: byTestId('sky'), size: { width: 0, height: 0 }, seed: 0, stars: [] },
};
let current = session.getState();

/**
 * Fits a canvas to its box and gives it the star field of its seed.
 * @param {'top' | 'sky'} name
 * @param {number} seed
 */
function prepare(name, seed) {
  const view = /** @type {any} */ (views[name]);
  const rect = view.canvas.getBoundingClientRect();
  if (rect.width !== view.size.width || rect.height !== view.size.height || seed !== view.seed) {
    view.size = { width: rect.width, height: rect.height };
    view.seed = seed;
    view.stars = generateStars({ seed, count: STAR_COUNT[name], ...view.size });
  }
  const ctx = fitCanvas(view.canvas, { ...view.size, dpr: window.devicePixelRatio });
  return { ctx, size: view.size, stars: view.stars };
}

/**
 * Shows a label at its one fixed offset from what it names. It never moves out of the way of
 * anything; what reaches past the edge of the view is clipped.
 * @param {string} id
 * @param {import('../../lib/render/fixed-label.js').Anchor | undefined} anchor
 */
function putLabel(id, anchor) {
  const label = byTestId(`label-${id}`);
  label.hidden = anchor === undefined;
  if (!anchor) return;
  const { x, y } = placeFixed(anchor, { width: label.offsetWidth, height: label.offsetHeight });
  label.style.transform = `translate(${x}px, ${y}px)`;
}

/**
 * The numbers of the two axes. They are not labels of objects: the label switch leaves them.
 * @param {ReturnType<typeof skyLayout>['ticks']} ticks
 * @param {{ width: number, height: number }} size
 */
function drawTicks(ticks, size) {
  /** @param {number} value @param {string} axis @param {string} place */
  const number = (value, axis, place) => {
    const node = el('span', {
      class: `tick tick-${axis}`,
      text: `${formatNumber(value, 0)}${t('units.degree')}`,
    });
    node.style.cssText = place;
    return node;
  };
  const longitude = ticks.longitude
    .filter(({ x }) => x >= TICK_ROOM.side && x <= size.width - TICK_ROOM.side)
    .map(({ value, x }) => number(value, 'longitude', `left: ${x}px`));
  const latitude = ticks.latitude
    .filter(({ y }) => y >= TICK_ROOM.top && y <= size.height - TICK_ROOM.bottom)
    .map(({ value, y }) => number(value, 'latitude', `top: ${y}px`));
  find('#ticks').replaceChildren(...longitude, ...latitude);
}

function drawViews() {
  const top = prepare('top', STAR_SEED);
  drawTopScene(top.ctx, current, top.size, top.stars);
  for (const anchor of topLayout(current, top.size).labels) putLabel(anchor.name, anchor);

  const sky = prepare('sky', STAR_SEED + current.index);
  drawSkyScene(sky.ctx, current, sky.size, sky.stars);
  const layout = skyLayout(current, sky.size);
  drawTicks(layout.ticks, sky.size);
  const anchors = new Map(layout.labels.map((label) => [label.name, label]));
  putLabel('sky-mars', anchors.get('mars'));
  putLabel('ecliptic', anchors.get('ecliptic'));
  for (const name of OTHERS) putLabel(name, anchors.get(name));
  for (const kind of MARKERS) {
    const marker = layout.markers.find((m) => m.kind === kind);
    if (marker) {
      byTestId(`label-${kind}`).replaceChildren(
        el('span', { text: t(`sim010.label.${kind}`) }),
        el('span', { text: t('sim010.label.date', marker.date) }),
      );
    }
    putLabel(kind, anchors.get(kind));
  }
}

/**
 * Shows one state: panel, controls and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  panel.setText('date', formatDate(state.date, t));
  panel.setValue('distance', state.distance / METRES_PER_MILLION_KM);
  panel.setValue('longitude', state.longitude * DEGREES);
  panel.setText('motion', t(`sim010.motion.${state.motion}`));
  panel.setText('opposition', formatDate(state.dates.opposition, t));
  panel.setText('station1', formatDate(state.dates.firstStation, t));
  panel.setText('station2', formatDate(state.dates.secondStation, t));
  panel.setValue('days', state.apparition.duration / SECONDS_PER_DAY);
  panel.setValue('arc', state.apparition.arc * DEGREES);

  select.value = String(state.index);
  lines.checked = state.linesKept;
  speed.setPosition(speeds.indexOf(state.speedDays));
  step.disabled = !state.canStep;
  playback.refresh();
  drawViews();
}

session.subscribe(() => show(session.getState()));
show(current);
const resized = new ResizeObserver(drawViews);
for (const { canvas } of Object.values(views)) resized.observe(canvas);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
// It feeds the session, which passes the time on to the clock.
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim010: {
    clock,
    session,
    panel,
    topLayout: () => topLayout(current, views.top.size),
    skyLayout: () => skyLayout(current, views.sky.size),
    /**
     * Shows video frame n for a set of parameters, independently of the live clock and of
     * the label switch: labels are shown unless the parameters say otherwise.
     * @param {Partial<Parameters<typeof frameState>[0]> & { offset: number, labels?: boolean }}
     *   parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      const state = frameState({ index: defaultIndex(), ...parameters }, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
