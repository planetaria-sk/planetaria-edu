// SIM-004, Newton's cannon: wires the state, the renderer and the interface kit. Every
// user-facing string comes from a locale file.
import {
  CIRCULAR_SPEED,
  ESCAPE_SPEED,
  LAUNCH_ALTITUDE,
  PRESET_IDS,
  createSession,
  createSimulationClock,
  fallOf,
  frameState,
  speedOf,
} from '../../lib/core/cannon-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { EARTH_MEAN_RADIUS, SEA_LEVEL_SPEED_OF_SOUND } from '../../lib/physics/constants.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  LABEL_NAMES,
  MOUNTAIN,
  SHOT_COLOURS,
  drawScene,
  sceneLayout,
  stageLabels,
} from '../../lib/render/cannon-scene.js';
import { generateStars } from '../../lib/render/starfield.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber, formatQuantity } = pageNumbers();

const STAR_SEED = 20261205;
const STAR_COUNT = 260;
const METRES_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;
const KMH_PER_METRE_PER_SECOND = 3.6;
/** How many steps the time slider has over a run. */
const SCRUB_STEPS = 1000;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-004');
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

const kmh = (/** @type {number} */ speed) =>
  formatQuantity(speed * KMH_PER_METRE_PER_SECOND, 0, t('sim004.unit.kmPerHour'));
const kms = (/** @type {number} */ speed, decimals = 2) =>
  formatQuantity(speed / METRES_PER_KM, decimals, t('sim004.unit.kmPerSecond'));

/** The name a speed has on its button, if it has one, and the speed itself, which the stage shows. */
const NAMES = {
  car: { name: t('sim004.preset.car'), speed: kmh(speedOf('car')) },
  plane: { name: t('sim004.preset.plane'), speed: kmh(speedOf('plane')) },
  mach3: { name: t('sim004.preset.mach3'), speed: kmh(speedOf('mach3')) },
  mach10: { name: t('sim004.preset.mach10'), speed: kmh(speedOf('mach10')) },
  circular: { name: t('sim004.preset.circular'), speed: kms(CIRCULAR_SPEED) },
  tenKm: { name: null, speed: kms(speedOf('tenKm'), 0) },
  escape: { name: t('sim004.preset.escape'), speed: kms(ESCAPE_SPEED) },
  thirteenKm: { name: null, speed: kms(speedOf('thirteenKm'), 0) },
};

document.title = t('sim004.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-testid="step"]', 'step'],
  ['#presets-heading', 'presets'],
  ['[data-testid="moon-note"]', 'moon'],
  ['[data-testid="escape-note"]', 'escape'],
  ['[data-testid="clear"]', 'clear'],
  ['#panel-heading', 'panel.heading'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-idea', 'explain.idea'],
  ['#explain-speeds', 'explain.speeds'],
  ['#explain-model', 'explain.model'],
  ['#explain-drawing', 'explain.drawing'],
  ['#sources-heading', 'sources'],
  ['#source-earth', 'source.earth'],
  ['#source-gm', 'source.gm'],
  ['#source-sound', 'source.sound'],
]) {
  setText(selector, t(`sim004.${key}`));
}
// How many times the drawn mountain is higher than the launch altitude, from the drawing's own
// mapping.
const exaggeration = (MOUNTAIN * EARTH_MEAN_RADIUS) / LAUNCH_ALTITUDE;
setText(
  '[data-region="scale"]',
  t('sim004.scale', {
    altitude: formatNumber(LAUNCH_ALTITUDE / METRES_PER_KM, 0),
    factor: formatNumber(Math.round(exaggeration / 10) * 10, 0),
  }),
);
setText(
  '[data-region="assumptions"]',
  t('sim004.assumptions', {
    radius: formatNumber(EARTH_MEAN_RADIUS / METRES_PER_KM, 0),
    sound: formatNumber(SEA_LEVEL_SPEED_OF_SOUND, 2),
  }),
);
byTestId('stage').setAttribute('aria-label', t('sim004.stage'));

// The falls the page speaks of, as the model has them: over the round Earth and over a flat one.
const fall = (/** @type {string} */ preset) =>
  /** @type {NonNullable<ReturnType<typeof fallOf>>} */ (fallOf(preset));
