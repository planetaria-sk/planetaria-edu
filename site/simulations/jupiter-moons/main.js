// SIM-011, Jupiter's four large moons: wires the state, the views and the interface kit. Every
// user-facing string comes from a locale file.
import {
  DEFAULT_SPEED,
  GALILEO_NIGHTS,
  MODERN_DEFAULT,
  NOTEBOOK_ROWS,
  SPEEDS,
  createSession,
  createSimulationClock,
  frameState,
} from '../../lib/core/jupiter-state.js';
import { dateOfTime } from '../../lib/core/calendar.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { ASTRONOMICAL_UNIT, SECONDS_PER_DAY } from '../../lib/physics/constants.js';
import { MOONS } from '../../lib/physics/jupiter-moons.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  MOON_COLOURS,
  UNNAMED,
  drawNotebookRow,
  drawTelescope,
  drawTopView,
  rowLayout,
  telescopeLayout,
  topLayout,
} from '../../lib/render/jupiter-scene.js';
import { placeFixed } from '../../lib/render/labels.js';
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

const DRAWINGS = 'https://library.si.edu/digital-library/book/sidereusnuncius00gali';
const SOURCES = [
  ['galilei', DRAWINGS],
  ['planets', 'https://ssd.jpl.nasa.gov/planets/approx_pos.html'],
  ['moons', 'https://ssd.jpl.nasa.gov/sats/elem/'],
  ['naif', 'https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc'],
  ['nasa', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html'],
  ['horizons', 'https://ssd.jpl.nasa.gov/horizons/'],
  ['deltat', 'https://eclipse.gsfc.nasa.gov/SEhelp/deltat2004.html'],
];
const GALILEO_DAYS = Array.from({ length: GALILEO_NIGHTS }, (_, i) => 7 + i);
const YEARS = Array.from({ length: 51 }, (_, i) => 2000 + i);
const MONTHS = Array.from({ length: 12 }, (_, i) => 1 + i);
const DAYS = Array.from({ length: 31 }, (_, i) => 1 + i);

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-011');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const t = (key, tokens) => i18n.t(key, { ...written[key], ...tokens });
/** @param {string} key */
const s = (key) => t(`sim011.${key}`);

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
  ['#telescope-heading', 'view.telescope'],
  ['#above-heading', 'view.above'],
  ['#notebook-heading', 'view.notebook'],
  ['#telescope-note', 'telescope.note'],
  ['#above-note', 'above.note'],
  ['#side-east', 'east'],
  ['#side-west', 'west'],
  ['[data-testid="label-tel-jupiter"]', 'label.jupiter'],
  ['[data-testid="label-top-jupiter"]', 'label.jupiter'],
  ['[data-testid="label-top-earth"]', 'label.earth'],
  ['[data-testid="part-galileo"]', 'part.galileo'],
  ['[data-testid="part-modern"]', 'part.modern'],
  ['#partnote-galileo', 'partnote.galileo'],
  ['#partnote-modern', 'partnote.modern'],
  ['#night-label', 'night'],
  ['#day-label', 'day'],
  ['#month-label', 'month'],
  ['#year-label', 'year'],
  ['[data-testid="previous-night"]', 'previous'],
  ['[data-testid="next-night"]', 'next'],
  ['#names-label', 'names'],
  ['#stepped', 'stepped'],
  ['#panel-heading', 'panel.heading'],
  ['#table-caption', 'table.caption'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-what', 'explain.what'],
  ['#explain-galileo', 'explain.galileo'],
  ['#explain-differences', 'explain.differences'],
  ['#explain-time', 'explain.time'],
  ['#explain-accuracy', 'explain.accuracy'],
  ['[data-testid="link-drawings"]', 'link.drawings'],
  ['[data-testid="link-mars"]', 'link.mars'],
  ['#sources-heading', 'sources.heading'],
]) {
  find(selector).textContent = s(key);
}
byTestId('stage').setAttribute('aria-label', s('stage.telescope'));
byTestId('above').setAttribute('aria-label', s('stage.above'));
find('#parts').setAttribute('aria-label', s('part.group'));
byTestId('link-drawings').setAttribute('href', DRAWINGS);
find('#sources').append(
  ...SOURCES.map(([key, href]) => el('li', {}, [el('a', { href, text: s(`source.${key}`) })])),
);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSimulationClock();
const session = createSession({ clock, reducedMotion });
let current = session.getState();

