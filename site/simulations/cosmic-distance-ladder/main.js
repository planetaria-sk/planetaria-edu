// SIM-022, the cosmic distance ladder: wires the state, the picture of the ladder, the enlarged
// view of the range and the interface kit. Every user-facing string comes from a locale file.
import {
  KEY_STEP,
  STEPS,
  createSession,
  examples,
  frameState,
} from '../../lib/core/ladder-state.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import {
  ASTRONOMICAL_UNIT,
  LIGHT_YEAR,
  PARSEC,
  SECONDS_PER_DAY,
} from '../../lib/physics/constants.js';
import { AXIS, OBJECTS, RUNGS, RUNG_IDS, SLIDER_RANGE } from '../../lib/physics/ladder-data.js';
import { rungsReaching } from '../../lib/physics/ladder.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  RUNG_COLORS,
  drawLadder,
  drawRange,
  labelBoxes,
  ladderLayout,
  rangeLayout,
} from '../../lib/render/ladder-scene.js';
import { placeFixed } from '../../lib/render/labels.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { createLabeledSlider } from '../../lib/ui/slider.js';
import { sentenceValues } from './sentence-values.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber } = pageNumbers();

const YEAR = 365.25 * SECONDS_PER_DAY;
const MEGAPARSEC = 1e6 * PARSEC;
const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const NO_BREAK = ' ';

/** The sources the page names, in the order it lists them. */
const byId = (/** @type {string} */ id) =>
  /** @type {(typeof OBJECTS)[number]} */ (OBJECTS.find((one) => one.id === id)).source;
const SOURCES = [
  ['moon', byId('moon')],
  ['saturn', byId('saturn')],
  ['au', byId('sun')],
  ['proxima', byId('proxima')],
  ['pleiades', byId('pleiades')],
  ['centre', byId('centre')],
  ['smc', byId('smc')],
  ['andromeda', byId('andromeda')],
  ['virgo', byId('virgo')],
  ['coma', byId('coma')],
  ['distant', byId('distant')],
  ['radar', RUNGS[0].source],
  ['gaiaLimit', RUNGS[1].source],
  ['hosts', RUNGS[2].source],
  ['pantheon', RUNGS[3].source],
  ['calibration', 'https://arxiv.org/abs/2012.08534'],
  ['planck', 'https://arxiv.org/abs/1807.06209'],
];
/** The page of each method, where there is one (relative addresses). */
const LINKS = {
  radar: '../earth-mars-communication/',
  parallax: '../stellar-parallax/',
  cepheids: '../cepheids-and-distance/',
};

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-022');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const say = (key, tokens) => t(`sim022.${key}`, tokens);

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

// ---- Numbers: three figures unless told otherwise, in one of the units of distance ----
/** A positive number to a number of significant figures, three unless told otherwise. */
function figures(/** @type {number} */ value, significant = 3) {
  if (value === 0) return formatNumber(0, 0);
  const rounded = Number(value.toPrecision(significant));
  return formatNumber(rounded, Math.max(0, significant - 1 - Math.floor(Math.log10(rounded))));
}

/**
 * The unit a distance reads in: kilometres to a little under the Earth's orbit, astronomical
 * units to a hundred of them, then parsecs, kiloparsecs, megaparsecs and gigaparsecs.
 * @param {number} metres
 */
function distanceUnit(metres) {
  if (metres < 1e11) return { name: 'km', size: 1000 };
  if (metres < 100 * ASTRONOMICAL_UNIT) return { name: 'au', size: ASTRONOMICAL_UNIT };
  if (metres < 1e3 * PARSEC) return { name: 'pc', size: PARSEC };
  if (metres < 1e6 * PARSEC) return { name: 'kpc', size: 1e3 * PARSEC };
  if (metres < 1e9 * PARSEC) return { name: 'Mpc', size: MEGAPARSEC };
  return { name: 'Gpc', size: 1e9 * PARSEC };
}
const unitName = (/** @type {string} */ name) => name.toLowerCase();
const distanceText = (
  /** @type {number} */ metres,
  /** @type {{ name: string, size: number }} */ unit = distanceUnit(metres),
) => `${figures(metres / unit.size)}${NO_BREAK}${say(`unit.${unitName(unit.name)}`)}`;

