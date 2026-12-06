// SIM-005, planetary transits: wires the state, the drawings and the interface kit.
// Every user-facing string comes from a locale file.
import {
  PRECISIONS,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/transit-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { SYSTEMS, SYSTEM_GROUPS, systemById } from '../../lib/physics/transit-systems.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { placeFixed } from '../../lib/render/labels.js';
import {
  COLOURS,
  curveLayout,
  drawCurve,
  drawStar,
  starLayout,
} from '../../lib/render/transit-scene.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber, formatQuantity } = pageNumbers();

const HOUR = 3600;
const METRES_PER_KM = 1000;
const SOURCES = [
  ['factsheets', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
  ['rings', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html'],
  ['iau', 'https://arxiv.org/abs/1510.07674'],
  ['archive', 'https://exoplanetarchive.ipac.caltech.edu/'],
  ['torres', 'https://arxiv.org/abs/0801.1841'],
  ['essack', 'https://arxiv.org/abs/2210.14901'],
  ['batalha', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4156715'],
  ['superEarth', 'https://science.nasa.gov/exoplanets/super-earth/'],
  ['gj', 'https://science.nasa.gov/exoplanet-catalog/gj-1214-b/'],
  ['pollacco', 'https://arxiv.org/abs/astro-ph/0608454'],
  ['koch', 'https://arxiv.org/abs/1001.0268'],
];

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-005');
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

document.title = t('sim005.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#scale', 'scale'],
  ['#assumptions', 'assumptions'],
  ['#curve-heading', 'curve.heading'],
  ['.axis-time', 'axis.time'],
  ['#system-label', 'system'],
  ['[data-testid="step"]', 'step'],
  ['#rings-label', 'rings'],
  ['#zoom-label', 'zoom'],
  ['#axis-common-label', 'axisCommon'],
  ['#measure-label', 'measure.switch'],
  ['#measure-purpose', 'measure.purpose'],
  ['#legend-dots-text', 'legend.dots'],
  ['#legend-means-text', 'legend.means'],
  ['#explain-measured', 'explain.measured'],
  ['#legend-heading', 'legend.heading'],
  ['#panel-heading', 'panel.heading'],
  ['#panel-note', 'panel.note'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-what', 'explain.what'],
  ['#explain-depth', 'explain.depth'],
  ['#explain-duration', 'explain.duration'],
  ['#explain-marks', 'explain.marks'],
  ['#explain-massive', 'explain.massive'],
  ['#explain-chosen', 'explain.chosen'],
  ['#explain-real', 'explain.real'],
  ['[data-testid="link-star-field"]', 'link.starField'],
  ['#sources-heading', 'sources.heading'],
]) {
  setText(selector, t(`sim005.${key}`));
}
byTestId('stage').setAttribute('aria-label', t('sim005.stage'));
byTestId('curve').setAttribute('aria-label', t('sim005.curve.stage'));
find('#sources').append(
  ...SOURCES.map(([key, href]) =>
    el('li', {}, [el('a', { href, text: t(`sim005.source.${key}`) })]),
  ),
);

/**
 * Keeps under a sentence hidden copies of every text it may show.
 * @param {string} selector @param {string[]} keys
 */
function reserve(selector, keys) {
  find(selector).append(...keys.map((key) => el('span', { 'aria-hidden': 'true', text: t(key) })));
}
reserve(
  '#note',
  SYSTEMS.map((s) => `sim005.note.${s.id}`),
);
reserve('#axis-note', ['sim005.curve.axis.common', 'sim005.curve.axis.enlarged']);
reserve('#time-note', ['sim005.time.fitted', 'sim005.time.common']);

// The legend names the contacts of the planet, the rings and the moon; each has the shape and the
// colour it is drawn in on the curve. The kinds that are not there are hidden, so that the line
// keeps its height.
const MARK_KINDS = /** @type {const} */ (['planet', 'ring', 'moon']);
find('#legend-list').append(
  ...MARK_KINDS.map((kind) => {
    const swatch = el('span', { class: `mark mark-${kind}`, 'aria-hidden': 'true' });
    swatch.style.setProperty('--mark', COLOURS.marks[kind]);
    return el('li', { 'data-kind': kind }, [
      swatch,
      el('span', { text: t(`sim005.legend.${kind}`) }),
    ]);
  }),
);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });
let current = session.getState();

const choice = byTestId('system');
choice.append(
  ...SYSTEM_GROUPS.map((group) =>
    el(
      'optgroup',
      { label: t(`sim005.group.${group}`) },
      SYSTEMS.filter((s) => s.group === group).map((s) =>
        el('option', { value: s.id, text: t(`sim005.option.${s.id}`) }),
      ),
    ),
  ),
);
choice.addEventListener('change', () => session.select(choice.value));
const rings = byTestId('rings-switch');
rings.addEventListener('change', () => session.setRings(rings.checked));
const zoom = byTestId('zoom-switch');
zoom.addEventListener('change', () => session.setEnlarged(zoom.checked));
const axisSwitch = byTestId('axis-switch');
axisSwitch.addEventListener('change', () => session.setCommonAxis(axisSwitch.checked));
// The simulated measurements: a switch, and the telescope they are simulated for.
const measureSwitch = byTestId('measure-switch');
measureSwitch.addEventListener('change', () => session.setMeasurements(measureSwitch.checked));
const precision = byTestId('precision');
precision.append(
  ...PRECISIONS.map((kind) => el('option', { value: kind, text: t(`sim005.measure.${kind}`) })),
);
precision.setAttribute('aria-label', t('sim005.measure.precision'));
precision.addEventListener('change', () => session.setPrecision(precision.value));
find('.legend-dots .dot').style.setProperty('--dots', COLOURS.dots);
find('.legend-dots .bar').style.setProperty('--means', COLOURS.means);

const ROWS = [
  'starRadius',
  'planetRadius',
  'ratio',
  'maxDepth',
  'maxPpm',
  'depth',
  'ppm',
  'brightness',
  'duration',
];
const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: ROWS.map((key) => ({
    key,
    labelKey: `sim005.panel.${key}`,
    type: /** @type {const} */ ('text'),
  })),
});
find('#panel').append(panel.element);

