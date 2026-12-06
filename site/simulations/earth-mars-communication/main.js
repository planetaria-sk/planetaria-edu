// SIM-001, Earth-Mars communication: wires the state, the renderer and the interface kit.
// Every user-facing string comes from a locale file.
import { dateOfTime } from '../../lib/core/calendar.js';
import {
  DEFAULT_ORBITAL_DAYS,
  ORBITAL_STEPS,
  STATUSES,
  createSession,
  createSimulationClock,
  frameState,
  signalRate,
} from '../../lib/core/earth-mars-state.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { drawScene, pathCrossesGlow, sceneLayout } from '../../lib/render/earth-mars-scene.js';
import { LABEL_GAP, placeFixed } from '../../lib/render/labels.js';
import { generateStars } from '../../lib/render/starfield.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

const STAR_SEED = 20261202;
const STAR_COUNT = 260;
const SECONDS_PER_MINUTE = 60;
const METRES_PER_MILLION_KM = 1e9;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-001');
const t = i18n.t;

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

document.title = t('sim001.title');
setText('[data-region="title"]', t('sim001.title'));
setText('[data-region="kind"]', t('sim001.kind'));
setText('[data-region="scale"]', t('sim001.scale'));
setText('[data-testid="send"]', t('sim001.send'));
setText('[data-testid="step"]', t('sim001.step'));
setText('#sun-label', t('sim001.sunSwitch'));
setText('[data-testid="preset-nearest"]', t('sim001.preset.nearest'));
setText('[data-testid="preset-farthest"]', t('sim001.preset.farthest'));
setText('#panel-heading', t('sim001.panel.heading'));
setText('#timescale-heading', t('sim001.timescale.heading'));
setText('#planets-move', t('sim001.note.planetsMove'));
find('[data-region="presets"]').setAttribute('aria-label', t('sim001.preset.group'));
byTestId('stage').setAttribute('aria-label', t('sim001.stage'));
for (const name of ['sun', 'earth', 'mars']) {
  byTestId(`label-${name}`).textContent = t(`sim001.label.${name}`);
}

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });

for (const room of document.querySelectorAll('[data-note]')) {
  room.textContent = t(`sim001.note.${room.getAttribute('data-note')}`);
}

const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    { key: 'date', labelKey: 'sim001.panel.date', type: 'text' },
    { key: 'distance', labelKey: 'sim001.panel.distance', unitKey: 'units.millionKm', decimals: 1 },
    { key: 'oneWay', labelKey: 'sim001.panel.oneWay', unitKey: 'units.minute', decimals: 1 },
    { key: 'roundTrip', labelKey: 'sim001.panel.roundTrip', unitKey: 'units.minute', decimals: 1 },
    {
      key: 'status',
      labelKey: 'sim001.panel.status',
      type: 'text',
      reserve: STATUSES.map((status) => t(`sim001.status.${status}`)),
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
  scrubLabelKey: 'sim001.scrub',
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
  labelKey: 'sim001.speed',
  unitKey: 'units.dayPerSecond',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(DEFAULT_ORBITAL_DAYS),
  decimals: 0,
  // One character more than "100": digit widths differ between fonts.
  readoutWidth: 4,
  toValue: (position) => speeds[position],
  onInput: (days) => session.setOrbitalSpeed(days),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
playback.element.querySelector('.playback-buttons')?.after(speed.element);

const send = byTestId('send');
const step = byTestId('step');
const sunSwitch = byTestId('sun-switch');
step.hidden = !reducedMotion;
send.addEventListener('click', () => session.send());
step.addEventListener('click', () => session.step());
sunSwitch.addEventListener('change', () => session.setSunEffects(sunSwitch.checked));
for (const name of /** @type {const} */ (['nearest', 'farthest'])) {
  byTestId(`preset-${name}`).addEventListener('click', () => session.preset(name));
}

/** @param {number} days */
const orbitalText = (days) => t('sim001.timescale.orbital', { days: formatNumber(days, 0) });
setText('[data-testid="scale-orbital"] .timescale-room', orbitalText(Math.max(...speeds)));
// The signal scale is fixed by the model; the orbital scale is stated from the state.
setText(
  '[data-testid="scale-signal"] .timescale-text',
  t('sim001.timescale.signal', { minutes: formatNumber(signalRate() / SECONDS_PER_MINUTE, 0) }),
);

// ---- Picture ----
const canvas = byTestId('stage');
let current = session.getState();
let size = { width: 0, height: 0 };
/** @type {import('../../lib/render/starfield.js').Star[]} */
let stars = [];

/**
 * Shows a body's label at its one fixed offset from it.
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
  const { sun, earth, mars } = sceneLayout(current, size);
  // The Sun's label starts at the edge of the glow, without the gap of the other labels.
  putLabel('sun', { ...sun, radius: sun.glowRadius - LABEL_GAP, side: 'below' });
  putLabel('earth', { ...earth, side: 'upperRight' });
  putLabel('mars', { ...mars, side: 'lowerRight' });
}

/**
 * Shows one state: panel, controls, notes and picture.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  panel.setText('date', formatDate(state.date, t));
  panel.setValue('distance', state.distance / METRES_PER_MILLION_KM);
  panel.setValue('oneWay', state.oneWay / SECONDS_PER_MINUTE);
  panel.setValue('roundTrip', state.roundTrip / SECONDS_PER_MINUTE);
  panel.setText('status', t(`sim001.status.${state.status}`));

  send.disabled = !state.canSend;
  step.disabled = !state.canStep;
  sunSwitch.checked = state.sunEffects;
  speed.setPosition(speeds.indexOf(state.orbitalDays));
  setText('[data-testid="scale-orbital"] .timescale-text', orbitalText(state.orbitalDays));
  for (const name of ['nearest', 'farthest']) {
    byTestId(`preset-${name}`).setAttribute('aria-pressed', String(state.preset === name));
  }
  const note = state.note ? t(`sim001.note.${state.note}`) : '';
  const glow = state.signal !== null && pathCrossesGlow(state.signal.from, state.signal.to);
  // Written only on change, so that a screen reader hears each note once.
  for (const [id, text] of [
    ['link-note', note],
    ['glow-note', glow ? t('sim001.note.glow') : ''],
  ]) {
    if (byTestId(id).textContent !== text) byTestId(id).textContent = text;
  }
  for (const name of ['orbital', 'signal']) {
    const line = byTestId(`scale-${name}`);
    const active = state.scale === name;
    line.dataset.active = String(active);
    line.querySelector('.timescale-active').textContent = active
      ? t('sim001.timescale.active')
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
  sim001: {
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
