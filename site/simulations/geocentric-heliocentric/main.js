// SIM-009, a model with the Sun in the middle beside a model with the Earth in the middle:
// wires the state, the views of its two scenes, Mars and Venus, and the interface kit. Every
// user-facing string comes from a locale file.
import {
  DEFAULT_SPEED,
  SPEEDS,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/models-state.js';
import { VENUS_SCRUB_STEPS, VENUS_WINDOW } from '../../lib/core/models-venus-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { placeFixed } from '../../lib/render/fixed-label.js';
import {
  drawGeoScene,
  drawHelioScene,
  geoLayout,
  helioLayout,
} from '../../lib/render/models-orbit-scene.js';
import { bandHeight, drawSkyScene, skyLayout } from '../../lib/render/models-sky-scene.js';
import {
  drawVenusGeoScene,
  drawVenusHelioScene,
  venusGeoLayout,
  venusHelioLayout,
} from '../../lib/render/models-venus-scene.js';
import { generateStars } from '../../lib/render/starfield.js';
import { drawStrip, drawTelescope } from '../../lib/render/venus-telescope.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

/**
 * The illustrative star fields: seeds from that of the address. The two skies have one seed: it
 * is one sky, and the learner sees the two charts move alike.
 */
const STAR_SEED = 20261210;
const SEED_STEP = 100000;
const STAR_COUNT = { model: 180, sky: 60, disc: 0 };
const MODELS = /** @type {const} */ (['helio', 'geo']);
const DEGREES = 180 / Math.PI;
/** Where the statements of the explanation were read, for each scene. */
const SOURCES = {
  mars: [
    ['weberState', 'https://physics.weber.edu/Schroeder/Ua/BeforeCopernicus.html'],
    ['pennState', 'https://courses.ems.psu.edu/astro801/content/l2_p4.html'],
    [
      'virginia',
      'https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/MarsLineOfSight/mars_sight.html',
    ],
  ],
  venus: [
    ['museo', 'https://catalogue.museogalileo.it/indepth/PhasesVenus.html'],
    [
      'imss',
      'https://brunelleschi.imss.fi.it/esplora/cannocchiale/dswmedia/simula/esimula1_3_st.html',
    ],
    ['unlv', 'https://www.physics.unlv.edu/~jeffery/astro/ptolemy/venus_phases.html'],
    ['oxford', 'https://www.mhs.ox.ac.uk/tycho/image44a.html'],
  ],
};
/** Galileo's own book with drawings of the phases: linked, not reproduced. */
const SAGGIATORE =
  'https://exhibits.lib.lehigh.edu/exhibits/show/heavenlyspheres/galileo/saggiatore';
/** The words that differ between the two scenes. */
const SCENE_TEXT = {
  mars: {
    scale: 'scale.mars',
    geo: 'view.geo',
    explain: 'explain.heading',
    stage: 'stage.helioMars',
    geoStage: 'stage.geoMars',
  },
  venus: {
    scale: 'scale.venus',
    geo: 'view.ptolemy',
    explain: 'explain.headingVenus',
    stage: 'stage.helioVenus',
    geoStage: 'stage.ptolemy',
  },
};
const MARKERS = /** @type {const} */ (['station1', 'opposition', 'station2']);
const MOTIONS = ['direct', 'retrograde', 'station'];
const SHOWN = /** @type {const} */ ([
  ['both', 'show.both'],
  ['helio', 'view.helio'],
  ['geo', 'view.geo'],
]);

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-009');
const t = i18n.t;

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);

document.title = t('sim009.title');
/** @param {string} selector @param {string} key */
const write = (selector, key) => {
  for (const node of document.querySelectorAll(selector)) node.textContent = t(`sim009.${key}`);
};
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#ellipses', 'ellipses'],
  ['[data-testid="link-real"]', 'link.real'],
  ['#view-helio-heading', 'view.helio'],
  ['.sky-heading', 'view.sky'],
  ['.axis-time', 'sky.time'],
  ['.axis-direction', 'sky.axis'],
  ['.scope-heading', 'view.telescope'],
  ['.strip-heading', 'strip.heading'],
  ['[data-testid="scene-mars"]', 'scene.mars'],
  ['[data-testid="scene-venus"]', 'scene.venus'],
  ['#legend', 'legend'],
  ['#sky-note', 'sky.note'],
  ['#show-label', 'show.label'],
  ['#trace-label', 'trace'],
  ['[data-testid="step"]', 'step'],
  ['#panel-heading', 'panel.heading'],
  ['#size-note', 'venus.sizeNote'],
  ['#observed-heading', 'observed.heading'],
  ['#observed-phases', 'observed.phases'],
  ['#observed-letter', 'observed.letter'],
  ['[data-testid="link-galileo"]', 'observed.link'],
  ['#explain-what', 'explain.what'],
  ['#explain-geocentric', 'explain.geocentric'],
  ['#explain-copernicus', 'explain.copernicus'],
  ['#explain-same', 'explain.same'],
  ['#explain-venus', 'explain.venus'],
  ['#explain-settled', 'explain.settled'],
  ['#venus-reflect', 'venus.reflect'],
  ['#venus-deferent', 'venus.deferent'],
  ['.sources-heading', 'sources.heading'],
]) {
  write(selector, key);
}
find('#legend-venus').textContent = ['venus.orientation', 'venus.glare', 'strip.note']
  .map((key) => t(`sim009.${key}`))
  .join(' ');
