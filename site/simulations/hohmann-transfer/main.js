// SIM-002, the transfer to Mars: wires the state, the renderer and the interface kit.
// Every user-facing string comes from a locale file.
import { dateOfTime } from '../../lib/core/calendar.js';
import {
  DEFAULT_ORBITAL_DAYS,
  ORBITAL_STEPS,
  STATUSES,
  WAITING_DAYS,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/transfer-state.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { WINDOW_LIMIT, idealHohmann } from '../../lib/physics/launch-windows.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { LABEL_GAP, placeFixed } from '../../lib/render/labels.js';
import { generateStars } from '../../lib/render/starfield.js';
import { drawScene, sceneLayout } from '../../lib/render/transfer-scene.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

const STAR_SEED = 20261203;
const STAR_COUNT = 260;
const SECONDS_PER_MINUTE = 60;
const METRES_PER_MILLION_KM = 1e9;
const DEGREES = 180 / Math.PI;
/** The widest angle the row of Mars reserves room for (it never exceeds 180). */
const WIDEST_DEGREES = 188;
/** The widest day count the window row reserves room for. */
const WIDEST_DAYS = 888;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-002');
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

document.title = t('sim002.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-region="scale"]', 'scale'],
  ['[data-testid="step"]', 'step'],
  ['#panel-heading', 'panel.heading'],
  ['#compare-heading', 'compare.heading'],
  ['#compare-ideal', 'compare.ideal'],
  ['#compare-flight', 'compare.flight'],
  ['#compare-time', 'compare.time'],
  ['#compare-phase', 'compare.phase'],
  ['#compare-repeat', 'compare.repeat'],
  ['#compare-note', 'compare.note'],
  ['#explain-heading', 'explain.heading'],
  ['#window-what', 'window.what'],
  ['#idealised', 'idealised'],
  ['#window-wider', 'window.wider'],
  ['#timescale-heading', 'timescale.heading'],
]) {
  setText(selector, t(`sim002.${key}`));
}
// The limit of a window is stated with the number the model searches with.
setText('#window-limit', t('sim002.window.limit', { limit: formatNumber(WINDOW_LIMIT / 1000, 1) }));
byTestId('stage').setAttribute('aria-label', t('sim002.stage'));
for (const name of ['sun', 'earth', 'mars', 'ship']) {
  byTestId(`label-${name}`).textContent = t(`sim002.label.${name}`);
}

/** A whole number of days or degrees with its unit, or the "no value" label. */
const days = (/** @type {number | null} */ n) =>
  n === null ? t('panel.noValue') : `${formatNumber(n, 0)}\u00a0${t('units.day')}`;
const degrees = (/** @type {number | null} */ radians) =>
  radians === null
    ? t('panel.noValue')
    : `${formatNumber(radians * DEGREES, 0)}${t('units.degree')}`;

const ideal = idealHohmann();
byTestId('cmp-time-ideal').textContent = days(ideal.transferTime / SECONDS_PER_DAY);
byTestId('cmp-phase-ideal').textContent = degrees(ideal.phaseAngle);
byTestId('cmp-repeat-ideal').textContent = days(ideal.synodicPeriod / SECONDS_PER_DAY);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });

/** @param {{ kind: string, days: number | null }} row */
const windowText = ({ kind, days: left }) =>
  t(`sim002.window.${kind}`, left === null ? {} : { days: formatNumber(left, 0) });

/** @param {{ side: string, degrees: number }} mars */
const marsText = ({ side, degrees: angle }) =>
  t(`sim002.phase.${side}`, { degrees: formatNumber(angle, 0) });

const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    { key: 'date', labelKey: 'sim002.panel.date', type: 'text' },
    {
      key: 'window',
      labelKey: 'sim002.panel.window',
      type: 'text',
      reserve: [
        windowText({ kind: 'opensIn', days: WIDEST_DAYS }),
        windowText({ kind: 'closesIn', days: WIDEST_DAYS }),
        windowText({ kind: 'none', days: null }),
      ],
    },
    {
      key: 'phase',
      labelKey: 'sim002.panel.phase',
      type: 'text',
      reserve: ['ahead', 'behind'].map((side) => marsText({ side, degrees: WIDEST_DEGREES })),
    },
    { key: 'elapsed', labelKey: 'sim002.panel.elapsed', unitKey: 'units.day', decimals: 0 },
    { key: 'total', labelKey: 'sim002.panel.total', unitKey: 'units.day', decimals: 0 },
    { key: 'distance', labelKey: 'sim002.panel.distance', unitKey: 'units.millionKm', decimals: 1 },
    { key: 'oneWay', labelKey: 'sim002.panel.oneWay', unitKey: 'units.minute', decimals: 1 },
    { key: 'roundTrip', labelKey: 'sim002.panel.roundTrip', unitKey: 'units.minute', decimals: 1 },
    {
      key: 'status',
      labelKey: 'sim002.panel.status',
      type: 'text',
      reserve: STATUSES.map((status) => t(`sim002.status.${status}`)),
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
  onSeek: (time) => session.scrub(time),
  scrubStep: SECONDS_PER_DAY,
  scrubLabelKey: 'sim002.scrub',
  formatScrub: (time) => formatDate(dateOfTime(time), t),
});
find('#playback').append(playback.element);