/** The time light needs, in the unit it reads in. @param {number} seconds */
function timeText(seconds) {
  /** @type {[number, string][]} */
  const steps = [
    [60, 's'],
    [3600, 'min'],
    [SECONDS_PER_DAY, 'h'],
    [YEAR, 'd'],
    [1e3 * YEAR, 'y'],
    [1e6 * YEAR, 'ky'],
    [1e9 * YEAR, 'my'],
  ];
  const sizes = {
    s: 1,
    min: 60,
    h: 3600,
    d: SECONDS_PER_DAY,
    y: YEAR,
    ky: 1e3 * YEAR,
    my: 1e6 * YEAR,
    gy: 1e9 * YEAR,
  };
  const name = /** @type {keyof typeof sizes} */ (
    steps.find(([limit]) => seconds < limit)?.[1] ?? 'gy'
  );
  return `${figures(seconds / sizes[name])}${NO_BREAK}${say(`unit.${name}`)}`;
}

/** The distance in kilometres as a number times a power of ten. @param {number} kilometres */
function kilometresText(kilometres) {
  const exponent = Math.floor(Math.log10(kilometres));
  const mantissa = Number((kilometres / 10 ** exponent).toPrecision(3));
  const digits = [...String(Math.abs(exponent))]
    .map((digit) => SUPERSCRIPT[Number(digit)])
    .join('');
  return say('kilometres', {
    mantissa: formatNumber(mantissa, 2),
    exponent: `${exponent < 0 ? '⁻' : ''}${digits}`,
  });
}

/** The per cent of an uncertainty, two figures. */
const percent = (/** @type {number} */ value) => figures(value, 2);
const rate = (/** @type {number} */ value, /** @type {number} */ decimals) =>
  formatNumber(value, decimals);

// ---- Static texts ----
document.title = say('title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['#scale-note', 'scale'],
  ['#picture-heading', 'picture.heading'],
  ['#range-heading', 'range.heading'],
  ['#object-label', 'select.label'],
  ['#rungs-hint', 'rungs.hint'],
  ['#objects-hint', 'objects.hint'],
  ['#panel-heading', 'panel.heading'],
  ['#chain-heading', 'chain.heading'],
  ['#chain-below', 'chain.below'],
  ['#sliders-heading', 'sliders.heading'],
  ['#sliders-hint', 'sliders.hint'],
  ['#explain-shared', 'explain.shared'],
  ['#explain-range', 'explain.range'],
  ['#sliders-starts', 'sliders.starts'],
  ['#closing-heading', 'closing.heading'],
  ['#closing-statement', 'closing.statement'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-idea', 'explain.idea'],
  ['#explain-calibration', 'explain.calibration'],
  ['#explain-sources', 'explain.sources'],
  ['#explain-far', 'explain.far'],
  ['#explain-examples', 'explain.examples'],
  ['#explain-start', 'explain.start'],
  ['#sources-heading', 'sources.heading'],
  ['#marks-note', 'marks'],
]) {
  setText(selector, say(key));
}
setText('[data-testid="reset"]', t('controls.reset'));
byTestId('stage').setAttribute('aria-label', say('picture.label'));
byTestId('range').setAttribute('aria-label', say('range.label'));
find('#sources').append(
  ...SOURCES.map(([id, href]) =>
    el('li', {}, [el('a', { class: 'muted', href, text: say(`source.${id}`) })]),
  ),
);

/**
 * A text that keeps the room of the longest of its variants: they lie hidden under it.
 * @param {HTMLElement} node @param {string[]} variants
 * @returns {(text: string) => void}
 */
function stacked(node, variants) {
  node.classList.add('stack');
  const now = el('span', { class: 'now' });
  node.append(
    now,
    ...[...new Set(variants)].map((text) =>
      el('span', { class: 'sizer', 'aria-hidden': 'true', text }),
    ),
  );
  return (text) => {
    now.textContent = text;
  };
}

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const session = createSession({ reducedMotion });
let current = session.getState();
const sample = examples();

