// SIM-015, from an image to a library of objects: a real deep-field image, the objects a
// brightness threshold finds on it, and a copy of each of the first ones in a library. Wires the
// detection, the scene, the renderer and the interface kit. Every user-facing string comes from
// a locale file.
import {
  SHOWN,
  createSceneClock,
  createSession,
  frameState,
  nearestRectangle,
  rectangleOf,
  rove,
} from '../../lib/core/cutouts-scene.js';
import { DETECTION, findObjects } from '../../lib/core/find-objects.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  drawCutout,
  drawStage,
  fitBox,
  flightBox,
  stageRectangles,
} from '../../lib/render/cutouts-scene.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { IMAGE, OPENED, SOURCES, VALUES } from './facts.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { formatNumber } = pageNumbers();

/** The room between the border of a slot of the library and the square a cut-out is fitted into. */
const INSET = 2;

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-015');
const t = i18n.t;

/** @param {string} selector @returns {any} */
const find = (selector) => document.querySelector(selector);
/** @param {string} id */
const byTestId = (id) => find(`[data-testid="${id}"]`);
/** @param {string} selector @param {string} text */
const setText = (selector, text) => {
  find(selector).textContent = text;
};

// ---- Text ----
document.title = t('sim015.title');
for (const [selector, key] of [
  ['[data-region="title"]', 'title'],
  ['[data-region="kind"]', 'kind'],
  ['[data-region="statement"]', 'statement'],
  ['[data-testid="find"]', 'button.find'],
  ['[data-testid="save"]', 'button.save'],
  ['#library-heading', 'library.heading'],
  ['[data-testid="empty"]', 'library.empty'],
  ['[data-testid="note"]', 'library.note'],
  ['#explain-heading', 'explain.heading'],
  ['#explain-cutout', 'explain.cutout'],
  ['#explain-limits', 'explain.limits'],
]) {
  setText(selector, t(`sim015.${key}`));
}
setText('[data-testid="reset"]', t('controls.reset'));
byTestId('stage').setAttribute('aria-label', t('sim015.aria.image'));
find('#controls').setAttribute('aria-label', t('sim015.controls'));
find('#rects').setAttribute('aria-label', t('sim015.aria.rects'));
find('#slots').setAttribute('aria-label', t('sim015.aria.cutouts'));

const whole = (/** @type {number} */ value) => formatNumber(value, 0);
setText(
  '#explain-method',
  t('sim015.explain.method', {
    tile: whole(DETECTION.tileSize),
    threshold: whole(DETECTION.threshold),
    area: whole(DETECTION.minArea),
  }),
);
setText(
  '#explain-image',
  t('sim015.explain.image', {
    galaxies: whole(VALUES.galaxies),
    exposures: whole(VALUES.exposures),
    days: formatNumber(VALUES.days, 1),
  }),
);
setText(
  '#explain-library',
  t('sim015.explain.library', {
    participants: whole(VALUES.participants),
    classifications: whole(VALUES.classifications),
  }),
);
setText(
  '#explain-anomaly',
  t('sim015.explain.anomaly', {
    cutouts: whole(VALUES.cutouts),
    anomalies: whole(VALUES.anomalies),
  }),
);

find('[data-region="credit"]').append(
  el('span', { text: t('sim015.image.credit', { credit: IMAGE.credit }) }),
  ' ',
  el('a', { href: IMAGE.licence, rel: 'license', text: t('sim015.image.licence') }),
  ' ',
  el('span', { text: t('sim015.image.changes') }),
  ' ',
  el('a', { href: IMAGE.page, 'data-testid': 'image-page', text: t('sim015.image.link') }),
);
setText('#sources-heading', t('sim015.sources.heading', { date: formatDate(OPENED, t) }));
find('#sources').append(
  ...SOURCES.map(({ id, url }) =>
    el('li', {}, [el('a', { href: url, text: t(`sim015.source.${id}`) })]),
  ),
);

// ---- The picture and its objects ----
/** @returns {Promise<HTMLImageElement | null>} */
async function loadImage() {
  const image = new Image();
  image.src = IMAGE.file;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}

/** The objects of the displayed image, from its own pixels. @param {HTMLImageElement} image */
function search(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = /** @type {CanvasRenderingContext2D} */ (
    canvas.getContext('2d', { willReadFrequently: true })
  );
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return findObjects(data, canvas.width, canvas.height);
}

