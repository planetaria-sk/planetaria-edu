// SIM-014, angles on the sky, three parts (by day, by night, the comparison of sizes): wires the
// states of the day and night views, the pictures and the interface kit. Every user-facing string comes from a locale file.
import { dateOfTime, timeOfDate } from '../../lib/core/calendar.js';
import { DAY_STEPS, LOCAL_OFFSET, SITE, dayState } from '../../lib/core/day-view.js';
import { REGIONS, nightState } from '../../lib/core/night-view.js';
import { levelsOf, regionView } from '../../lib/core/region-view.js';
import { sizeChart } from '../../lib/core/size-chart.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { ARCMINUTE, ARCSECOND, DEGREE, inUnits } from '../../lib/physics/angles.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import { PLEIADES_SCALE } from '../../lib/core/night-view.js';
import { LABELS, domeLabels, domeLayout, drawDome } from '../../lib/render/dome-scene.js';
import { drawEyepiece, eyepieceLabels, eyepieceLayout } from '../../lib/render/eyepiece-scene.js';
import { placeFixed } from '../../lib/render/labels.js';
import { labelsWithRoom } from '../../lib/render/label-room.js';
import { drawMoon } from '../../lib/render/moon-scene.js';
import { chartLabels, chartLayout, drawChart } from '../../lib/render/size-chart-scene.js';
import { el } from '../../lib/ui/dom.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { loadCatalogue } from '../../lib/ui/load-catalogue.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';
import { createNumericPanel } from '../../lib/ui/panel.js';
import { regionSentence } from './region-text.js';
import { sentenceValues } from './sentence-values.js';

