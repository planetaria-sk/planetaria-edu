// SIM-013, stellar parallax: wires the state, the two views and the interface kit. Every
// user-facing string comes from a locale file.
import {
  DEFAULTS,
  DISTANCE_RANGE,
  DRAWN_ORBIT,
  SCREEN_SECONDS,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/parallax-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { PARSEC } from '../../lib/physics/constants.js';
import {
  LIGHT_YEAR,
  instrumentLimit,
  orbitAsDrawn,
  pathShape,
} from '../../lib/physics/parallax.js';
import { INSTRUMENTS, STARS } from '../../lib/physics/parallax-data.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { placeFixed } from '../../lib/render/labels.js';
import {
  TELESCOPE_LABELS,
  TOP_LABELS,
  drawTelescope,
  drawTop,
  telescopeAnchors,
  telescopeLayout,
  topLayout,
} from '../../lib/render/parallax-scene.js';
import { generateStars } from '../../lib/render/starfield.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';
import { sentenceValues } from './sentence-values.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

const STAR_SEED = 20261218;
/** The sky of the telescope view is another one. */
const SKY_SEED = STAR_SEED + 100;
const STAR_COUNT = 150;
const DEGREE = Math.PI / 180;
const ARCSECOND = DEGREE / 3600;
const MILLIARCSECOND = ARCSECOND / 1000;
const ARCSECOND_SIGN = '″';
const DEGREE_SIGN = '°';
const SCRUB_STEP = 0.05;
/** How far outside the drawn orbit a press still takes hold of the Earth, px. */
const REACH = 30;
/** The limits whose names stand in the lower row under the distance slider. */
const LOWER = ['hipparcos', 'gaia'];
/** The decimals of the published parallax of each preset, mas. */
const DECIMALS = { proxima: 2, cyg61: 2, vega: 1, delCep: 2, rsPup: 3 };

/** The sources the page names, in the order it lists them. */
const SOURCES = [
  ['reid', 'https://arxiv.org/abs/2009.11913'],
  ['iau', 'https://arxiv.org/abs/1510.06262'],
  ['ground', INSTRUMENTS[0].source],
  ['hipparcos', INSTRUMENTS[1].source],
  ['hubble', INSTRUMENTS[2].source],
  ['gaia', INSTRUMENTS[3].source],
  ['radio', 'https://arxiv.org/abs/1312.2871'],
  ['gaiaCatalogue', STARS[0].source],
  ['hipparcosCatalogue', STARS[2].source],
  ['jpl', 'https://ssd.jpl.nasa.gov/astro_par.html'],
  ['obliquity', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html'],
];

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-013');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });
/** @param {string} key @param {Record<string, string>} [tokens] */
const say = (key, tokens) => t(`sim013.${key}`, tokens);

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

/** A positive number to a number of significant figures, three unless told otherwise. */
function figures(/** @type {number} */ value, significant = 3) {
  const rounded = Number(value.toPrecision(significant));
  return formatNumber(rounded, Math.max(0, significant - 1 - Math.floor(Math.log10(rounded))));
}
const unit = (/** @type {number} */ value, /** @type {string} */ name, significant = 3) =>
  `${figures(value, significant)}\u00a0${say(`unit.${name}`)}`;
/**
 * The limits and what follows from them are shown to two figures: the precisions of the
 * instruments are published to no more.
 */
const LIMIT_FIGURES = 2;
const arcseconds = (/** @type {number} */ angle) =>
  `${figures(angle / ARCSECOND)}${ARCSECOND_SIGN}`;
/** The distance of the star on a drawing with an orbit of 1 cm, to two figures of kilometres. */
function drawn(/** @type {number} */ metres) {
  const km = Number((metres / 1000).toPrecision(2));
  return `${formatNumber(km, km < 10 ? 1 : 0)}\u00a0${say('unit.km')}`;
}
const scaleText = (/** @type {number} */ metres) => say('scale', { distance: drawn(metres) });
const limitText = (/** @type {number} */ distance) =>
  `${unit(distance / PARSEC, 'pc', LIMIT_FIGURES)} (${unit(distance / LIGHT_YEAR, 'ly', LIMIT_FIGURES)})`;

document.title = say('title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-region="assumptions"]', 'assumptions'],
  ['#top-heading', 'view.top'],
  ['#sky-heading', 'view.sky'],
  ['#legend-top', 'legend.top'],
  ['#legend-sky', 'legend.sky'],
  ['#marks-label', 'marks'],
  ['#second-label', 'second'],
  ['[data-testid="step"]', 'step'],
  ['#stars-heading', 'stars'],
  ['#instruments-heading', 'instruments'],
  ['#limit-short', 'limit.short'],
  ['#all-limits-label', 'limits.all'],
  ['[data-testid="star-source"]', 'catalogue'],
  ['#panel-heading', 'panel.heading'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-idea', 'explain.idea'],
  ['#explain-geometry', 'explain.geometry'],
  ['#explain-history', 'explain.history'],
  ['#explain-limit', 'explain.limit'],
  ['#angles-lead', 'angles.lead'],
  ['[data-testid="link-angles"]', 'angles.link'],
  ['#cepheids-lead', 'cepheids.lead'],
  ['[data-testid="link-cepheids"]', 'cepheids.link'],
  ['#sources-heading', 'sources'],
]) {
  setText(selector, say(key));
}
setText('#explain-parsec', say('explain.parsec', { ly: formatNumber(PARSEC / LIGHT_YEAR, 2) }));
setText(
  '#explain-reach',
  say(
    'explain.reach',
    Object.fromEntries(
      INSTRUMENTS.map(({ id, sigma }) => [
        id,
        unit(instrumentLimit(sigma).distance / PARSEC, 'pc', LIMIT_FIGURES),
      ]),
    ),
  ),
);
setText('[data-region="timescale"]', say('timescale', { seconds: String(SCREEN_SECONDS) }));
// The farthest star has the longest number: its sentence keeps the room for the others.
find('[data-region="scale"]').dataset.reserve = scaleText(
  orbitAsDrawn(DISTANCE_RANGE.max * PARSEC, DRAWN_ORBIT),
);
find('#sources').append(
  ...SOURCES.map(([id, href]) =>
    el('li', {}, [el('a', { class: 'muted', href, text: say(`source.${id}`) })]),
  ),
);
byTestId('stage').setAttribute('aria-label', say('stage.top'));
byTestId('sky').setAttribute('aria-label', say('stage.sky'));
for (const name of TOP_LABELS) byTestId(`label-top-${name}`).textContent = say(`label.top.${name}`);
for (const name of TELESCOPE_LABELS)
  byTestId(`label-sky-${name}`).textContent = say(`label.sky.${name}`);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });
let current = session.getState();

/**
 * @param {string} group @param {readonly { id: string }[]} list
 * @param {string} container @param {(id: string) => void} choose
 */
function presets(group, list, container, choose) {
  const buttons = list.map(({ id }) => {
    const button = el('button', {
      type: 'button',
      class: 'preset',
      'data-testid': `${group}-${id}`,
      text: say(`${group}.${id}`),
    });
    button.addEventListener('click', () => choose(id));
    return { id, button };
  });
  find(container).append(...buttons.map(({ button }) => button));
  return (/** @type {string | null} */ chosen) => {
    for (const { id, button } of buttons)
      button.setAttribute('aria-pressed', String(id === chosen));
  };
}
const pressStar = presets('star', STARS, '.star-grid', (id) => session.choose(id));
const pressInstrument = presets('instrument', INSTRUMENTS, '.instrument-grid', (id) =>
  session.setInstrument(id),
);

const starNote = (/** @type {string | null} */ id) => {
  const star = STARS.find((one) => one.id === id);
  if (!star) return say('note.own');
  const decimals = DECIMALS[/** @type {keyof typeof DECIMALS} */ (star.id)];
  return say(`note.${star.id}`, {
    p: formatNumber(star.parallax / MILLIARCSECOND, decimals),
    e: formatNumber(star.error / MILLIARCSECOND, decimals),
  });
};
find('#star-notes').append(
  ...[...STARS.map((star) => star.id), null].map((id) =>
    el('p', { class: 'sizer', 'aria-hidden': 'true', text: starNote(id) }),
  ),
);

const uncertainty = (/** @type {boolean} */ hidden, /** @type {string} */ instrument) =>
  say(`uncertainty.${hidden ? 'hidden' : 'drawn'}`, {
    instrument: say(`instrumentName.${instrument}`),
  });
find('#uncertainty-sizer').parentElement.append(
  ...INSTRUMENTS.flatMap(({ id }) =>
    [true, false].map((hidden) =>
      el('p', { class: 'sizer', 'aria-hidden': 'true', text: uncertainty(hidden, id) }),
    ),
  ),
);
find('#uncertainty-sizer').remove();

// The distance, evenly in its logarithm.
const position = (/** @type {number} */ parsecs) => Math.log10(parsecs);
/**
 * @param {string} id @param {string} labelKey @param {(parsecs: number) => string} format
 * @param {(parsecs: number) => void} onInput @param {number} parsecs
 */