byTestId('link-galileo').href = SAGGIATORE;
find('[data-region="scene"]').setAttribute('aria-label', t('sim009.scene.label'));
for (const model of MODELS) {
  const of = (/** @type {string} */ key) =>
    t('sim009.aria.picture', { view: t(`sim009.view.${model}`), picture: t(`sim009.${key}`) });
  byTestId(`sky-${model}`).setAttribute('aria-label', of('stage.sky'));
  byTestId(`scope-${model}`).setAttribute('aria-label', of('stage.telescope'));
  byTestId(`label-sky-${model}-mars`).textContent = t('sim009.label.mars');
  for (const kind of MARKERS) {
    byTestId(`label-sky-${model}-${kind}`).textContent = t(`sim009.label.${kind}`);
  }
}
/** The labels that a model view may carry, in either scene. */
const NAMES = {
  helio: ['sun', 'earth', 'mars', 'venus'],
  geo: ['earth', 'sun', 'mars', 'venus', 'epicycle', 'deferent'],
};
for (const model of MODELS) {
  for (const name of NAMES[model]) {
    byTestId(`label-${model}-${name}`).textContent = t(`sim009.label.${name}`);
  }
}
for (const [scene, sources] of Object.entries(SOURCES)) {
  find(`#sources-${scene}`).append(
    ...sources.map(([key, href]) =>
      el('li', {}, [el('a', { href, text: t(`sim009.source.${key}`) })]),
    ),
  );
}

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });

/** @param {string} key */
const timeRow = (key) => ({
  key,
  labelKey: 'sim009.panel.time',
  unitKey: 'units.day',
  decimals: 0,
});
/** @param {string} labelKey */
const angleRow = (labelKey) => ({ key: 'angle', labelKey, unitKey: 'units.degree', decimals: 1 });
/** @param {string} key @param {string} labelKey */
const shareRow = (key, labelKey) => ({
  key,
  labelKey,
  unitKey: 'sim009.unit.percent',
  decimals: 0,
});
/** Each scene has its panel; the one of the chosen scene is on the page. */
const panels = {
  mars: createNumericPanel({
    numberFormat,
    t,
    labelledBy: 'panel-heading',
    rows: [
      timeRow('time'),
      angleRow('sim009.panel.angleMars'),
      {
        key: 'motion',
        labelKey: 'sim009.panel.motion',
        type: 'text',
        reserve: MOTIONS.map((motion) => t(`sim009.motion.${motion}`)),
      },
    ],
  }),
  venus: createNumericPanel({
    numberFormat,
    t,
    labelledBy: 'panel-heading',
    rows: [
      timeRow('time'),
      angleRow('sim009.panel.angleVenus'),
      shareRow('litHelio', 'sim009.panel.litHelio'),
      shareRow('litGeo', 'sim009.panel.litPtolemy'),
      shareRow('size', 'sim009.panel.size'),
    ],
  }),
};

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

/** @param {number} seconds */
const days = (seconds) => `${formatNumber(seconds / SECONDS_PER_DAY, 0)}\u00a0${t('units.day')}`;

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
  scrubLabelKey: 'sim009.scrub',
  formatScrub: days,
});
find('#playback').append(playback.element);

// The time scale: the slider holds the index of a step. It sits beside the playback buttons,
// ahead of the time scrub, so that the keyboard meets the controls in the order they are seen.
const speeds = /** @type {readonly number[]} */ (SPEEDS);
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim009.speed',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(DEFAULT_SPEED),
  decimals: 0,
  readoutWidth: 12,
  toValue: (position) => speeds[position],
  format: (value) => t('sim009.timescale', { days: formatNumber(value, 0) }),
  onInput: (value) => session.setSpeed(value),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
speed.element.querySelector('.value')?.setAttribute('data-testid', 'timescale');
playback.element.querySelector('.playback-buttons')?.after(speed.element);

const scrub = byTestId('scrub');
/** The time scrub runs over the window of the scene: Mars in days, Venus in 584 equal steps. */
const SCRUB = {
  mars: { max: 300 * SECONDS_PER_DAY, step: SECONDS_PER_DAY },
  venus: { max: VENUS_WINDOW, step: VENUS_WINDOW / VENUS_SCRUB_STEPS },
};
for (const name of /** @type {const} */ (['mars', 'venus'])) {
  byTestId(`scene-${name}`).addEventListener('click', () => session.setScene(name));
}