const rungName = (/** @type {string} */ id) => say(`rung.${id}`);
const objectName = (/** @type {string} */ id) => say(`object.${id}`);

// ---- Choices ----
const select = /** @type {HTMLSelectElement} */ (byTestId('object-select'));
select.append(
  el('option', { value: '', text: say('select.free'), hidden: '' }),
  ...OBJECTS.map(({ id }) => el('option', { value: id, text: objectName(id) })),
);
select.addEventListener('change', () => {
  if (select.value) session.chooseObject(select.value);
});

const stepButtons = STEPS.map((id) => {
  const button = el('button', {
    type: 'button',
    class: 'step',
    'data-testid': `step-${id}`,
    text: say(`step.${id}`),
  });
  button.addEventListener('click', () => session.chooseStep(id));
  return { id, button };
});
find('#steps').setAttribute('aria-label', say('steps.label'));
find('#steps').append(...stepButtons.map(({ button }) => button));

const rungButtons = RUNG_IDS.map((id) => {
  const button = el('button', {
    type: 'button',
    class: 'preset rung',
    'data-testid': `rung-${id}`,
    text: rungName(id),
  });
  button.style.borderLeftColor = /** @type {Record<string, string>} */ (RUNG_COLORS)[id];
  button.addEventListener('click', () => session.chooseRung(id));
  return { id, button };
});
find('#rung-group').setAttribute('aria-label', say('rungs.hint'));
find('#rung-group').append(...rungButtons.map(({ button }) => button));

// ---- The worked examples, by the numbers of the models ----
/** @param {string} id */
function exampleText(id) {
  const e = /** @type {any} */ (sample)[id];
  switch (id) {
    case 'radar':
      return say('example.radar', {
        time: formatNumber(e.roundTrip, 2),
        distance: figures(e.distance / 1000),
      });
    case 'parallax':
      return say('example.parallax', {
        parallax: formatNumber(e.parallax / (Math.PI / 180 / 3600 / 1000), 2),
        error: formatNumber(e.error / (Math.PI / 180 / 3600 / 1000), 2),
        distance: figures(e.distance / PARSEC),
        years: figures(e.distance / LIGHT_YEAR),
      });
    case 'cepheids':
      return say('example.cepheids', {
        period: formatNumber(e.periodDays, 1),
        absolute: formatNumber(e.absolute, 2),
        apparent: formatNumber(e.apparent, 2),
        modulus: formatNumber(e.modulus, 2),
        distance: figures(e.distance / (1e3 * PARSEC)),
      });
    case 'supernovae':
      return say('example.supernovae', {
        apparent: formatNumber(e.apparent, 3),
        absolute: formatNumber(e.absolute, 3),
        modulus: formatNumber(e.modulus, 3),
        distance: figures(e.distance / MEGAPARSEC),
        published: figures(e.published / MEGAPARSEC),
      });
    default:
      return say('example.redshift', {
        z: formatNumber(e.z, 4),
        speed: figures(e.speed / 1000),
        h0: formatNumber((e.h0 * MEGAPARSEC) / 1000, 2),
        distance: figures(e.distance / MEGAPARSEC),
        full: figures(e.full / MEGAPARSEC),
      });
  }
}
const setObjectLine = stacked(find('#rungs-object'), [
  say('rungs.free'),
  ...OBJECTS.map(({ id }) => say('rungs.object', { name: say(`label.${id}`) })),
]);
const setHeading = stacked(
  find('#rung-heading'),
  RUNG_IDS.map((id) => say('rungpanel.heading', { name: rungName(id) })),
);
const setHow = stacked(
  find('#rung-how'),
  RUNG_IDS.map((id) => say(`how.${id}`)),
);
const setExample = stacked(find('#rung-example'), RUNG_IDS.map(exampleText));
const linkNode = find('#rung-link');
const noLink = find('#rung-nolink');
const setLink = stacked(
  noLink,
  [say('link.none'), ...Object.keys(LINKS).map((id) => say(`link.${id}`))].map(String),
);