const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

/** Digits of a time in hours: the short transits of other stars need two. @param {typeof current} s */
const hourDigits = (s) => (s.group === 'exo' ? 2 : 1);
/** @param {number} value @param {number} digits @param {string} unit */
const quantity = (value, digits, unit) => formatQuantity(value, digits, t(`sim005.unit.${unit}`));
/** Rounded to three significant figures. @param {number} value */
const threeFigures = (value) => (value === 0 ? 0 : Number(value.toPrecision(3)));

/** A radius in km; those of other stars and their planets are not known to the kilometre. */
const radius = (/** @type {number} */ metres, /** @type {typeof current} */ s) => {
  const km = metres / METRES_PER_KM;
  return quantity(s.group === 'exo' ? Math.round(km / 100) * 100 : km, 0, 'km');
};
/** @param {number} depth @param {typeof current} s */
const ppm = (depth, s) =>
  quantity(s.group === 'exo' ? threeFigures(depth * 1e6) : depth * 1e6, 0, 'ppm');
/** @param {number} share @param {typeof current} s */
const percent = (share, s) => quantity(share * 100, s.percentDigits, 'percent');

const playback = createPlaybackControls({
  numberFormat,
  clock,
  t,
  onReset: () => {
    labels.reset();
    session.reset();
  },
  scrubLabelKey: 'sim005.scrub',
  // The slider holds the part of the run; its readout is the time from the middle of the transit.
  formatScrub: (progress) => {
    const { run, group } = session.getState();
    const hours = (run.start + progress * (run.end - run.start)) / HOUR;
    return quantity(hours, group === 'exo' ? 2 : 1, 'hour');
  },
  onSeek: (progress) => session.scrub(progress),
});
find('#playback').append(playback.element);