/** @param {{ year: number, month: number, day: number }} date */
const words = (date) => formatDate(date, t);
/** The longest date of each month, so that no date can change the height of a row. */
const longestDates = MONTHS.map((month) => words({ year: 2028, month, day: 28 }));

const panel = createNumericPanel({
  numberFormat,
  t,
  labelledBy: 'panel-heading',
  rows: [
    {
      key: 'date',
      labelKey: 'sim011.panel.date',
      type: 'text',
      reserve: longestDates,
    },
    { key: 'time', labelKey: 'sim011.panel.time', type: 'text' },
    { key: 'distance', labelKey: 'sim011.panel.distance', unitKey: 'sim011.units.au', decimals: 2 },
    { key: 'light', labelKey: 'sim011.panel.light', unitKey: 'units.minute', decimals: 1 },
  ],
});
find('#panel').append(panel.element);

// ---- The table of the moons ----
find('#table-head').append(
  ...['moon', 'offset', 'side', 'place'].map((column) =>
    el('th', { scope: 'col', text: s(`table.${column}`) }),
  ),
);
const table = new Map(
  MOONS.map((moon) => {
    const swatch = el('span', { class: 'swatch', 'aria-hidden': 'true' });
    const name = el('th', { scope: 'row', 'data-column': 'name' }, [
      swatch,
      el('span', { text: s(`moon.${moon}`) }),
    ]);
    const cells = Object.fromEntries(
      ['offset', 'side', 'place'].map((column) => [column, el('td', { 'data-column': column })]),
    );
    find('#table-body').append(
      el('tr', { 'data-moon': moon }, [name, cells.offset, cells.side, cells.place]),
    );
    return [moon, { swatch, ...cells }];
  }),
);

// ---- The notebook: nine places ----
const rows = Array.from({ length: NOTEBOOK_ROWS }, () => {
  const night = el('span', { class: 'night' });
  const canvas = /** @type {HTMLCanvasElement} */ (
    el('canvas', { role: 'img', 'aria-label': s('stage.notebook') })
  );
  const letters = MOONS.map((moon) =>
    el('span', { class: 'body-label letter', 'data-moon': moon, text: s(`letter.${moon}`) }),
  );
  const strip = el('span', { class: 'strip' }, [canvas, ...letters]);
  const item = el('li', {}, [night, strip]);
  find('#rows').append(item);
  return { item, night, canvas, letters };
});

// ---- Galileo's record: every night in one place, one of them seen ----
/** @param {string} heading @param {string} sentence */
const column = (heading, sentence) =>
  el('p', {}, [el('strong', { text: heading }), el('span', { text: sentence })]);
const records = new Map(
  GALILEO_DAYS.map((day) => [
    String(day),
    el('div', {}, [
      column(s('record.heading'), s(`record.galileo.${day}`)),
      column(s('record.computed'), s(`record.compare.${day}`)),
    ]),
  ]),
);
records.set('modern', el('div', {}, [el('p', { class: 'whole', text: s('record.modern') })]));
find('#record').append(...records.values());

// ---- Controls ----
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
  scrubStep: 600,
  scrubLabelKey: 'sim011.scrub',
  formatScrub: (offset) => words(dateOfTime(current.window.start + offset)),
});
find('#playback').append(playback.element);
const scrub = /** @type {HTMLInputElement} */ (byTestId('scrub'));