const altitude = formatNumber(LAUNCH_ALTITUDE / METRES_PER_KM, 0);
const seconds = (/** @type {number} */ time) => formatNumber(time, 1);
const kilometres = (/** @type {number} */ distance) => formatNumber(distance / METRES_PER_KM, 1);
setText(
  '[data-testid="car-note"]',
  t('sim004.note.car', { altitude, time: seconds(fall('car').flat.time) }),
);
setText(
  '[data-testid="flat-note"]',
  t('sim004.note.flat', {
    round: seconds(fall('mach10').round.time),
    flat: seconds(fall('mach10').flat.time),
  }),
);
/** What the labels say that no locale file can say alone. */
const LABEL_TEXTS = {
  height: t('sim004.label.height', { altitude }),
  flat: t('sim004.label.flat', {
    round: kilometres(fall('mach10').round.distance),
    flat: kilometres(fall('mach10').flat.distance),
  }),
};

/** @param {string} name A label of the stage. */
const stageLabel = (name) => byTestId(`label-${name}`);
for (const name of LABEL_NAMES) {
  const preset = name.startsWith('shot-')
    ? /** @type {keyof typeof NAMES} */ (name.slice(5))
    : null;
  if (preset) {
    stageLabel(name).textContent = NAMES[preset].speed;
    stageLabel(name).style.color = SHOT_COLOURS[preset];
  } else if (name.startsWith('continues-')) {
    stageLabel(name).textContent = t('sim004.label.continues');
  } else if (name === 'height' || name === 'flat') {
    stageLabel(name).textContent = LABEL_TEXTS[name];
  } else if (name !== 'scale' && name !== 'stretch') {
    // The length of the scale bar and the stretch of the heights follow the drawing.
    stageLabel(name).textContent = t(`sim004.label.${name}`);
  }
}

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });
let current = session.getState();

const buttons = PRESET_IDS.map((preset) => {
  const { name, speed } = NAMES[preset];
  const button = el(
    'button',
    { type: 'button', class: 'preset', 'data-testid': `preset-${preset}` },
    (name ? [name, speed] : [speed]).map((text) => el('span', { text })),
  );
  button.style.setProperty('--shot', SHOT_COLOURS[preset]);
  button.addEventListener('click', () => session.choose(preset));
  return { preset, button };
});
// The note on the Moon stands after the speeds, under the row of the escape speed.
find('.preset-grid').prepend(...buttons.map(({ button }) => button));

const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    {
      key: 'speed',
      labelKey: 'sim004.panel.speed',
      unitKey: 'sim004.unit.kmPerSecond',
      decimals: 3,
    },
    {
      key: 'circular',
      labelKey: 'sim004.panel.circular',
      unitKey: 'sim004.unit.kmPerSecond',
      decimals: 2,
    },
    {
      key: 'escape',
      labelKey: 'sim004.panel.escape',
      unitKey: 'sim004.unit.kmPerSecond',
      decimals: 2,
    },
    {
      key: 'type',
      labelKey: 'sim004.panel.type',
      type: 'text',
      reserve: ['impact', 'circle', 'ellipse', 'parabola', 'hyperbola'].map((kind) =>
        t(`sim004.type.${kind}`),
      ),
    },
    // Five digits: a slow fall is an ellipse very close to a straight line, and still not a
    // parabola.
    { key: 'eccentricity', labelKey: 'sim004.panel.eccentricity', decimals: 5 },
    { key: 'perigee', labelKey: 'sim004.panel.perigee', unitKey: 'sim004.unit.km', decimals: 0 },
    { key: 'apogee', labelKey: 'sim004.panel.apogee', unitKey: 'sim004.unit.km', decimals: 0 },
    { key: 'period', labelKey: 'sim004.panel.period', unitKey: 'units.minute', decimals: 1 },
  ],
});
find('#panel').append(panel.element);

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

/**
 * The time since the shot on the live clock: seconds for a short fall, minutes for everything
 * longer. The session is asked, since the slider hears of a new speed before the page does.
 */
function timeText(/** @type {number} */ time) {
  return session.getState().kind === 'impact'
    ? formatQuantity(time, 1, t('units.second'))
    : formatQuantity(time / SECONDS_PER_MINUTE, 1, t('units.minute'));
}

const playback = createPlaybackControls({
  numberFormat,
  clock,
  t,
  onReset: () => {
    labels.reset();
    session.reset();
  },
  scrubLabelKey: 'sim004.scrub',
  formatScrub: timeText,
  // A position a millionth of the run from its end is the end.
  onSeek: (time) => {
    const { duration } = session.getState();
    session.scrub(duration - time < duration * 1e-6 ? duration : time);
  },
});
find('#playback').append(playback.element);
/** @type {HTMLInputElement} */
const scrub = /** @type {any} */ (playback.element.querySelector('[data-testid="scrub"]'));
scrub.closest('.slider')?.classList.add('time');