const step = byTestId('step');
step.hidden = !reducedMotion;
playback.element.querySelector('.playback-buttons')?.append(step);
step.addEventListener('click', () => session.step());

// ---- Pictures ----
const stageCanvas = byTestId('stage');
const curveCanvas = byTestId('curve');
const LABELS = /** @type {const} */ (['star', 'planet', 'moon']);

/** @param {HTMLCanvasElement} target */
function fit(target) {
  const { width, height } = target.getBoundingClientRect();
  return { ctx: fitCanvas(target, { width, height, dpr: window.devicePixelRatio }), width, height };
}

const layoutOfStar = () => starLayout(current, stageCanvas.getBoundingClientRect());

function showStar() {
  const { ctx, width, height } = fit(stageCanvas);
  drawStar(ctx, current, { width, height });
  const anchors = starLayout(current, { width, height }).labels;
  for (const name of LABELS) {
    const label = byTestId(`label-${name}`);
    const anchor = anchors.find((a) => a.name === name);
    label.hidden = !anchor;
    if (!anchor) continue;
    label.textContent = t(`sim005.${name}.${current.system}`);
    const { x, y } = placeFixed(
      anchor,
      { width: label.offsetWidth, height: label.offsetHeight },
      { width, height },
    );
    label.style.transform = `translate(${x}px, ${y}px)`;
  }
}

/** What a mark of the depth axis says. @param {number} depth */
function depthTick(depth) {
  if (depth === 0) return t('sim005.axis.none');
  const fitted = current.fitted;
  if (fitted) {
    // The fitted axis of the measurements: in percent or in ppm, with the digits its step needs.
    const sign = depth < 0 ? '\u2212' : '';
    const [value, unit] =
      fitted.unit === 'ppm' ? [Math.abs(depth) * 1e6, 'ppm'] : [Math.abs(depth) * 100, 'percent'];
    const step = fitted.unit === 'ppm' ? fitted.step * 1e6 : fitted.step * 100;
    const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    return sign + quantity(Number(value.toPrecision(6)), digits, unit);
  }
  if (current.enlarged) return quantity(depth * 100, 4, 'percent');
  // The marks are 0.1, 0.5 and 1 percent, and above the level, with the simulated measurements,
  // the same with a minus sign (more light than the star gives): the digits are those the value needs.
  const share = Number((Math.abs(depth) * 100).toPrecision(6));
  const text = quantity(share, Math.max(0, -Math.floor(Math.log10(share))), 'percent');
  return depth < 0 ? `\u2212${text}` : text;
}

let ticksShown = '';

function showCurve() {
  const { ctx, width, height } = fit(curveCanvas);
  drawCurve(ctx, current, { width, height });
  const { plot, ticks } = curveLayout(current, { width, height });
  const key = `${current.system} ${current.axis.mode} ${current.enlarged} ${current.fitted?.half ?? 0} ${width} ${height}`;
  if (key === ticksShown) return;
  ticksShown = key;
  /** @param {string} kind @param {string} text @param {number} x @param {number} y */
  const tick = (kind, text, x, y) =>
    el('span', { class: `tick ${kind}`, style: `left: ${x}px; top: ${y}px`, text });
  find('#ticks').replaceChildren(
    ...ticks.y.map(({ value, y }) => tick('tick-depth', depthTick(value), plot.left - 6, y)),
    ...ticks.x.map(({ value, x }) =>
      tick('tick-hour', formatNumber(value, ticks.digits), x, plot.bottom + 9),
    ),
  );
}