const speeds = /** @type {readonly number[]} */ (SPEEDS);
const speed = createLabeledSlider({
  numberFormat,
  id: 'speed',
  testId: 'speed',
  labelKey: 'sim011.speed',
  min: 0,
  max: speeds.length - 1,
  step: 1,
  position: speeds.indexOf(DEFAULT_SPEED),
  decimals: 0,
  readoutWidth: 12,
  toValue: (position) => speeds[position],
  format: (hours) =>
    reducedMotion
      ? s('timescaleStepped')
      : t('sim011.timescale', { hours: formatNumber(hours, 0) }),
  onInput: (hours) => session.setSpeed(hours),
  t,
});
speed.element.classList.add('speed');
speed.element.dataset.region = 'speed';
speed.element.querySelector('.value')?.setAttribute('data-testid', 'timescale');
speed.input.disabled = reducedMotion;
playback.element.querySelector('.playback-buttons')?.after(speed.element);
find('#stepped').hidden = !reducedMotion;

for (const part of /** @type {const} */ (['galileo', 'modern'])) {
  byTestId(`part-${part}`).addEventListener('click', () => {
    if (current.part !== part) session.setPart(part);
  });
}

const night = byTestId('night');
night.append(
  ...GALILEO_DAYS.map((day, i) =>
    el('option', { value: String(i), text: words({ year: 1610, month: 1, day }) }),
  ),
);
night.addEventListener('change', () => session.chooseNight(Number(night.value)));

const [day, month, year] = ['day', 'month', 'year'].map(byTestId);
/** @param {HTMLSelectElement} select @param {number[]} values @param {(v: number) => string} text */
const fill = (select, values, text) =>
  select.append(...values.map((v) => el('option', { value: String(v), text: text(v) })));
fill(day, DAYS, (v) => `${v}.`);
fill(month, MONTHS, (v) => s(`month.${v}`));
fill(year, YEARS, String);
for (const select of [day, month, year]) {
  select.addEventListener('change', () =>
    session.chooseDate({
      year: Number(year.value),
      month: Number(month.value),
      day: Number(day.value),
    }),
  );
}

const previous = byTestId('previous-night');
previous.addEventListener('click', () => session.previousNight());
const next = byTestId('next-night');
next.addEventListener('click', () => session.nextNight());
const names = byTestId('names-switch');
names.addEventListener('change', () => session.setNames(names.checked));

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
 * @param {HTMLElement} label
 * @param {import('../../lib/render/labels.js').Anchor | undefined} anchor
 * @param {{ width: number, height: number }} [stage]
 */
function putLabel(label, anchor, stage) {
  label.hidden = anchor === undefined;
  if (!anchor) return;
  const size = { width: label.offsetWidth, height: label.offsetHeight };
  const { x, y } = placeFixed(anchor, size, stage);
  label.style.transform = `translate(${x}px, ${y}px)`;
}

/** @param {typeof current.system.moons[number] | undefined} moon @param {boolean} named */
function topText(moon, named) {
  if (!moon) return '';
  const name = s(`moon.${moon.key}`);
  if (!moon.hidden) return name;
  const key = moon.hidden === 'front' ? 'Front' : 'Behind';
  return named ? t(`sim011.label.named${key}`, { moon: name }) : s(`label.${key.toLowerCase()}`);
}

function drawViews() {
  const telescope = prepare(byTestId('stage'));
  drawTelescope(telescope.ctx, current, telescope.size);
  const seen = new Map(telescopeLayout(current, telescope.size).labels.map((a) => [a.name, a]));
  const above = prepare(byTestId('above'));
  drawTopView(above.ctx, current, above.size);
  const placed = new Map(topLayout(current, above.size).labels.map((a) => [a.name, a]));

  putLabel(byTestId('label-tel-jupiter'), seen.get('jupiter'), telescope.size);
  putLabel(byTestId('label-top-jupiter'), placed.get('jupiter'), above.size);
  putLabel(byTestId('label-top-earth'), placed.get('earth'), above.size);
  for (const moon of current.system.moons) {
    const tel = byTestId(`label-tel-${moon.key}`);
    tel.textContent = s(`moon.${moon.key}`);
    putLabel(tel, seen.get(moon.key), telescope.size);
    const top = byTestId(`label-top-${moon.key}`);
    top.textContent = topText(moon, current.names);
    putLabel(top, placed.get(moon.key), above.size);
  }

  rows.forEach((row, i) => {
    const entry = current.notebook[i];
    const { ctx, size } = prepare(row.canvas);
    drawNotebookRow(ctx, entry, current.names, size);
    const layout = entry && current.names ? rowLayout(entry, size) : null;
    row.letters.forEach((letter, k) => {
      const moon = layout?.moons[k];
      putLabel(letter, moon && !moon.hidden ? { ...moon, side: 'right' } : undefined);
    });
  });
}