setText('[data-testid="status"]', t('sim015.status.loading'));
const image = await loadImage();
const objects = image ? search(image) : [];
const rectangles = objects
  .slice(0, SHOWN)
  .map((object) => rectangleOf(object, IMAGE.width, IMAGE.height));

/** @param {number} count */
const markedText = (count) => {
  const category = new Intl.PluralRules(document.documentElement.lang).select(count);
  return t(`sim015.status.marked.${category}`, {
    count: whole(count),
    shown: whole(rectangles.length),
  });
};
/** Every status of the page. @param {import('../../lib/core/cutouts-scene.js').SceneState} state */
function statusText(state) {
  if (!image) return t('sim015.status.error');
  if (state.chosen !== null) return t('sim015.status.chosen', { number: state.chosen + 1 });
  if (state.phase === 'marked') return markedText(objects.length);
  return t(`sim015.status.${state.phase}`, { shown: whole(rectangles.length) });
}

// Hidden copies of every possible status share its place, so that the page never moves.
const shownCount = { shown: whole(SHOWN) };
find('[data-region="status"]').append(
  ...[
    t('sim015.status.loading'),
    t('sim015.status.ready'),
    t('sim015.status.marking'),
    markedText(objects.length),
    t('sim015.status.travelling'),
    t('sim015.status.filled', shownCount),
    t('sim015.status.chosen', { number: SHOWN }),
    t('sim015.status.error'),
  ].map((text) => el('p', { class: 'sizer', 'aria-hidden': 'true', text })),
);