// The orbital speed: the slider holds the index of a step. It sits beside the playback buttons,
// ahead of the date scrub, so that the keyboard meets the controls in the order they are seen.
const speeds = /** @type {readonly number[]} */ (ORBITAL_STEPS);
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim002.speed',
  unitKey: 'units.dayPerSecond',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(DEFAULT_ORBITAL_DAYS),
  decimals: 0,
  // One character more than "100": digit widths differ between fonts.
  readoutWidth: 4,
  toValue: (position) => speeds[position],
  onInput: (value) => session.setOrbitalSpeed(value),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
playback.element.querySelector('.playback-buttons')?.after(speed.element);

const launch = byTestId('launch');
const step = byTestId('step');
step.hidden = !reducedMotion;
launch.addEventListener('click', () => {
  if (current.canCancel) session.cancel();
  else session.launch();
});
step.addEventListener('click', () => session.step());

/** @param {number} value */
const orbitalText = (value) => t('sim002.timescale.orbital', { days: formatNumber(value, 0) });
setText('[data-testid="scale-orbital"] .timescale-room', orbitalText(Math.max(...speeds)));
setText(
  '[data-testid="scale-waiting"] .timescale-text',
  t('sim002.timescale.waiting', { days: formatNumber(WAITING_DAYS, 0) }),
);

// ---- Picture ----
const canvas = byTestId('stage');
let current = session.getState();
let size = { width: 0, height: 0 };
/** @type {import('../../lib/render/starfield.js').Star[]} */
let stars = [];

/**
 * Shows a label at its one fixed offset from what it names.
 * @param {string} name
 * @param {import('../../lib/render/labels.js').Anchor} anchor
 */
function putLabel(name, anchor) {
  const label = byTestId(`label-${name}`);
  const extent = { width: label.offsetWidth, height: label.offsetHeight };
  const { x, y } = placeFixed(anchor, extent, size);
  label.style.transform = `translate(${x}px, ${y}px)`;
}

function drawStage() {
  const rect = canvas.getBoundingClientRect();
  if (rect.width !== size.width || rect.height !== size.height) {
    size = { width: rect.width, height: rect.height };
    stars = generateStars({ seed: STAR_SEED, count: STAR_COUNT, ...size });
  }
  const ctx = fitCanvas(canvas, { ...size, dpr: window.devicePixelRatio });
  drawScene(ctx, current, size, stars);
  const { sun, earth, mars, ship } = sceneLayout(current, size);
  // The Sun's label starts at the edge of the glow, without the gap of the other labels.
  putLabel('sun', { ...sun, radius: sun.glowRadius - LABEL_GAP, side: 'below' });
  // The label of Mars stands above, so that on arrival it is clear of the ship's below.
  putLabel('earth', { ...earth, side: 'upperRight' });
  putLabel('mars', { ...mars, side: 'upperRight' });
  byTestId('label-ship').hidden = ship === null;
  if (ship) putLabel('ship', { ...ship, side: 'lowerRight' });
}

/**
 * Shows one state: panel, controls, comparison and picture.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  /** @param {string} key @param {number | null} value @param {number} unit */
  const put = (key, value, unit) => panel.setValue(key, value === null ? null : value / unit);
  panel.setText('date', formatDate(state.date, t));
  panel.setText('window', windowText(state.window));
  panel.setText('phase', marsText(state.marsRelative));
  // Whole days gone by.
  panel.setValue(
    'elapsed',
    state.elapsed === null ? null : Math.floor(state.elapsed / SECONDS_PER_DAY + 1e-9),
  );
  put('total', state.total, SECONDS_PER_DAY);
  put('distance', state.distance, METRES_PER_MILLION_KM);
  put('oneWay', state.oneWay, SECONDS_PER_MINUTE);
  put('roundTrip', state.roundTrip, SECONDS_PER_MINUTE);
  panel.setText('status', t(`sim002.status.${state.status}`));

  byTestId('cmp-time-flight').textContent = days(
    state.total === null ? null : state.total / SECONDS_PER_DAY,
  );
  byTestId('cmp-phase-flight').textContent = degrees(state.departurePhase);
  byTestId('cmp-repeat-flight').textContent = days(state.interval);

  launch.textContent = t(state.canCancel ? 'sim002.cancel' : 'sim002.launch');
  launch.disabled = !state.canLaunch && !state.canCancel;
  step.disabled = !state.canStep;
  speed.setPosition(speeds.indexOf(state.orbitalDays));
  setText('[data-testid="scale-orbital"] .timescale-text', orbitalText(state.orbitalDays));
  for (const name of ['orbital', 'waiting']) {
    const line = byTestId(`scale-${name}`);
    const active = state.scale === name;
    line.dataset.active = String(active);
    line.querySelector('.timescale-active').textContent = active
      ? t('sim002.timescale.active')
      : '';
  }
  drawStage();
}

session.subscribe(() => show(session.getState()));
show(current);
new ResizeObserver(drawStage).observe(canvas);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
// It feeds the session, which passes the time on to the clock.
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim002: {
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
      const state = frameState(parameters, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