/**
 * Shows one state: dates, controls, values and pictures.
 * @param {typeof current} state
 */
function show(state) {
  current = state;
  const galileo = state.part === 'galileo';
  for (const part of ['galileo', 'modern']) {
    const chosen = state.part === part;
    byTestId(`part-${part}`).setAttribute('aria-pressed', String(chosen));
    for (const id of [`#when-${part}`, `#partnote-${part}`]) {
      find(id).toggleAttribute('data-off', !chosen);
    }
  }
  if (galileo) night.value = String(state.night);
  const chosenDate = galileo
    ? MODERN_DEFAULT
    : dateOfTime(state.window.start + state.night * SECONDS_PER_DAY);
  day.value = String(chosenDate.day);
  month.value = String(chosenDate.month);
  year.value = String(chosenDate.year);

  panel.setText('date', words(state.date));
  panel.setText(
    'time',
    t('sim011.panel.clock', {
      hour: String(state.hour).padStart(2, '0'),
      minute: String(state.minute).padStart(2, '0'),
    }),
  );
  panel.setValue('distance', state.system.distance / ASTRONOMICAL_UNIT);
  panel.setValue('light', state.system.lightTime / 60);
  for (const moon of state.system.moons) {
    const cells = /** @type {Record<string, HTMLElement>} */ (table.get(moon.key));
    cells.offset.textContent = formatNumber(Math.abs(moon.east), 1);
    cells.side.textContent = s(`side.${moon.east >= 0 ? 'east' : 'west'}`);
    cells.place.textContent = s(`place.${moon.hidden ?? 'clear'}`);
    cells.swatch.style.background = state.names ? MOON_COLOURS[moon.key] : UNNAMED;
  }

  rows.forEach((row, i) => {
    const entry = state.notebook[i];
    row.night.textContent = entry ? words(entry.date) : '';
    row.item.toggleAttribute('aria-current', entry?.current === true);
  });
  const shownRecord = state.record === null ? 'modern' : String(state.record);
  for (const [key, node] of records) {
    node.toggleAttribute('data-shown', key === shownRecord);
    node.setAttribute('aria-hidden', String(key !== shownRecord));
  }

  names.checked = state.names;
  previous.disabled = !state.canPrevious;
  next.disabled = !state.canNext;
  speed.setPosition(speeds.indexOf(state.speedHours));
  // The window of the other part has another length.
  scrub.max = String(state.span);
  playback.refresh();
  drawViews();
}

session.subscribe(() => show(session.getState()));
show(current);
const resized = new ResizeObserver(drawViews);
for (const id of ['stage', 'above']) resized.observe(byTestId(id));
resized.observe(find('#rows'));

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock: session }).start();

// Used by the browser tests and by frame capture.
const sizeOf = (/** @type {string} */ id) => byTestId(id).getBoundingClientRect();
Object.assign(window, {
  sim011: {
    clock,
    session,
    panel,
    telescopeLayout: () => telescopeLayout(current, sizeOf('stage')),
    topLayout: () => topLayout(current, sizeOf('above')),
    /**
     * Shows video frame n for a set of parameters, independently of the live clock and of the
     * label switch: labels are shown unless the parameters say otherwise.
     * @param {Partial<Parameters<typeof frameState>[0]> & { offset: number, labels?: boolean }}
     *   parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      const state = frameState({ part: 'galileo', ...parameters }, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