/** Shows one state: controls, panel and pictures. @param {typeof current} state */
function show(state) {
  current = state;
  const system = systemById(state.system);
  choice.value = state.system;
  rings.disabled = !state.canRing;
  rings.checked = state.rings;
  // With the measurements the axis is linear and fitted: the enlarged view is not used.
  zoom.disabled = !state.canEnlarge || state.measuring;
  zoom.checked = state.enlarged;
  axisSwitch.checked = state.axis.mode === 'common';
  step.disabled = !state.canStep;
  setText('[data-testid="note"]', t(`sim005.note.${state.system}`));
  setText(
    '[data-testid="axis-note"]',
    state.fitted
      ? t('sim005.curve.axis.fitted', {
          half: depthTick(state.fitted.half),
          step: depthTick(state.fitted.step),
        })
      : t(`sim005.curve.axis.${state.enlarged ? 'enlarged' : 'common'}`),
  );
  setText('[data-testid="time-note"]', t(`sim005.time.${state.axis.mode}`));
  // The simulated measurements, their switch and telescope. The enlarged view is not used with
  // them: the axis is linear and fitted already, and the note says so.
  const { asked } = state.measurement;
  measureSwitch.checked = asked;
  precision.value = state.measurement.precision;
  precision.disabled = !state.measuring;
  const note = byTestId('measure-note');
  const source = byTestId('measure-source');
  note.hidden = !state.measuring;
  note.textContent = note.hidden
    ? ''
    : [
        t('sim005.measure.note.on'),
        state.enlarged ? t('sim005.measure.note.enlarged') : '',
        // The step of the Moon against the scatter of an hourly mean, from this telescope.
        state.moonStep === null
          ? ''
          : t('sim005.measure.note.moon', {
              step: formatNumber(state.moonStep * 1e6, 0),
              sigma: formatNumber(state.measurement.hourSigma * 1e6, 0),
            }),
      ]
        .filter(Boolean)
        .join(' ');
  find('.sim-body').toggleAttribute('data-measuring', !note.hidden);
  source.hidden = !state.measuring;
  source.textContent = state.measuring
    ? t(`sim005.measure.source.${state.measurement.precision}`)
    : '';
  byTestId('legend-dots').hidden = !state.measuring;
  byTestId('legend-means').hidden = !state.measuring;
  for (const kind of MARK_KINDS) {
    find(`[data-kind="${kind}"]`).hidden = !state.marks.some((mark) => mark.kind === kind);
  }
  setText(
    '[data-region="timescale"]',
    reducedMotion
      ? t('sim005.stepped')
      : t('sim005.timescale', {
          hours: formatNumber(state.hoursPerSecond, state.hoursPerSecond < 1 ? 2 : 0),
        }),
  );
  panel.setText('starRadius', radius(system.star.radius, state));
  panel.setText('planetRadius', radius(system.planet.radius, state));
  panel.setText('ratio', formatNumber(state.ratio, 4));
  panel.setText('maxDepth', percent(state.maxDepth, state));
  panel.setText('maxPpm', ppm(state.maxDepth, state));
  panel.setText('depth', percent(state.depth, state));
  panel.setText('ppm', ppm(state.depth, state));
  panel.setText('brightness', percent(state.brightness, state));
  panel.setText('duration', quantity(state.duration / HOUR, hourDigits(state), 'hour'));
  showStar();
  showCurve();
}

// ---- Dragging the planet ----
/** @param {PointerEvent} event */
function drag(event) {
  const box = stageCanvas.getBoundingClientRect();
  const { star } = layoutOfStar();
  session.dragTo(((event.clientX - box.left - star.x) / star.r) * current.starRadius);
}
stageCanvas.addEventListener('pointerdown', (/** @type {PointerEvent} */ event) => {
  stageCanvas.setPointerCapture(event.pointerId);
  clock.pause();
  drag(event);
});
stageCanvas.addEventListener('pointermove', (/** @type {PointerEvent} */ event) => {
  if (stageCanvas.hasPointerCapture(event.pointerId)) drag(event);
});

session.subscribe(() => show(session.getState()));
show(current);
playback.refresh();
const resize = new ResizeObserver(() => {
  showStar();
  showCurve();
});
resize.observe(stageCanvas);
resize.observe(curveCanvas);
createFrameDriver({ clock: session }).start();

// For the browser tests and for rendering frames (PL-5.2).
Object.assign(window, {
  sim005: {
    clock,
    session,
    starLayout: layoutOfStar,
    /**
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     * @param {number} n @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      labels.set(parameters.labels ?? true);
      const state = frameState(parameters, n, fps);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