// ---- What reaches the distance, and the chain beneath ----
/** @param {string[]} ids */
function reachText(ids) {
  const names = ids.map(rungName);
  if (names.length === 0) return say('chain.none');
  if (names.length === 1) return say('chain.reach.one', { a: names[0] });
  return say('chain.reach.two', { a: names.slice(0, -1).join(', '), b: names[names.length - 1] });
}
const setReach = stacked(find('#chain-reach'), [
  reachText([]),
  ...OBJECTS.map((one) => reachText(rungsReaching(one.distance))),
]);
const chainItems = [...RUNG_IDS].reverse().map((id) => {
  const item = el('li', { 'data-testid': `chain-${id}`, text: say(`chain.${id}`) });
  return { id, item };
});
find('#chain-list').append(...chainItems.map(({ item }) => item));
// All five lie hidden under the list, so that it has the room of the longest chain.
find('#chain-list').after(
  el(
    'ol',
    { class: 'chain-list sizer', 'aria-hidden': 'true', id: 'chain-sizer' },
    RUNG_IDS.map((id) => el('li', { text: say(`chain.${id}`) })),
  ),
);

// ---- The numeric panel ----
const textRow = (/** @type {string} */ key, /** @type {string[]} */ reserve) => ({
  key,
  labelKey: `sim022.panel.${key}`,
  type: /** @type {const} */ ('text'),
  reserve,
});
const UNIT_NAMES = ['km', 'au', 'pc', 'kpc', 'Mpc', 'Gpc'];
const widest = UNIT_NAMES.map(
  (name) => `1${NO_BREAK}000${NO_BREAK}${say(`unit.${unitName(name)}`)}`,
);
widest.push(`100${NO_BREAK}000${NO_BREAK}000${NO_BREAK}${say('unit.km')}`);
const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    textRow('distance', widest),
    textRow('kilometres', [kilometresText(9.99e23), kilometresText(3.84e5)]),
    textRow('lightTime', [timeText(2.5e16), `1${NO_BREAK}000${NO_BREAK}${say('unit.ky')}`]),
  ],
});
find('#panel').append(panel.element);

// ---- The sliders of uncertainty ----
const sliders = RUNG_IDS.map((id, index) => {
  const slider = createLabeledSlider({
    numberFormat,
    id: `uncertainty-${id}`,
    testId: `slider-${id}`,
    labelKey: `sim022.rung.${id}`,
    min: Math.log10(SLIDER_RANGE.min),
    max: Math.log10(SLIDER_RANGE.max),
    step: 'any',
    position: Math.log10(current.sigmas[index]),
    decimals: 3,
    readoutWidth: 9,
    toValue: (at) => Math.min(Math.max(10 ** at, SLIDER_RANGE.min), SLIDER_RANGE.max),
    format: (value) => `${percent(value)}${NO_BREAK}%`,
    onInput: (value) => session.setUncertainty(id, value),
    t,
  });
  find('#sliders').append(slider.element);
  return { id, slider };
});

// ---- The conclusion: the two rates and the learner's ----
const rateText = (
  /** @type {number} */ value,
  /** @type {number} */ error,
  /** @type {number} */ decimals,
) =>
  `${say('closing.rate', { value: rate(value, decimals), error: rate(error, decimals) })}${NO_BREAK}${say('closing.unit')}`;
const rangeRateText = (/** @type {number} */ low, /** @type {number} */ high) =>
  `${say('closing.range', { low: rate(low, 1), high: rate(high, 1) })}${NO_BREAK}${say('closing.unit')}`;
const closingRow = (/** @type {string} */ key, /** @type {string[]} */ reserve) => ({
  key,
  labelKey: `sim022.closing.${key}`,
  type: /** @type {const} */ ('text'),
  reserve,
});
const closing = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'closing-heading',
  rows: [
    closingRow('ladder', [rateText(current.rate.ladder.value, current.rate.ladder.error, 2)]),
    closingRow('early', [rateText(current.rate.early.value, current.rate.early.error, 1)]),
    closingRow('yours', [rangeRateText(0, 999.9)]),
  ],
});
find('#closing-panel').append(closing.element);
const setNeeds = stacked(find('#closing-needs'), [
  say('closing.needs', { percent: formatNumber(99.9, 1) }),
]);
const setReaches = stacked(find('#closing-reach'), [say('closing.reaches'), say('closing.apart')]);