function distanceSlider(id, labelKey, format, onInput, parsecs) {
  return createLabeledSlider({
    numberFormat,
    id,
    testId: id,
    labelKey,
    min: position(DISTANCE_RANGE.min),
    max: position(DISTANCE_RANGE.max),
    step: 'any',
    position: position(parsecs),
    decimals: 2,
    readoutWidth: id === 'distance' ? 10 : 15,
    toValue: (at) => 10 ** at,
    format,
    onInput: (value) => onInput(value),
    t,
  });
}
const distance = distanceSlider(
  'distance',
  'sim013.distance',
  (parsecs) => unit(parsecs, 'pc'),
  (parsecs) => session.setDistance(parsecs),
  current.parsecs,
);
find('#distance-control').append(distance.element);

const second = distanceSlider(
  'second-distance',
  'sim013.secondDistance',
  (parsecs) => `${unit(parsecs, 'pc')} · ${figures(1 / parsecs)}${ARCSECOND_SIGN}`,
  (parsecs) => session.setSecondDistance(parsecs),
  DEFAULTS.secondParsecs,
);
find('#second-control').append(second.element);

const latitude = createLabeledSlider({
  numberFormat,
  id: 'latitude',
  testId: 'latitude',
  labelKey: 'sim013.latitude',
  min: -90,
  max: 90,
  step: 0.1,
  position: current.latitude / DEGREE,
  decimals: 1,
  readoutWidth: 14,
  format: (degrees) =>
    `${formatNumber(degrees, 1)}${DEGREE_SIGN} · ${say(`shape.${pathShape(degrees * DEGREE)}`)}`,
  onInput: (degrees) => session.setLatitude(degrees * DEGREE),
  t,
});
find('#latitude-control').append(latitude.element);

// The limits of the instruments, each at its place on the distance slider.
const share = (/** @type {number} */ parsecs) =>
  (position(parsecs) - position(DISTANCE_RANGE.min)) /
  (position(DISTANCE_RANGE.max) - position(DISTANCE_RANGE.min));
const limits = INSTRUMENTS.map(({ id, sigma }) => {
  const mark = el(
    'span',
    { class: LOWER.includes(id) ? 'limit lower' : 'limit', 'data-instrument': id },
    [
      el('span', { class: 'limit-tick' }),
      el('span', {
        class: 'limit-name',
        'data-testid': `limit-${id}`,
        text: say(`limit.name.${id}`),
      }),
    ],
  );
  mark.style.setProperty('--at', String(share(instrumentLimit(sigma).distance / PARSEC)));
  return { id, mark };
});
find('#limits').append(...limits.map(({ mark }) => mark));

const textRow = (/** @type {string} */ key, /** @type {string[]} */ reserve) => ({
  key,
  labelKey: `sim013.panel.${key}`,
  type: /** @type {const} */ ('text'),
  reserve,
});
const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    textRow('distance', [unit(8880, 'pc')]),
    textRow('years', [unit(28800, 'ly')]),
    textRow('parallax', [`${formatNumber(0.000888, 6)}${ARCSECOND_SIGN}`]),
    textRow('shift', [`${formatNumber(0.000888, 6)}${ARCSECOND_SIGN}`]),
    textRow('smallest', [`${formatNumber(0.00088, 5)}${ARCSECOND_SIGN}`]),
    textRow('limit', [limitText(8880 * PARSEC)]),
    textRow('verdict', [say('verdict.yes'), say('verdict.no')]),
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
  scrubLabelKey: 'sim013.scrub',
  formatScrub: (months) => say('months', { months: formatNumber(months, 1) }),
  // A hand on the slider stops the year.
  onSeek: (months) => session.setTime(months),
});
find('#playback').append(playback.element);

const step = byTestId('step');
step.hidden = !reducedMotion;
playback.element.querySelector('.playback-buttons')?.after(step);
step.addEventListener('click', () => session.step());

/**
 * @param {string} id
 * @param {(on: boolean) => void} set
 * @returns {HTMLInputElement}
 */
function toggle(id, set) {
  const input = /** @type {HTMLInputElement} */ (byTestId(id));
  input.addEventListener('change', () => set(input.checked));
  return input;
}
const marksSwitch = toggle('marks-switch', (on) => session.setMarks(on));
const secondSwitch = toggle('second-switch', (on) => session.setSecond(on));
const allSwitch = toggle('all-limits', (on) => session.setAllLimits(on));

// ---- Pictures ----
/**
 * One view: its canvas, its background stars and its labels.
 * @param {{
 *   canvas: string, view: 'top' | 'sky', names: readonly string[], seed: number,
 *   draw: typeof drawTop, layout: (state: typeof current, size: { width: number, height: number })
 *     => any,
 *   anchors: (layout: any) => Record<string, import('../../lib/render/labels.js').Anchor>,
 *   notes?: (layout: any) => void,
 * }} options
 */