const step = byTestId('step');
step.hidden = !reducedMotion;
playback.element.classList.toggle('stepping', reducedMotion);
playback.element.append(step);
step.addEventListener('click', () => session.step());

const clear = byTestId('clear');
clear.addEventListener('click', () => session.clearShots());

// ---- Picture ----
const canvas = byTestId('stage');
let size = { width: 0, height: 0 };
/** @type {import('../../lib/render/starfield.js').Star[]} */
let stars = [];

/** @param {ReturnType<typeof sceneLayout>} layout */
function placeLabels(layout) {
  for (const name of LABEL_NAMES) stageLabel(name).hidden = !Object.hasOwn(layout.anchors, name);
  if (layout.closeUp) {
    const { bar, stretch } = layout.closeUp;
    stageLabel('scale').textContent = formatQuantity(bar.km, 0, t('sim004.unit.km'));
    stageLabel('stretch').textContent = t('sim004.label.stretch', {
      factor: formatNumber(stretch, Number.isInteger(stretch) ? 0 : 1),
    });
  }
  const extents = Object.fromEntries(
    LABEL_NAMES.filter((name) => !stageLabel(name).hidden).map((name) => {
      const { offsetWidth: width, offsetHeight: height } = stageLabel(name);
      return [name, { width, height }];
    }),
  );
  for (const [name, { x, y }] of Object.entries(stageLabels(layout, extents))) {
    stageLabel(name).style.transform = `translate(${x}px, ${y}px)`;
  }
}

function drawStage() {
  const { width, height } = canvas.getBoundingClientRect();
  const ctx = fitCanvas(canvas, { width, height, dpr: window.devicePixelRatio });
  if (width !== size.width || height !== size.height) {
    size = { width, height };
    stars = generateStars({ seed: STAR_SEED, count: STAR_COUNT, ...size });
  }
  drawScene(ctx, current, size, stars);
  placeLabels(sceneLayout(current, size));
}

/** The time slider spans the run of the speed shown. */
function fitScrub() {
  const { duration, time } = current;
  if (scrub.max !== String(duration)) {
    scrub.max = String(duration);
    // A hair under a thousandth, so that rounding never leaves the end beyond the last step.
    scrub.step = String((duration / SCRUB_STEPS) * (1 - 1e-12));
    playback.refresh();
  }
  return time;
}

/**
 * Shows one state: controls, panel and picture.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  const { path, kind } = state;
  const height = (/** @type {number} */ radius) => (radius - path.surfaceRadius) / METRES_PER_KM;
  panel.setValue('speed', state.speed / METRES_PER_KM);
  panel.setValue('circular', CIRCULAR_SPEED / METRES_PER_KM);
  panel.setValue('escape', ESCAPE_SPEED / METRES_PER_KM);
  panel.setText('type', t(`sim004.type.${kind}`));
  panel.setValue('eccentricity', path.eccentricity);
  // The perigee of a path that lands lies under the ground: it has no height.
  panel.setValue('perigee', kind === 'impact' ? null : height(path.perigeeRadius));
  panel.setValue('apogee', path.apogeeRadius === null ? null : height(path.apogeeRadius));
  panel.setValue('period', path.period === null ? null : path.period / SECONDS_PER_MINUTE);

  for (const { preset, button } of buttons) {
    button.setAttribute('aria-pressed', String(preset === state.preset));
  }
  clear.disabled = state.fired.length === 0;
  step.disabled = !state.canStep;
  setText(
    '[data-testid="scale-time"]',
    kind === 'impact'
      ? t('sim004.timescale.fall', { seconds: formatNumber(state.timeScale, 0) })
      : t('sim004.timescale.orbit', {
          minutes: formatNumber(state.timeScale / SECONDS_PER_MINUTE, 0),
        }),
  );
  // One sentence about the speed chosen, if there is one to say.
  for (const [id, said] of /** @type {const} */ ([
    ['car-note', state.preset === 'car'],
    ['flat-note', state.preset === 'mach10'],
    ['escape-note', state.kind === 'parabola' || state.kind === 'hyperbola'],
  ])) {
    byTestId(id).style.visibility = said ? 'visible' : 'hidden';
  }
  fitScrub();
  drawStage();
}

session.subscribe(() => show(session.getState()));
show(current);
new ResizeObserver(drawStage).observe(canvas);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim004: {
    clock,
    session,
    panel,
    layout: () => sceneLayout(current, size),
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