// ---- Labels, pictures ----
const labels = createLabelsSwitch({ t, stage: find('[data-region="stage"]') });
find('#labels').append(labels.element);

const stageBox = find('[data-region="stage"]');
const LABEL_IDS = [
  ...OBJECTS.map((one) => `object-${one.id}`),
  ...RUNG_IDS.flatMap((id) => [`rung-${id}`, `unc-${id}`]),
  'band-0',
  'band-1',
  'band-2',
  'arrow',
  ...['au', 'pc', 'kpc', 'mpc', 'gpc'].map((id) => `tick-${id}`),
  'marker',
];
/** @type {Record<string, HTMLElement>} */
const labelNodes = {};
for (const id of LABEL_IDS) {
  const node = el('span', { class: 'body-label', 'data-testid': `label-${id}` });
  labelNodes[id] = node;
  stageBox.insertBefore(node, byTestId('marker-handle'));
}
for (const one of OBJECTS) labelNodes[`object-${one.id}`].textContent = say(`label.${one.id}`);
for (const id of RUNG_IDS) labelNodes[`rung-${id}`].textContent = rungName(id);
for (const [index] of [0, 1, 2].entries()) labelNodes[`band-${index}`].textContent = say('band');
labelNodes.arrow.textContent = say('arrow');
for (const id of ['au', 'pc', 'kpc', 'mpc', 'gpc']) {
  labelNodes[`tick-${id}`].textContent = say(`tick.${id}`);
}

const stageCanvas = byTestId('stage');
const handle = byTestId('marker-handle');
/** @type {ReturnType<typeof ladderLayout> | null} */
let layout = null;
let lastSizes = '';
/** @type {ReturnType<typeof labelBoxes>} */
let lastBoxes = [];

function paintLadder() {
  const { width, height } = stageCanvas.getBoundingClientRect();
  if (width === 0) return;
  const ctx = fitCanvas(stageCanvas, { width, height, dpr: window.devicePixelRatio });
  const size = { width, height };
  /** @type {Record<string, { width: number, height: number }>} */
  const sizes = {};
  for (const id of LABEL_IDS) {
    sizes[id] = { width: labelNodes[id].offsetWidth, height: labelNodes[id].offsetHeight };
  }
  lastSizes = JSON.stringify(sizes);
  layout = ladderLayout(size, sizes, current);
  drawLadder(ctx, current, size, layout);
  lastBoxes = labelBoxes(layout, sizes, size);
  for (const box of lastBoxes) {
    const node = labelNodes[box.id];
    node.hidden = !box.shown;
    node.style.transform = `translate(${box.x}px, ${box.y}px)`;
  }
  handle.style.transform = `translateX(${layout.marker.x}px)`;
}

const rangeCanvas = byTestId('range');
const rangeBox = rangeCanvas.parentElement;
const RANGE_IDS = ['range-low', 'range-high', 'range-centre'];
/** @type {Record<string, HTMLElement>} */
const rangeNodes = {};
for (const id of RANGE_IDS) {
  rangeNodes[id] = el('span', { class: 'stage-note', 'data-testid': `label-${id}` });
  rangeBox.append(rangeNodes[id]);
}

function paintRange() {
  const { width, height } = rangeCanvas.getBoundingClientRect();
  if (width === 0) return;
  const ctx = fitCanvas(rangeCanvas, { width, height, dpr: window.devicePixelRatio });
  const size = { width, height };
  const unit = distanceUnit(current.distance);
  rangeNodes['range-low'].textContent = say('range.low', {
    low: distanceText(current.range.low, unit),
  });
  rangeNodes['range-high'].textContent = say('range.high', {
    high: distanceText(current.range.high, unit),
  });
  rangeNodes['range-centre'].textContent = say('range.centre', {
    distance: distanceText(current.distance, unit),
  });
  const now = rangeLayout(size, current);
  drawRange(ctx, current, size, now);
  for (const { id, anchor } of now.labels) {
    const node = rangeNodes[id];
    const { x, y } = placeFixed(
      anchor,
      { width: node.offsetWidth, height: node.offsetHeight },
      size,
    );
    node.style.transform = `translate(${x}px, ${y}px)`;
  }
}