/** The sources the page names, in the order it lists them. */
const SOURCES = [
  ['moon', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html'],
  ['sun', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html'],
  ['phases', 'https://aa.usno.navy.mil/api/moon/phases/year?year=2027'],
  ['sidereal', 'https://aa.usno.navy.mil/faq/GAST'],
  ['precession', 'https://en.wikipedia.org/wiki/Axial_precession'],
  ['elements', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html'],
  ['tilt', 'https://en.wikipedia.org/wiki/Axial_tilt'],
  ['hyg', 'https://www.astronexus.com/projects/hyg'],
  ['wds', 'https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=B/wds'],
  ['mamajek', 'https://arxiv.org/abs/0911.5028'],
  ['tokovinin', 'https://arxiv.org/abs/2109.09118'],
  [
    'pleiades',
    'https://commons.wikimedia.org/wiki/File:The_Pleiades_Star_Cluster_(48824393137).jpg',
  ],
  ['chart', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/'],
  ['proxima', 'https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/355'],
];
const UNITS = /** @type {const} */ (['deg', 'arcmin', 'arcsec', 'mas']);
const SYMBOLS = { deg: '°', arcmin: '′', arcsec: '″' };

const { numberFormat, formatNumber } = pageNumbers();
const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-014');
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

// ---- The catalogue of stars: without it the night part is not offered ----
/** @type {import('../../lib/physics/star-catalogue.js').Catalogue | null} */
let catalogue = null;
try {
  catalogue = await loadCatalogue();
} catch {
  catalogue = null;
}
const PHOTO = new URL('../../assets/images/rahn-pleiades-m45.jpg', import.meta.url);
/** The photograph of the Pleiades, once loaded; the eyepiece is drawn again then. */
let photo = /** @type {HTMLImageElement | null} */ (null);

// ---- Numbers ----
/** An angle in degrees, whole. @param {number} angle rad */
const degrees = (angle) => `${formatNumber(angle / DEGREE, 0)}°`;
/** Digits after the point for a value that is not large: three figures are shown. @param {number} v */
const fine = (v) => (v >= 100 ? 0 : Math.max(0, 2 - Math.floor(Math.log10(Math.abs(v) || 1))));
/** An angle in one of the four units. @param {number} angle rad @param {typeof UNITS[number]} unit */
function inUnit(angle, unit) {
  const value = inUnits(angle)[unit];
  if (unit === 'mas') return `${formatNumber(value, fine(value))}\u00a0${t('sim014.unit.mas')}`;
  if (unit === 'deg') return `${formatNumber(value, value >= 1 ? 2 : fine(value))}°`;
  return `${formatNumber(value, fine(value))}${SYMBOLS[unit]}`;
}
/** An angle in the one unit that suits it, short: for the scale bars and the lengths. @param {number} angle rad */
function shortAngle(angle) {
  const [value, mark] =
    angle >= DEGREE * 0.999
      ? [angle / DEGREE, '°']
      : angle >= ARCMINUTE * 0.999
        ? [angle / ARCMINUTE, '′']
        : [angle / ARCSECOND, '″'];
  const rounded = Math.round(value * 10) / 10;
  return `${formatNumber(value, value >= 100 || Number.isInteger(rounded) ? 0 : 1)}${mark}`;
}

/** The unit each view of a region is measured in: what the learner is meant to read. */
const EYE_UNIT = /** @type {const} */ ({
  bowl0: 'deg',
  mizar0: 'arcmin',
  mizar1: 'arcsec',
  pleiades0: 'arcmin',
  lyrae0: 'arcsec',
  lyrae1: 'arcsec',
  lyrae2: 'arcsec',
  planet0: 'arcsec',
});
/** An angle in the unit of the open view, short. @param {number} angle rad */
function inEyeUnit(angle) {
  const unit = EYE_UNIT[/** @type {keyof typeof EYE_UNIT} */ (`${view.region}${view.level}`)];
  const [value, mark] =
    unit === 'deg'
      ? [angle / DEGREE, '°']
      : unit === 'arcmin'
        ? [angle / ARCMINUTE, '′']
        : [angle / ARCSECOND, '″'];
  const rounded = Math.round(value * 10) / 10;
  return `${formatNumber(value, value >= 100 || Number.isInteger(rounded) ? 0 : 1)}${mark}`;
}

/** The date and the time of the picture, in Central European Summer Time. @param {number} time */
function timeText(time) {
  const local = time + LOCAL_OFFSET;
  const date = dateOfTime(local);
  const minutes = Math.round((local - timeOfDate(date.year, date.month, date.day)) / 60);
  return t('sim014.time', {
    date: formatDate(date, t),
    time: `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`,
    latitude: formatNumber(SITE.latitude / DEGREE, 1),
  });
}

// ---- Texts ----
document.title = t('sim014.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-region="scale"]', 'scale'],
  ['[data-region="assumptions"]', 'assumptions'],
  ['[data-testid="composed"]', 'composed'],
  ['[data-testid="chart-composed"]', 'chart.composed'],
  ['[data-testid="back"]', 'back'],
  ['[data-testid="next"]', 'next'],
  ['#panel-heading', 'panel.heading'],
  ['#phases-heading', 'phases.heading'],
  ['#regions-heading', 'regions.heading'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-idea', 'explain.idea'],
  ['#explain-units', 'explain.units'],
  ['#explain-moon', 'explain.moon'],
  ['#explain-sea', 'explain.sea'],
  ['#parallax-lead', 'parallax.lead'],
  ['[data-testid="link-parallax"]', 'parallax.link'],
  ['#sources-heading', 'sources'],
]) {
  setText(selector, t(`sim014.${key}`));
}
find('#sources').append(
  ...SOURCES.map(([id, href]) =>
    el('li', {}, [el('a', { class: 'muted', href, text: t(`sim014.source.${id}`) })]),
  ),
);
byTestId('stage').setAttribute('aria-label', t('sim014.stage'));
byTestId('chart').setAttribute('aria-label', t('sim014.chart.stage'));
byTestId('eyepiece').setAttribute('aria-label', t('sim014.eye.stage'));
find('#steps').setAttribute('aria-label', t('sim014.steps'));
find('#parts').setAttribute('aria-label', t('sim014.parts'));
find('#regions').setAttribute('aria-label', t('sim014.regions.heading'));
find('#levels').setAttribute('aria-label', t('sim014.eye.heading'));

// ---- State ----
const PARTS = /** @type {const} */ (['day', 'night', 'sizes']);
const view = {
  part: /** @type {typeof PARTS[number]} */ ('day'),
  step: 'circle',
  phase: 2,
  focus: 0,
  grid: /** @type {'horizon' | 'radec' | 'off'} */ ('horizon'),
  /** Whether the learner has used a grid switch: until then each part and step has its default. */
  touched: false,
  /** The region of the night picture open in the eyepiece, and how far it is enlarged. */
  region: /** @type {string | null} */ (null),
  level: 0,
};
/** The grid shown: the learner's choice once made, else the default (SIM-014.2). */
const gridOf = () =>
  view.touched
    ? view.grid
    : view.part === 'night' || ['circle', 'half'].includes(view.step)
      ? 'horizon'
      : 'off';
const chart = sizeChart();
/** @returns {ReturnType<typeof dayState> | ReturnType<typeof nightState>} */
const stateOf = () =>
  view.part === 'night' && catalogue
    ? nightState({ catalogue, region: view.region })
    : dayState(view);
let current = stateOf();

const choice = (
  /** @type {string} */ testId,
  /** @type {string} */ text,
  /** @type {() => void} */ act,
) => {
  const button = el('button', { type: 'button', class: 'choice', 'data-testid': testId, text });
  button.addEventListener('click', act);
  return button;
};
const partButtons = PARTS.map((id) => {
  const button = choice(`part-${id}`, t(`sim014.part.${id}`), () => selectPart(id));
  if (id === 'night' && !catalogue) {
    /** @type {HTMLButtonElement} */ (button).disabled = true;
    button.title = t('sim014.night.unavailable');
  }
  return { id, button };
});
find('#parts').append(...partButtons.map(({ button }) => button));
const steps = DAY_STEPS.map((id) => {
  const button = choice(`step-${id}`, t(`sim014.step.${id}.button`), () => go(id));
  button.setAttribute('aria-label', t(`sim014.step.${id}.title`));
  button.setAttribute('title', t(`sim014.step.${id}.title`));
  return { id, button };
});
find('#steps').append(...steps.map(({ button }) => button));
byTestId('back').addEventListener('click', () => go(DAY_STEPS[DAY_STEPS.indexOf(view.step) - 1]));
byTestId('next').addEventListener('click', () => go(DAY_STEPS[DAY_STEPS.indexOf(view.step) + 1]));

/** The text of every step, all in one place, so that its room never changes. */
const stories = DAY_STEPS.map((step) => {
  const heading = el('h2', { text: t(`sim014.step.${step}.title`) });
  return {
    step,
    heading,
    element: el('article', {}, [heading, el('p', { text: t(`sim014.step.${step}.text`) })]),
  };
});
find('#story').append(...stories.map(({ element }) => element));

// ---- The regions of the night picture and the eyepiece ----
const regionButtons = REGIONS.map((id, i) => {
  const button = choice(
    `region-${id}`,
    t('sim014.region.item', { n: formatNumber(i + 1, 0), name: t(`sim014.region.name.${id}`) }),
    () => selectRegion(id),
  );
  button.classList.add('region-item');
  return { id, button };
});
find('#regions').append(...regionButtons.map(({ button }) => button));
const levelButtons = [0, 1, 2].map((n) =>
  choice(`level-${n}`, '', () => {
    view.level = n;
    show();
  }),
);
find('#levels').append(...levelButtons);

/** Opens a region in the eyepiece, from the list or from the picture. @param {string} id @param {number} [level] */
function selectRegion(id, level = 0) {
  view.region = id;
  view.level = level;
  view.focus = 0;
  show();
}
/** Goes to a part of the page. @param {typeof PARTS[number]} part */
function selectPart(part) {
  view.part = part;
  view.focus = 0;
  show();
}

// ---- The table of four units, for the angle the step or region marks ----
const widest = dayState({ step: 'circle' }).angles[0].value;
const nameOfAngle = el('p', { class: 'muted', 'data-testid': 'panel-name' });
const panel = createNumericPanel({
  t,
  numberFormat,
  labelledBy: 'panel-heading',
  rows: UNITS.map((unit) => ({
    key: unit,
    labelKey: `sim014.panel.${unit}`,
    type: /** @type {const} */ ('text'),
    reserve: [inUnit(widest, unit), inUnit(0.5 * ARCSECOND, unit), inUnit(45 * ARCMINUTE, unit)],
  })),
});
find('#panels').append(nameOfAngle, panel.element);
/** The choice of the angle the table shows, where a step or region marks two. */
const focusButtons = [0, 1].map((n) => {
  const button = choice(`angle-${n}`, '', () => {
    view.focus = n;
    show();
  });
  return button;
});
find('#focus').append(...focusButtons);
find('#focus').setAttribute('aria-label', t('sim014.panel.heading'));

/** The angles of the part, step or region on view. */
function anglesOnView() {
  if (view.part === 'sizes') return [{ id: 'parallax', value: chart.proxima.parallax }];
  if (view.part === 'night' && catalogue) {
    if (view.region)
      return regionView({ catalogue, region: view.region, level: view.level }).angles;
    return [{ id: 'polaris', value: /** @type {any} */ (current).night.polarisAltitude }];
  }
  return /** @type {ReturnType<typeof dayState>} */ (current).angles;
}

// ---- Controls under the table ----
const labels = createLabelsSwitch({ t, stage: find('main.sim') });
/** A switch for one of the grids: the two take turns, or both are off. */
function gridSwitch(/** @type {'horizon' | 'radec'} */ kind) {
  const input = /** @type {HTMLInputElement} */ (
    el('input', { type: 'checkbox', role: 'switch', 'data-testid': `grid-${kind}` })
  );
  input.addEventListener('change', () => {
    view.grid = input.checked ? kind : 'off';
    view.touched = true;
    show();
  });
  return {
    kind,
    input,
    element: el('label', { class: 'switch' }, [
      input,
      el('span', { text: t(`sim014.grid.${kind}`) }),
    ]),
  };
}
const gridSwitches = [gridSwitch('horizon'), gridSwitch('radec')];
const resetButton = el('button', {
  type: 'button',
  'data-testid': 'reset',
  text: t('controls.reset'),
});
resetButton.addEventListener('click', () => {
  Object.assign(view, {
    part: 'day',
    step: 'circle',
    phase: 2,
    focus: 0,
    grid: 'horizon',
    touched: false,
    region: null,
    level: 0,
  });
  labels.reset();
  show();
});
find('#params').append(...gridSwitches.map((s) => s.element), resetButton, labels.element);

// ---- The row of phases under the landscape ----
const row = dayState({}).row;
const rowItems = row.map((phase, i) => {
  const canvas = el('canvas', { width: '64', height: '64', 'aria-hidden': 'true' });
  const button = el('button', { type: 'button', class: 'phase', 'data-testid': `phase-${i}` }, [
    canvas,
    el('span', {
      class: 'phase-angle',
      text: degrees(phase.fromSun),
    }),
    el('span', { class: 'phase-name', text: t(`sim014.phase.${phase.name}`) }),
    el('span', {
      class: 'phase-age',
      text: t(`sim014.phase.age.${i}`, { days: formatNumber(phase.age, 0) }),
    }),
  ]);
  button.addEventListener('click', () => {
    Object.assign(view, { part: 'day', step: 'phases', phase: i, focus: 0 });
    show();
  });
  return { phase, canvas, button };
});
find('#phase-row').append(...rowItems.map(({ button }) => button));

function drawRow() {
  for (const { phase, canvas } of rowItems) {
    const ctx = fitCanvas(/** @type {any} */ (canvas), {
      width: 64,
      height: 64,
      dpr: window.devicePixelRatio,
    });
    ctx.clearRect(0, 0, 64, 64);
    drawMoon(ctx, {
      x: 32,
      y: 32,
      r: 28,
      fromSun: phase.fromSun,
      lit: 0,
      face: 0,
      shine: Math.abs(phase.fromSun - Math.PI / 4) < 1e-9,
      night: true,
    });
  }
}
drawRow();

// ---- The picture of the dome, by day and by night ----
const canvas = byTestId('stage');
const label = (/** @type {string} */ id) => byTestId(`label-${id}`);
const isValue = (/** @type {string} */ id) =>
  ['mark-', 'moon-', 'measure-', 'region-'].some((start) => id.startsWith(start)) ||
  ['ratio', 'polaris-note'].includes(id);
find('#labels').append(
  ...LABELS.map((id) =>
    el('span', { class: isValue(id) ? 'stage-note' : 'body-label', 'data-testid': `label-${id}` }),
  ),
);
/** The boxes of the regions on the night picture, as buttons over it. */
const boxes = REGIONS.map((id, i) => {
  const button = el('button', {
    type: 'button',
    class: 'region-box',
    'data-testid': `region-box-${i + 1}`,
    'aria-label': t(`sim014.region.name.${id}`),
  });
  button.addEventListener('click', () => selectRegion(id));
  return { id, button };
});
find('#labels').append(...boxes.map(({ button }) => button));

/** The camel-case key of a kebab-case label id. @param {string} id */
const camel = (id) => id.replace(/-(\w)/g, (_m, c) => c.toUpperCase());
/** The text of a label, from the locale file and the state. @param {string} id */
function labelText(id) {
  if (['north', 'east', 'south', 'west'].includes(id)) return t(`sim014.compass.${id}`);
  if (id === 'observer' || id === 'zenith') return t(`sim014.${id}`);
  if (id === 'sun' || id === 'moon') return t(`sim014.body.${id}`);
  if (id.startsWith('alt-'))
    return t('sim014.altitude', { angle: formatNumber(Number(id.slice(4)), 0) });
  if (id.startsWith('dec-')) {
    const sign = id.startsWith('dec-m') ? -1 : 1;
    return t('sim014.declination', {
      angle: formatNumber(sign * Number(id.replace(/^dec-m?/, '')), 0),
    });
  }
  if (id.startsWith('ra-'))
    return t('sim014.rightAscension', { hours: formatNumber(Number(id.slice(3)), 0) });
  if (id.startsWith('moon-'))
    return t('sim014.moonAngle', { angle: formatNumber(Number(id.slice(5)), 0) });
  if (id === 'ahead' || id === 'behind') {
    return t(`sim014.mark.${id}`, { angle: formatNumber(180, 0) });
  }
  const night = /** @type {any} */ (current).night;
  if (night) {
    if (id === 'polaris-note')
      return t('sim014.night.polarisNote', {
        altitude: formatNumber(SITE.latitude / DEGREE, 1),
      });
    if (id === 'pleiades')
      return t('sim014.night.pleiades', { factor: formatNumber(night.groups.pleiades.scale, 0) });
    if (id === 'ratio')
      return t('sim014.night.ratio', { ratio: formatNumber(night.pointer.ratio, 0) });
    if (id.startsWith('measure-')) {
      const measure = night.measures.find((/** @type {any} */ m) => `measure-${m.id}` === id);
      return t('sim014.night.measure', { angle: formatNumber(measure.separation / DEGREE, 0) });
    }
    if (id.startsWith('region-'))
      return t('sim014.night.region', { n: formatNumber(Number(id.slice(7)), 0) });
    return t(`sim014.night.${camel(id)}`);
  }
  const mark = /** @type {any} */ (current).marks?.find(
    (/** @type {any} */ m) => `mark-${m.id}` === id,
  );
  return mark ? t(`sim014.mark.${mark.id}`, { angle: formatNumber(mark.value / DEGREE, 0) }) : '';
}

let box = { width: 0, height: 0 };
function paint() {
  const { width, height } = canvas.getBoundingClientRect();
  if (width === 0 || height === 0) return;
  box = { width, height };
  const ctx = fitCanvas(canvas, { width, height, dpr: window.devicePixelRatio });
  const options = { grid: gridOf() };
  drawDome(ctx, /** @type {any} */ (current), box, options);
  const layout = domeLayout(/** @type {any} */ (current), box, options);
  for (const id of LABELS) {
    const element = label(id);
    element.hidden = !Object.hasOwn(layout.anchors, id);
    if (element.hidden) continue;
    element.textContent = labelText(id);
    // The names of the night picture stand in the type of the sketch, with no pill behind them.
    const type = layout.night?.texts[id];
    const base = isValue(id) ? 'stage-note' : 'body-label';
    element.className = type ? `${base} night-text` : base;
    Object.assign(element.style, {
      fontSize: type ? `${type.size}px` : '',
      color: type ? type.colour : '',
      fontWeight: type ? (type.bold ? 'bold' : 'normal') : '',
    });
  }
  const extents = Object.fromEntries(
    LABELS.filter((id) => !label(id).hidden).map((id) => {
      const { offsetWidth, offsetHeight } = label(id);
      return [id, { width: offsetWidth, height: offsetHeight }];
    }),
  );
  // A label with no room, on a small picture, is left out; none is moved.
  const places = domeLabels(layout, extents, box);
  for (const id of Object.keys(extents)) {
    const at = places[id];
    label(id).hidden = !at;
    if (at) label(id).style.transform = `translate(${at.x}px, ${at.y}px)`;
  }
  // The boxes of the regions, over the picture, for the pointer and the keyboard.
  for (const { id, button } of boxes) {
    const found = layout.night?.regions.find((r) => r.id === id);
    button.hidden = !found;
    if (found) {
      Object.assign(button.style, {
        left: `${found.x}px`,
        top: `${found.y}px`,
        width: `${found.width}px`,
        height: `${found.height}px`,
      });
    }
  }
  note(layout);
}

const explainNight = find('#explain-night');
/** What the picture draws not to scale, said under it. */
const noteText = el('p');
find('#under').append(noteText);
function note(/** @type {ReturnType<typeof domeLayout>} */ layout) {
  const sentences = [timeText(current.time)];
  if (layout.night) {
    // Three short lines under the picture; the pole, Polaris and the lean are in the explanation.
    sentences.push(
      t('sim014.night.flat'),
      t('sim014.night.larger', { factor: formatNumber(PLEIADES_SCALE, 0) }),
    );
    const night = /** @type {any} */ (current).night;
    explainNight.textContent = [
      t('sim014.night.pole', {
        altitude: formatNumber(SITE.latitude / DEGREE, 1),
        distance: formatNumber(night.pole.polarisFromPole / DEGREE, 1),
      }),
      t('sim014.night.lean', { sky: formatNumber(Math.abs(night.pointer.lean) / DEGREE, 1) }),
    ].join(' ');
  }
  if (layout.enlargement !== null) {
    sentences.push(
      t('sim014.enlarged', { factor: formatNumber(Math.round(layout.enlargement), 0) }),
    );
  }
  // Said again only when it changes: rebuilt at every paint, it made the browser rasterise the
  // bottom of the card again, and its rounded corner came out different from run to run.
  const joined = sentences.join('\n');
  if (noteText.dataset.said === joined) return;
  noteText.dataset.said = joined;
  noteText.replaceChildren(...sentences.map((text) => el('span', { text: `${text} ` })));
}
new ResizeObserver(paint).observe(canvas);

// ---- The eyepiece ----
const eyeCanvas = byTestId('eyepiece');
const eyeLabels = find('#eye-labels');
const eyeText = byTestId('eye-text');
/** The layout of the last eyepiece view, for the tests. @type {ReturnType<typeof eyepieceLayout> | null} */
let lastEyepiece = null;
function paintEyepiece() {
  const { width, height } = eyeCanvas.getBoundingClientRect();
  eyeLabels.replaceChildren();
  if (width === 0 || height === 0) return;
  const ctx = fitCanvas(eyeCanvas, { width, height, dpr: window.devicePixelRatio });
  if (view.part !== 'night' || !catalogue || !view.region) {
    ctx.clearRect(0, 0, width, height);
    eyeText.textContent = t('sim014.regions.hint');
    return;
  }
  const regionState = regionView({ catalogue, region: view.region, level: view.level });
  const found = eyepieceLayout(regionState, { width, height });
  lastEyepiece = found;
  drawEyepiece(ctx, found, view.region === 'pleiades' && photo ? { photo: { image: photo } } : {});
  // Most important first (the scale, the measures, then the names by brightness); a name with no
  // room, on a small picture, is left out and none is moved.
  const asked = eyepieceLabels(found)
    .map((l, i) => ({ l, i }))
    .sort((a, b) => a.l.rank - b.l.rank || a.i - b.i)
    .map(({ l }) => l);
  const written = asked.map((l) => {
    const text =
      l.text ??
      t(/** @type {string} */ (l.key), {
        angle: inEyeUnit(l.angle ?? 0),
        factor: formatNumber(l.factor ?? 0, 0),
      });
    const element = el('span', {
      class: l.kind === 'value' && l.id !== 'enlarged' ? 'stage-note' : 'body-label',
      'data-testid': `eye-label-${l.id}`,
      text,
    });
    // The enlargement is not a measured value: it stands in the pale blue of the names.
    if (l.id === 'enlarged') element.style.color = '#9fb6dd';
    return { l, element };
  });
  eyeLabels.append(...written.map(({ element }) => element));
  const { places } = labelsWithRoom(
    written.map(({ l, element }) => ({
      id: l.id,
      anchor: { x: l.x, y: l.y, radius: l.radius, side: l.side },
      size: { width: element.offsetWidth, height: element.offsetHeight },
    })),
    { width, height },
  );
  for (const { l, element } of written) {
    const at = places[l.id];
    element.hidden = !at;
    if (at) element.style.transform = `translate(${at.x}px, ${at.y}px)`;
  }
  const sentence = regionSentence(regionState, formatNumber);
  const credit = view.region === 'pleiades' ? ` ${t('sim014.region.credit')}` : '';
  eyeText.textContent = `${t(sentence.key, sentence.tokens)}${credit}`;
}
new ResizeObserver(paintEyepiece).observe(eyeCanvas);
{
  const image = new Image();
  image.addEventListener('load', () => {
    photo = image;
    paintEyepiece();
  });
  image.src = PHOTO.href;
}

// ---- The comparison of sizes ----
const chartCanvas = byTestId('chart');
const chartLabelLayer = find('#chart-labels');
/** @param {Record<string, number | string>} values */
const writtenValues = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [
      name,
      typeof value === 'number'
        ? formatNumber(value, ['lit', 'angle', 'mas'].includes(name) ? 0 : 1)
        : value,
    ]),
  );
function paintChart() {
  const { width } = chartCanvas.getBoundingClientRect();
  if (width === 0) return;
  const found = chartLayout(chart, { width });
  const { height } = found.size;
  /** @type {HTMLElement} */ (chartCanvas.parentElement).style.height = `${height}px`;
  const ctx = fitCanvas(chartCanvas, { width, height, dpr: window.devicePixelRatio });
  drawChart(ctx, found);
  chartLabelLayer.replaceChildren();
  const written = chartLabels(found).map((l) => ({
    l,
    element: el('span', {
      class: l.kind === 'value' ? 'stage-note' : 'body-label',
      'data-testid': `chart-label-${l.id}`,
      text: t(l.key, writtenValues(l.values)),
    }),
  }));
  chartLabelLayer.append(...written.map(({ element }) => element));
  for (const { l, element } of written) {
    const at = placeFixed(
      { x: l.x, y: l.y, radius: l.radius, side: l.side },
      { width: element.offsetWidth, height: element.offsetHeight },
      found.size,
    );
    element.style.transform = `translate(${at.x}px, ${at.y}px)`;
  }
}
new ResizeObserver(paintChart).observe(chartCanvas);
find('#sizes-text').append(
  ...['venusNote', 'saturnNote', 'proximaNote', 'coinNote'].map((key) =>
    el('p', { text: t(`sim014.chart.${key}`) }),
  ),
);

const shown = (/** @type {HTMLElement} */ element, /** @type {boolean} */ visible) => {
  element.style.visibility = visible ? 'visible' : 'hidden';
};

/** Goes to a step. @param {string | undefined} step */
function go(step) {
  if (!step) return;
  view.step = step;
  view.focus = 0;
  show();
}

/** Shows the state of the view: texts, controls, tables and picture. */
function show() {
  if (view.part === 'night' && !catalogue) view.part = 'day';
  current = stateOf();
  document.body.dataset.part = view.part;
  for (const element of /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll('[data-parts]')
  )) {
    element.hidden = !(element.dataset.parts ?? '').split(' ').includes(view.part);
  }
  for (const { id, button } of partButtons)
    button.setAttribute('aria-pressed', String(id === view.part));
  for (const { kind, input } of gridSwitches) {
    input.checked = gridOf() === kind;
    /** @type {HTMLElement} */ (input.closest('label')).hidden = view.part === 'sizes';
  }
  const day = /** @type {ReturnType<typeof dayState>} */ (current);
  if (view.part === 'day') {
    const { step, number } = day;
    for (const { id, button } of steps) button.setAttribute('aria-pressed', String(id === step));
    byTestId('back').disabled = number === 1;
    byTestId('next').disabled = number === DAY_STEPS.length;
    for (const story of stories) {
      const visible = story.step === step;
      shown(story.element, visible);
      if (visible) story.heading.dataset.testid = 'story-title';
      else delete story.heading.dataset.testid;
    }
    rowItems.forEach(({ button }, i) =>
      button.setAttribute('aria-pressed', String(step === 'phases' && view.phase === i)),
    );
    shown(byTestId('composed'), day.composed);
  }
  byTestId('composed').hidden = view.part !== 'day';
  for (const { id, button } of regionButtons)
    button.setAttribute('aria-pressed', String(id === view.region));
  const levels = view.region ? levelsOf(view.region) : 0;
  levelButtons.forEach((button, n) => {
    button.hidden = levels < 2 || n >= levels;
    if (view.region && n < levels) button.textContent = t(`sim014.eye.view.${view.region}${n}`);
    button.setAttribute('aria-pressed', String(n === view.level));
  });
  const angles = anglesOnView();
  const angle = angles[Math.min(view.focus, angles.length - 1)];
  nameOfAngle.textContent = t(`sim014.panel.${angle.id}`);
  for (const unit of UNITS) panel.setText(unit, inUnit(angle.value, unit));
  focusButtons.forEach((button, n) => {
    const other = angles[n];
    shown(button, angles.length > 1);
    if (other) {
      button.textContent =
        view.part === 'night' && view.region ? inEyeUnit(other.value) : shortAngle(other.value);
      button.setAttribute('aria-label', t(`sim014.panel.${other.id}`));
    }
    button.setAttribute('aria-pressed', String(n === view.focus));
  });
  if (view.part === 'sizes') {
    nameOfAngle.textContent = t('sim014.chart.panelName');
    paintChart();
  } else {
    paint();
    paintEyepiece();
  }
}
show();