function createView({ canvas: id, view, names, seed, draw, layout, anchors, notes }) {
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
    const now = layout(current, size);
    notes?.(now);
    const places = anchors(now);
    for (const name of names) {
      const node = label(name);
      node.hidden = !Object.hasOwn(places, name);
      if (node.hidden) continue;
      const extent = { width: node.offsetWidth, height: node.offsetHeight };
      const { x, y } = placeFixed(places[name], extent, size);
      node.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  new ResizeObserver(paint).observe(canvas);
  return {
    canvas,
    paint,
    layout: () => {
      const now = layout(current, size);
      return { ...now, anchors: anchors(now) };
    },
  };
}

const top = createView({
  canvas: 'stage',
  view: 'top',
  names: TOP_LABELS,
  seed: STAR_SEED,
  draw: drawTop,
  layout: topLayout,
  anchors: (now) => now.anchors,
});
const sky = createView({
  canvas: 'sky',
  view: 'sky',
  names: TELESCOPE_LABELS,
  seed: SKY_SEED,
  draw: drawTelescope,
  layout: telescopeLayout,
  anchors: telescopeAnchors,
  notes: (/** @type {ReturnType<typeof telescopeLayout>} */ { bar, sigmaHidden }) => {
    // Where the discs of the uncertainty are drawn, the names get a ground of their own.
    byTestId('sky').parentElement?.setAttribute('data-discs', String(!sigmaHidden));
    const magnification = byTestId('label-sky-magnification');
    magnification.textContent = say('magnification', {
      factor: formatNumber(current.magnification, 0),
    });
    magnification.style.transform = 'translate(8px, 4px)';
    const scale = byTestId('label-sky-scale');
    const decimals = Math.max(0, -Math.floor(Math.log10(bar.arcsec) + 1e-9));
    scale.textContent = `${formatNumber(bar.arcsec, decimals)}${ARCSECOND_SIGN}`;
    scale.style.transform = `translate(${bar.x}px, ${bar.y - 22}px)`;
  },
});

// The Earth is dragged round its orbit in the view from above.
const drag = (/** @type {PointerEvent} */ event) => {
  const box = top.canvas.getBoundingClientRect();
  const { sun } = top.layout();
  session.setOrbitAngle(
    Math.atan2(sun.x - (event.clientX - box.left), sun.y - (event.clientY - box.top)),
  );
};
top.canvas.addEventListener('pointerdown', (/** @type {PointerEvent} */ event) => {
  const box = top.canvas.getBoundingClientRect();
  const { sun, orbit } = top.layout();
  const from = Math.hypot(event.clientX - box.left - sun.x, event.clientY - box.top - sun.y);
  if (event.button !== 0 || from > orbit + REACH) return;
  event.preventDefault();
  top.canvas.setPointerCapture(event.pointerId);
  drag(event);
});
top.canvas.addEventListener('pointermove', (/** @type {PointerEvent} */ event) => {
  if (top.canvas.hasPointerCapture(event.pointerId)) drag(event);
});

/**
 * Shows one state: texts, controls, panel and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  setText('[data-region="scale"] span', scaleText(state.comparison));
  panel.setText('distance', unit(state.parsecs, 'pc'));
  panel.setText('years', unit(state.distance / LIGHT_YEAR, 'ly'));
  panel.setText('parallax', arcseconds(state.parallax));
  panel.setText('shift', arcseconds(state.shift));
  panel.setText(
    'smallest',
    `${figures(state.limit.parallax / ARCSECOND, LIMIT_FIGURES)}${ARCSECOND_SIGN}`,
  );
  panel.setText('limit', limitText(state.limit.distance));
  panel.setText('verdict', say(`verdict.${state.measurable ? 'yes' : 'no'}`));

  pressStar(state.preset);
  pressInstrument(state.instrument);
  setText('[data-testid="star-note"]', starNote(state.preset));
  const source = byTestId('star-source');
  const star = STARS.find((one) => one.id === state.preset);
  source.style.visibility = star ? 'visible' : 'hidden';
  if (star) source.setAttribute('href', star.source);
  for (const { id, mark } of limits) {
    mark.dataset.shown = String(state.allLimits || id === state.instrument);
  }
  distance.setPosition(position(state.parsecs));
  latitude.setPosition(state.latitude / DEGREE);
  second.setPosition(position(state.secondParsecs));
  second.input.disabled = !state.second;
  marksSwitch.checked = state.marks;
  secondSwitch.checked = Boolean(state.second);
  allSwitch.checked = state.allLimits;
  step.disabled = !state.canStep;
  playback.refresh();
  top.paint();
  sky.paint();
  setText('[data-testid="uncertainty"]', uncertainty(sky.layout().sigmaHidden, state.instrument));
}

session.subscribe(() => show(session.getState()));
show(current);

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim013: {
    clock,
    session,
    panel,
    layout: () => ({ top: top.layout(), sky: sky.layout() }),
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