new ResizeObserver(() => {
  paintLadder();
  paintRange();
}).observe(stageCanvas);
new ResizeObserver(paintRange).observe(rangeCanvas);
// A label that changes its width, as when the fonts arrive, places everything again.
const labelWatch = new ResizeObserver(() => {
  const sizes = JSON.stringify(
    Object.fromEntries(
      LABEL_IDS.map((id) => [
        id,
        { width: labelNodes[id].offsetWidth, height: labelNodes[id].offsetHeight },
      ]),
    ),
  );
  if (sizes !== lastSizes) paintLadder();
});
for (const id of LABEL_IDS) labelWatch.observe(labelNodes[id]);
document.fonts?.ready.then(() => {
  paintLadder();
  paintRange();
});

// ---- The marker: a key, a finger or a mouse moves it ----
/** @param {PointerEvent} event */
function positionAt(event) {
  const box = stageCanvas.getBoundingClientRect();
  const { axis } = /** @type {NonNullable<typeof layout>} */ (layout);
  const share = (event.clientX - box.left - axis.x0) / (axis.x1 - axis.x0);
  return AXIS.min + share * (AXIS.max - AXIS.min);
}
/** How near a tap must be to the dot of an object to take it, px. */
const TAP = 14;
stageBox.addEventListener('pointerdown', (/** @type {PointerEvent} */ event) => {
  const lay = layout;
  if (event.button !== 0 || !lay) return;
  const box = stageCanvas.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  if (current.step === 'rungs') {
    const hit = lay.rungs.find((r) => x >= r.x0 && x <= r.x1 && y >= r.top && y <= r.bottom);
    if (hit) session.chooseRung(hit.id);
    return;
  }
  // The name of an object, or its dot on the axis, takes the object.
  const named = lastBoxes.find(
    (b) =>
      b.id.startsWith('object-') &&
      x >= b.x &&
      x <= b.x + b.width &&
      y >= b.y &&
      y <= b.y + b.height,
  );
  if (named) {
    session.chooseObject(named.id.slice('object-'.length));
    return;
  }
  const dot = lay.objects
    .filter((o) => Math.abs(y - lay.axis.y) <= TAP && Math.abs(x - o.x) <= TAP)
    .sort((a, b) => Math.abs(x - a.x) - Math.abs(x - b.x))[0];
  if (dot) {
    session.chooseObject(dot.id);
    return;
  }
  event.preventDefault();
  stageBox.setPointerCapture(event.pointerId);
  session.setPosition(positionAt(event));
  handle.focus({ preventScroll: true });
});
stageBox.addEventListener('pointermove', (/** @type {PointerEvent} */ event) => {
  if (layout && current.step !== 'rungs' && stageBox.hasPointerCapture(event.pointerId))
    session.setPosition(positionAt(event));
});
handle.addEventListener('keydown', (/** @type {KeyboardEvent} */ event) => {
  /** @type {Record<string, () => void>} */
  const keys = {
    ArrowRight: () => session.moveBy(KEY_STEP),
    ArrowUp: () => session.moveBy(KEY_STEP),
    ArrowLeft: () => session.moveBy(-KEY_STEP),
    ArrowDown: () => session.moveBy(-KEY_STEP),
    PageUp: () => session.moveBy(1),
    PageDown: () => session.moveBy(-1),
    Home: () => session.setPosition(AXIS.min),
    End: () => session.setPosition(AXIS.max),
  };
  const act = keys[event.key];
  if (!act) return;
  event.preventDefault();
  act();
});
handle.setAttribute('role', 'slider');
handle.setAttribute('aria-orientation', 'horizontal');
handle.setAttribute('aria-label', say('marker.label'));
handle.setAttribute('aria-valuemin', String(AXIS.min));
handle.setAttribute('aria-valuemax', String(AXIS.max));