// ---- The rectangles, their numbers and the library ----
const numbers = Array.from({ length: SHOWN }, (_, i) => i + 1);
const rects = numbers.map((n) =>
  el('button', {
    type: 'button',
    class: 'rect',
    'data-testid': `rect-${n}`,
    'aria-label': t('sim015.aria.rect', { number: n }),
  }),
);
const tags = numbers.map((n) =>
  el('span', { class: 'body-label tag', 'data-testid': `tag-${n}`, text: String(n) }),
);
const cutouts = numbers.map((n) => {
  const canvas = /** @type {HTMLCanvasElement} */ (
    el('canvas', { class: 'cutout', 'data-testid': `cutout-${n}`, 'aria-hidden': 'true' })
  );
  const rectangle = rectangles[n - 1];
  if (image && rectangle) {
    canvas.width = rectangle.width;
    canvas.height = rectangle.height;
    drawCutout(/** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d')), image, rectangle);
  }
  return canvas;
});
const slotNumbers = numbers.map((n) => el('span', { class: 'body-label number', text: String(n) }));
const slots = numbers.map((n, i) =>
  el(
    'button',
    {
      type: 'button',
      class: 'slot',
      'data-testid': `slot-${n}`,
      'aria-label': t('sim015.aria.cutout', { number: n }),
    },
    [cutouts[i], slotNumbers[i]],
  ),
);
find('#rects').append(...rects, ...tags);
find('#slots').append(...slots);

// ---- State ----
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clock = createSceneClock();
const session = createSession({ clock, count: SHOWN, reducedMotion });
const labels = createLabelsSwitch({ t, stage: find('[data-region="work"]') });
find('#labels').append(labels.element);

const buttonFind = byTestId('find');
const buttonSave = byTestId('save');
buttonFind.addEventListener('click', () => session.find());
buttonSave.addEventListener('click', () => session.save());
byTestId('reset').addEventListener('click', () => {
  current = 0;
  labels.reset();
  session.reset();
  show(session.getState());
});

// ---- Choosing: by pointer on the image or in the library, and by keyboard ----
const stageBox = find('[data-region="stage"]');
const stageCanvas = byTestId('stage');
/** The member of each group that the Tab key reaches. */
let current = 0;

stageBox.addEventListener('click', (/** @type {MouseEvent} */ event) => {
  const origin = stageCanvas.getBoundingClientRect();
  const index = nearestRectangle(
    { x: event.clientX - origin.left, y: event.clientY - origin.top },
    stageRectangles(rectangles, IMAGE.width, origin),
  );
  if (index === null) return;
  current = index;
  session.choose(index);
});
for (const group of [rects, slots]) {
  for (const [i, member] of group.entries()) {
    // A click on a rectangle itself comes from the keyboard: the pointer passes through it.
    member.addEventListener('click', (event) => {
      event.stopPropagation();
      current = i;
      session.choose(i);
    });
    member.addEventListener('keydown', (event) => {
      const next = rove(i, event.key, group.length);
      if (next === null) return;
      event.preventDefault();
      current = next;
      show(shown);
      group[next].focus();
    });
  }
}
find('[data-region="work"]').addEventListener('keydown', (/** @type {KeyboardEvent} */ event) => {
  if (event.key === 'Escape') session.clearChoice();
});

// ---- Picture ----
let shown = session.getState();

/** @param {HTMLElement} node @param {{ x: number, y: number, width: number, height: number }} box */
function place(node, box) {
  node.style.left = `${box.x}px`;
  node.style.top = `${box.y}px`;
  node.style.width = `${box.width}px`;
  node.style.height = `${box.height}px`;
}

/**
 * The label rule: a number keeps one place, above the top right corner of its rectangle, and
 * never moves to avoid another.
 * @param {HTMLElement} node
 * @param {{ x: number, y: number, width: number }} box
 */
function placeNumber(node, box) {
  node.style.transform = `translate(calc(${box.x + box.width}px - 100%), calc(${box.y}px - 100%))`;
}

function draw() {
  const size = stageCanvas.getBoundingClientRect();
  const ctx = fitCanvas(stageCanvas, {
    width: size.width,
    height: size.height,
    dpr: window.devicePixelRatio,
  });
  drawStage(ctx, { image, imageWidth: IMAGE.width, rectangles, state: shown, size });
  const placed = stageRectangles(rectangles, IMAGE.width, size);
  for (const [i, box] of placed.entries()) {
    place(rects[i], box);
    placeNumber(tags[i], box);
    const slot = slots[i].getBoundingClientRect();
    const border = slots[i].clientLeft;
    const from = {
      ...box,
      x: size.left + box.x - slot.left - border,
      y: size.top + box.y - slot.top - slots[i].clientTop,
    };
    const fitted = fitBox(rectangles[i], slot.width - 2 * (border + INSET));
    const to = { ...fitted, x: fitted.x + INSET, y: fitted.y + INSET };
    place(cutouts[i], flightBox(from, to, shown.flights[i]));
  }
}

/** @param {typeof shown} state */
function show(state) {
  shown = state;
  const filled = state.phase === 'filled';
  for (let i = 0; i < SHOWN; i++) {
    const marked = state.marks[i] > 0 && i < rectangles.length;
    rects[i].hidden = !marked;
    tags[i].hidden = !marked;
    tags[i].style.opacity = String(state.marks[i]);
    // Where numbers overlap, the chosen one is read whole.
    tags[i].style.zIndex = state.chosen === i ? '1' : '';
    cutouts[i].hidden = !(state.flights[i] > 0);
    slotNumbers[i].hidden = !(state.flights[i] === 1);
    /** @type {HTMLButtonElement} */ (slots[i]).disabled = !filled;
    for (const member of [rects[i], slots[i]]) {
      member.tabIndex = i === current ? 0 : -1;
      member.setAttribute('aria-pressed', String(state.chosen === i));
    }
  }
  byTestId('empty').style.visibility = state.flights.some((f) => f > 0) ? 'hidden' : 'visible';
  buttonFind.disabled = !image || state.phase !== 'ready';
  buttonSave.disabled = state.phase !== 'marked';
  const status = statusText(state);
  if (byTestId('status').textContent !== status) byTestId('status').textContent = status;
  draw();
}

session.subscribe(() => show(session.getState()));
show(shown);
const observer = new ResizeObserver(draw);
observer.observe(stageCanvas);
observer.observe(find('[data-region="work"]'));

// ---- Time: the animation-frame driver is the only thing that touches frame timestamps ----
createFrameDriver({ clock }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim015: {
    clock,
    session,
    objects,
    rectangles,
    /**
     * Shows video frame n of a step, independently of the live clock and of the label switch:
     * labels are shown unless the parameters say otherwise.
     * @param {Parameters<typeof frameState>[0] & { labels?: boolean }} parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      const state = frameState(parameters, n, fps);
      current = state.chosen ?? 0;
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