const show = byTestId('show');
show.append(...SHOWN.map(([value, key]) => el('option', { value, text: t(`sim009.${key}`) })));
show.addEventListener('change', () => session.setShown(show.value));
const trace = byTestId('trace-switch');
trace.addEventListener('change', () => session.setTrace(trace.checked));
const step = byTestId('step');
step.hidden = !reducedMotion;
step.addEventListener('click', () => session.step());

// ---- Pictures ----
/** @typedef {typeof MODELS[number]} Model */
/** @param {string} id @param {number} seed @param {keyof typeof STAR_COUNT} [kind] */
const view = (id, seed, kind = 'model') => ({
  canvas: byTestId(id),
  kind,
  seed,
  size: { width: 0, height: 0 },
  /** @type {ReturnType<typeof generateStars>} */
  stars: [],
});
const SKY_SEED = STAR_SEED + 2 * SEED_STEP;
/** @param {Model} model @param {string} id @param {number} seed */
const viewsOf = (model, id, seed) => ({
  model: view(id, seed),
  sky: view(`sky-${model}`, SKY_SEED, 'sky'),
  scope: view(`scope-${model}`, seed, 'disc'),
  strip: view(`strip-${model}`, seed, 'disc'),
});
const views = {
  helio: viewsOf('helio', 'stage', STAR_SEED),
  geo: viewsOf('geo', 'geo', STAR_SEED + SEED_STEP),
};
/** @typedef {import('../../lib/core/models-state.js').AnyState} State */
/** @typedef {ReturnType<typeof import('../../lib/core/models-state.js').computeState>} MarsState */
/** @typedef {ReturnType<typeof import('../../lib/core/models-venus-state.js').computeVenusState>} VenusState */
let current = session.getState();

/**
 * Fits a canvas to its box and gives it the star field of its seed. The field of a sky view
 * lies in its band of sky: below it is a chart. A view that is not on the page gives null.
 * @param {ReturnType<typeof view>} target
 */