// Used by the browser tests and by capture. Nothing here moves in time: the page has no clock.
Object.assign(window, {
  sim014: {
    view,
    labels,
    clock: { time: 0, state: 'stopped' },
    session: {
      getState: () => ({
        part: view.part,
        step: view.step,
        phase: view.phase,
        focus: view.focus,
        grid: gridOf(),
        region: view.region,
        level: view.level,
      }),
    },
    state: () => current,
    layout: () => domeLayout(/** @type {any} */ (current), box, { grid: gridOf() }),
    chart: () => chart,
    eyepiece: () => lastEyepiece,
    /** @param {string} step @param {number} [phase] */
    select(step, phase = view.phase) {
      Object.assign(view, { part: 'day', step, phase, focus: 0 });
      show();
    },
    /** @param {typeof PARTS[number]} part */
    selectPart,
    /** @param {string} region @param {number} [level] */
    selectRegion,
    /** @param {'horizon' | 'radec' | 'off'} grid */
    setGrid(grid) {
      Object.assign(view, { grid, touched: true });
      show();
    },
    /**
     * One frame from its parameters alone (PL-5.2): the same parameters give the same picture.
     * @param {{ part?: typeof PARTS[number], step?: string, phase?: number, region?: string | null, level?: number, grid?: 'horizon' | 'radec' | 'off', labels?: boolean }} parameters
     */
    renderFrame(parameters) {
      Object.assign(
        view,
        {
          part: 'day',
          step: 'circle',
          phase: 2,
          focus: 0,
          grid: 'horizon',
          touched: 'grid' in parameters,
          region: null,
          level: 0,
        },
        parameters,
      );
      labels.set(parameters.labels ?? true);
      show();
      return current;
    },
  },
});
document.documentElement.dataset.ready = 'true';