byTestId('reset').addEventListener('click', () => {
  labels.reset();
  session.reset();
});

/**
 * Shows one state: texts, controls, panel and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  const unit = distanceUnit(state.distance);
  panel.setText('distance', distanceText(state.distance, unit));
  panel.setText('kilometres', kilometresText(state.panel.kilometres));
  panel.setText('lightTime', timeText(state.panel.lightSeconds));

  const chosenName = state.objectId ? objectName(state.objectId) : null;
  select.value = state.objectId ?? '';
  for (const { id, button } of stepButtons)
    button.setAttribute('aria-pressed', String(id === state.step));
  find('.module').dataset.step = state.step;
  for (const part of document.querySelectorAll('[data-for]')) {
    const side = /** @type {HTMLElement} */ (part);
    side.hidden = side.dataset.for !== state.step;
  }
  find('[data-region="range"]').hidden = state.step !== 'errors';
  byTestId('marks-note').hidden = !(state.step === 'rungs' && state.rung === 'parallax');
  handle.hidden = state.step === 'rungs';
  setObjectLine(
    state.objectId
      ? say('rungs.object', { name: say(`label.${state.objectId}`) })
      : say('rungs.free'),
  );
  for (const { id, button } of rungButtons)
    button.setAttribute('aria-pressed', String(id === state.rung));

  const text = chosenName
    ? say('marker.named', {
        name: say(`label.${state.objectId}`),
        distance: distanceText(state.distance, unit),
      })
    : say('marker.free', { distance: distanceText(state.distance, unit) });
  labelNodes.marker.textContent = text;
  labelNodes.marker.hidden = state.step === 'rungs';
  handle.setAttribute('aria-valuenow', String(state.position));
  handle.setAttribute('aria-valuetext', text);
  for (const one of OBJECTS)
    labelNodes[`object-${one.id}`].dataset.chosen = String(one.id === state.objectId);
  for (const [index, id] of RUNG_IDS.entries()) {
    labelNodes[`rung-${id}`].dataset.dim = String(!state.reaching.includes(id));
    labelNodes[`unc-${id}`].textContent = say('unc.label', {
      total: percent(state.accumulated[index]),
    });
    labelNodes[`unc-${id}`].hidden = state.step !== 'errors';
  }

  setReach(reachText(state.reaching));
  for (const { id, item } of chainItems) item.dataset.inChain = String(state.chain.includes(id));

  setHeading(say('rungpanel.heading', { name: rungName(state.rung) }));
  setHow(say(`how.${state.rung}`));
  setExample(exampleText(state.rung));
  const link = /** @type {Record<string, string>} */ (LINKS)[state.rung];
  linkNode.hidden = !link;
  setLink(link ? '' : say('link.none'));
  if (link) {
    linkNode.setAttribute('href', link);
    linkNode.textContent = say(`link.${state.rung}`);
  }

  for (const [index, { slider }] of sliders.entries())
    slider.setPosition(Math.log10(state.sigmas[index]));

  closing.setText('ladder', rateText(state.rate.ladder.value, state.rate.ladder.error, 2));
  closing.setText('early', rateText(state.rate.early.value, state.rate.early.error, 1));
  closing.setText('yours', rangeRateText(state.rate.low, state.rate.high));
  setNeeds(say('closing.needs', { percent: percent(state.rate.percentNeeded) }));
  setReaches(say(state.rate.reachesEarly ? 'closing.reaches' : 'closing.apart'));

  paintLadder();
  paintRange();
}

session.subscribe(() => show(session.getState()));
show(current);

// ---- Time: nothing moves by itself; the frame driver only lets the marker glide ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim022: {
    /** The page has no clock: the stub lets the shared tests treat it as one that is stopped. */
    clock: { time: 0, state: 'stopped' },
    session,
    layout: () => layout,
    /**
     * Shows one state of the page, independently of the session and of the label switch: labels
     * are shown unless the parameters say otherwise.
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     */
    renderFrame(parameters) {
      labels.set(parameters.labels ?? true);
      const state = frameState(parameters);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