function prepare(target) {
  const rect = target.canvas.getBoundingClientRect();
  if (rect.width === 0) return null;
  if (rect.width !== target.size.width || rect.height !== target.size.height) {
    const size = { width: rect.width, height: rect.height };
    target.size = size;
    target.stars = generateStars({
      seed: target.seed,
      count: STAR_COUNT[target.kind],
      width: size.width,
      height: target.kind === 'sky' ? bandHeight(size) : size.height,
    });
  }
  const ctx = fitCanvas(target.canvas, { ...target.size, dpr: window.devicePixelRatio });
  return { ctx, size: target.size, stars: target.stars };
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
 * The numbers of the two axes of a chart. They are not labels of objects: the label switch
 * leaves them.
 * @param {Model} model
 * @param {ReturnType<typeof skyLayout>['ticks']} ticks
 */
function drawTicks(model, ticks) {
  /** @param {string} text @param {string} axis @param {string} place */
  const number = (text, axis, place) => {
    const node = el('span', { class: `tick tick-${axis}`, text });
    node.style.cssText = place;
    return node;
  };
  find(`#ticks-${model}`).replaceChildren(
    ...ticks.direction.map(({ value, x }) =>
      number(`${formatNumber(value, 0)}${t('units.degree')}`, 'direction', `left: ${x}px`),
    ),
    ...ticks.days.map(({ value, y }) =>
      number(days(value * SECONDS_PER_DAY), 'days', `top: ${y}px`),
    ),
  );
}

/** The model views of each scene: what draws them and where their parts lie. */
const MODEL_VIEWS = {
  mars: {
    helio: { draw: drawHelioScene, layout: helioLayout },
    geo: { draw: drawGeoScene, layout: geoLayout },
  },
  venus: {
    helio: { draw: drawVenusHelioScene, layout: venusHelioLayout },
    geo: { draw: drawVenusGeoScene, layout: venusGeoLayout },
  },
};

/**
 * The layout of a model view in the present state.
 * @param {Model} model
 * @returns {{ labels: ({ name: string } & import('../../lib/render/fixed-label.js').Anchor)[] }}
 */
function modelLayout(model) {
  const { layout } = MODEL_VIEWS[current.scene][model];
  return /** @type {any} */ (layout)(current, views[model].model.size);
}

/** @param {Model} model */
function drawModel(model) {
  const target = prepare(views[model].model);
  if (!target) return;
  const { draw } = MODEL_VIEWS[current.scene][model];
  /** @type {any} */ (draw)(target.ctx, current, target.size, target.stars);
  const anchors = new Map(modelLayout(model).labels.map((label) => [label.name, label]));
  for (const name of NAMES[model]) putLabel(`${model}-${name}`, anchors.get(name));
}

/** @param {Model} model @param {MarsState} state */
function drawSky(model, state) {
  const target = prepare(views[model].sky);
  if (!target) return;
  drawSkyScene(target.ctx, state, target.size, target.stars, model);
  const layout = skyLayout(state, target.size, model);
  drawTicks(model, layout.ticks);
  const anchors = new Map(layout.labels.map((label) => [label.name, label]));
  for (const name of ['mars', ...MARKERS]) putLabel(`sky-${model}-${name}`, anchors.get(name));
}

/** The disc in the telescope and the strip of phases. @param {Model} model @param {VenusState} state */
function drawDiscs(model, state) {
  for (const [name, draw] of /** @type {const} */ ([
    ['scope', drawTelescope],
    ['strip', drawStrip],
  ])) {
    const target = prepare(views[model][name]);
    if (target) draw(target.ctx, state, target.size, model);
  }
}

function drawViews() {
  for (const model of MODELS) {
    drawModel(model);
    if (current.scene === 'venus') drawDiscs(model, current);
    else drawSky(model, current);
  }
}

/** @type {State['scene'] | undefined} */
let onPage;

/**
 * Puts the parts of one scene on the page: its words, its panel and the range of the scrub.
 * @param {State} state
 */
function setScene(state) {
  const { scene } = state;
  if (scene === onPage) return;
  onPage = scene;
  for (const node of /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll('[data-scene]')
  )) {
    node.hidden = node.dataset.scene !== scene;
  }
  for (const name of /** @type {const} */ (['mars', 'venus'])) {
    byTestId(`scene-${name}`).setAttribute('aria-pressed', String(name === scene));
  }
  const words = SCENE_TEXT[scene];
  write('[data-region="scale"]', words.scale);
  write('#view-geo-heading', words.geo);
  write('#explain-heading', words.explain);
  byTestId('stage').setAttribute('aria-label', t(`sim009.${words.stage}`));
  byTestId('geo').setAttribute('aria-label', t(`sim009.${words.geoStage}`));
  find('#panel').replaceChildren(panels[scene].element);
  scrub.max = String(SCRUB[scene].max);
  scrub.step = String(SCRUB[scene].step);
  if (state.scene === 'venus') {
    for (const model of MODELS) {
      find(`[data-region="scope-${model}"] .strip-days`).replaceChildren(
        ...state.strip[model].map((disc) => el('span', { text: formatNumber(disc.days, 0) })),
      );
      byTestId(`strip-${model}`).setAttribute(
        'aria-label',
        t('sim009.aria.strip', {
          view: t(`sim009.view.${model}`),
          days: state.strip[model]
            .map((disc) => t('sim009.strip.day', { day: formatNumber(disc.days, 0) }))
            .join(', '),
        }),
      );
    }
  }
}

/** @param {MarsState} state */
function presentMars(state) {
  const panel = panels.mars;
  panel.setValue('time', state.days);
  panel.setValue('angle', state.separation * DEGREES);
  panel.setText('motion', t(`sim009.motion.${state.motion}`));
  show.value = state.shown;
  trace.checked = state.trace;
}

/** @param {VenusState} state */
function presentVenus(state) {
  const panel = panels.venus;
  panel.setValue('time', state.days);
  panel.setValue('angle', state.separation * DEGREES);
  panel.setValue('litHelio', state.models.helio.lit * 100);
  panel.setValue('litGeo', state.models.geo.lit * 100);
  // One value: both models give it.
  panel.setValue('size', state.models.helio.size * 100);
}

/**
 * Shows one state: panel, controls and pictures.
 * @param {State} state
 */
function present(state) {
  current = state;
  setScene(state);
  if (state.scene === 'venus') presentVenus(state);
  else presentMars(state);

  const shown = state.scene === 'venus' ? 'both' : state.shown;
  find('.views').dataset.shown = shown;
  find('[data-region="view-helio"]').hidden = shown === 'geo';
  find('[data-region="view-geo"]').hidden = shown === 'helio';
  speed.setPosition(speeds.indexOf(state.speedDays));
  step.disabled = !state.canStep;
  playback.refresh();
  drawViews();
}

session.subscribe(() => present(session.getState()));
present(current);
const resized = new ResizeObserver(drawViews);
for (const pair of Object.values(views)) {
  for (const { canvas } of Object.values(pair)) resized.observe(canvas);
}

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
// It feeds the session, which passes the time on to the clock.
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim009: {
    clock,
    session,
    helioLayout: () => modelLayout('helio'),
    geoLayout: () => modelLayout('geo'),
    /** The chart of the sky of the Mars scene. @param {Model} model */
    skyLayout: (model) =>
      skyLayout(/** @type {MarsState} */ (current), views[model].sky.size, model),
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
      present(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
