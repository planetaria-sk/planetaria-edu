// SIM-016, from a star field to an exoplanet: a real image with an illustrated dimming. Which
// stars dim comes from the shared detection on the pixels of the image and from a seeded choice.
// Every user-facing string comes from a locale file.
import { findObjects } from '../../lib/core/find-objects.js';
import {
  DURATION,
  STAR_DETECTION,
  STATUSES,
  createSceneClock,
  createSession,
  createStars,
  frameState,
  nextStep,
  starObjects,
} from '../../lib/core/star-field-state.js';
import { formatDate } from '../../lib/i18n/date.js';
import { createI18n } from '../../lib/i18n/i18n.js';
import { fitCanvas } from '../../lib/render/canvas.js';
import {
  RING,
  curveLayout,
  drawBadge,
  drawCurve,
  drawCutout,
  drawStage,
  labelPosition,
  stageLayout,
} from '../../lib/render/star-field-scene.js';
import { el } from '../../lib/ui/dom.js';
import { createFrameDriver } from '../../lib/ui/frame-driver.js';
import { createLabelsSwitch } from '../../lib/ui/labels-switch.js';
import { createPlaybackControls } from '../../lib/ui/playback.js';
import { FACTS, IMAGE, OPENED, SOURCES, CONFIRM_SOURCES } from './facts.js';
import { sentenceValues } from './sentence-values.js';
import { pageNumbers } from '../../lib/ui/number-format-setting.js';

/** The format the visitor has set, read once as the page starts. */
const { numberFormat, formatNumber, formatQuantity } = pageNumbers();

/** Chooses the periods, the first dips and the stars: the same on every visit. */
const STAR_SEED = 20261217;
/** How finely the time slider moves, days. */
const SCRUB_STEP = 0.5;
/** The kinds of star that have texts of their own in their open rows. */
const OWN_CASES = ['moon', 'variable', 'rings', 'year'];
/** The marks of the time axis the curves share, days. */
const TICKS = [0, 100, 200, 300, DURATION];
const RELATED = [
  { id: 'link-transits', slug: 'planetary-transits', key: 'link.transits' },
  { id: 'link-cutouts', slug: 'image-cutouts', key: 'link.cutouts' },
];

/** The image of the page, loaded and decoded. */
async function loadImage() {
  const image = new Image();
  image.src = IMAGE.file;
  await image.decode();
  return image;
}

/** The objects the shared detection finds on the image, each at the middle of its box. */
function search(/** @type {HTMLImageElement} */ image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const ctx = /** @type {CanvasRenderingContext2D} */ (
    canvas.getContext('2d', { willReadFrequently: true })
  );
  ctx.drawImage(image, 0, 0);
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return starObjects(findObjects(data, canvas.width, canvas.height, STAR_DETECTION));
}

/** @param {HTMLCanvasElement} canvas */
function fit(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  return {
    ctx: fitCanvas(canvas, { width, height, dpr: window.devicePixelRatio }),
    size: { width, height },
  };
}

const i18n = createI18n({ lang: document.documentElement.lang });
await i18n.load('common');
await i18n.load('sim-016');
const written = sentenceValues(formatNumber);
/** @param {string} key @param {Record<string, string | number>} [tokens] */
const s = (key, tokens) => i18n.t(`sim016.${key}`, { ...written[`sim016.${key}`], ...tokens });

const main = /** @type {HTMLElement} */ (document.querySelector('main'));
const image = await loadImage();
const objects = search(image);
const pixels = { width: image.naturalWidth, height: image.naturalHeight };
const stars = createStars(objects, { ...pixels, seed: STAR_SEED });
const clock = createSceneClock();
const session = createSession({ stars, clock });
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The colours of the states and of their symbol, which the stylesheet of the page defines. */
const colours = /** @type {import('../../lib/render/star-field-scene.js').StateColours} */ (
  Object.fromEntries(
    [...STATUSES, 'symbol'].map((name) => [
      name,
      getComputedStyle(main).getPropertyValue(`--star-${name}`).trim(),
    ]),
  )
);
/** The accessible name of a star, with its state once it has one. */
const nameOf = (/** @type {number} */ number, /** @type {string | null} */ status) =>
  status
    ? s('aria.starState', { number, state: s(`state.${status}`) })
    : s('aria.star', { number });
const badge = (/** @type {Record<string, string>} */ attributes) =>
  /** @type {HTMLCanvasElement} */ (el('canvas', { 'aria-hidden': 'true', ...attributes }));

// ---- The stage ----
const canvas = /** @type {HTMLCanvasElement} */ (
  el('canvas', { 'data-testid': 'stage', role: 'img', 'aria-label': s('aria.stage') })
);
const marks = stars.map((star) => {
  const button = /** @type {HTMLButtonElement} */ (
    el('button', {
      type: 'button',
      class: 'star-mark',
      'data-testid': `star-${star.number}`,
      'aria-label': nameOf(star.number, null),
    })
  );
  button.style.left = `${(100 * star.x) / pixels.width}%`;
  button.style.top = `${(100 * star.y) / pixels.height}%`;
  button.addEventListener('click', () => session.select(star.number));
  const label = el('span', {
    class: 'body-label',
    'data-testid': `label-star-${star.number}`,
    text: String(star.number),
  });
  return { button, label };
});
const stage = el('div', { class: 'stage-box', 'data-region': 'stage' }, [
  canvas,
  ...marks.flatMap(({ button, label }) => [button, label]),
]);

// What the three marks mean, in words, under the picture.
const legend = STATUSES.map((status) => ({ status, mark: badge({ class: 'badge' }) }));
const stageColumn = el('div', { class: 'stage-column' }, [
  stage,
  el(
    'ul',
    { class: 'state-legend muted', 'data-region': 'legend' },
    legend.map(({ status, mark }) =>
      el('li', {}, [mark, el('span', { text: s(`state.${status}`) })]),
    ),
  ),
  // The credit and the licence stand beside the picture (SIM-016.1).
  el('p', { class: 'muted', 'data-region': 'credit' }, [
    el('span', { 'data-testid': 'credit', text: s('image.credit', { credit: IMAGE.credit }) }),
    ' ',
    el('a', { href: IMAGE.page, text: s('image.page') }),
    ' ',
    el('a', { rel: 'license', href: IMAGE.usage, text: s('image.usage') }),
  ]),
]);

// ---- The library: a row is reserved for every star from the start ----
const rows = stars.map((star) => {
  const cutout = /** @type {HTMLCanvasElement} */ (
    el('canvas', {
      class: 'row-cutout',
      'data-testid': `cutout-${star.number}`,
      'aria-hidden': 'true',
    })
  );
  const curve = /** @type {HTMLCanvasElement} */ (
    el('canvas', { class: 'row-curve', 'aria-hidden': 'true' })
  );
  const waiting = el('span', { class: 'row-waiting muted', text: s('library.waiting') });
  const mark = badge({ class: 'badge row-badge', 'data-testid': `badge-${star.number}` });
  const ids = { button: `row-button-${star.number}`, panel: `row-panel-${star.number}` };
  const button = /** @type {HTMLButtonElement} */ (
    el(
      'button',
      {
        type: 'button',
        id: ids.button,
        class: 'star-row',
        'data-testid': `row-${star.number}`,
        'aria-label': nameOf(star.number, null),
        'aria-expanded': 'false',
        'aria-controls': ids.panel,
      },
      [
        el('span', { class: 'row-number', text: String(star.number) }),
        cutout,
        el('span', { class: 'row-record' }, [curve, waiting]),
        mark,
      ],
    )
  );
  button.addEventListener('click', () => session.select(star.number));
  // What the open row says of its star, one text for each state. They lie on one another, so that
  // the room of the longest is kept and nothing moves when the state changes.
  const group = OWN_CASES.includes(star.kind) ? star.kind : 'plain';
  // The star that dims once never gets further than its one dip.
  const cases = (star.kind === 'year' ? STATUSES.slice(0, 1) : STATUSES).map((status) => ({
    status,
    words: el('p', { class: 'muted', text: s(`case.${group}.${status}`) }),
  }));
  // The sentence on an eruption has its own room, empty until the eruption begins.
  const eruption = star.eruption
    ? el('p', { class: 'muted row-eruption', text: s(`case.${group}.eruption`) })
    : null;
  const panel = el(
    'div',
    {
      class: 'row-panel',
      id: ids.panel,
      'data-testid': `panel-${star.number}`,
      role: 'region',
      'aria-labelledby': ids.button,
    },
    [...cases.map(({ words }) => words), ...(eruption ? [eruption] : [])],
  );
  panel.hidden = true;
  const item = el('li', {}, [el('h3', {}, [button]), panel]);
  return { item, button, panel, cases, eruption, cutout, curve, waiting, mark };
});
const ticks = TICKS.map((day) => ({
  day,
  element: el('span', { text: formatNumber(day, 0) }),
}));
const axis = el(
  'div',
  { class: 'axis-ticks muted' },
  ticks.map(({ element }) => element),
);
const status = el('p', { class: 'status muted', 'data-testid': 'status', 'aria-live': 'polite' });

// ---- Controls ----
const labels = createLabelsSwitch({ t: i18n.t, stage });
const playback = createPlaybackControls({
  numberFormat,
  clock,
  t: (key) => (key === 'controls.play' ? s('start') : i18n.t(key)),
  onReset: () => {
    labels.reset();
    session.reset();
  },
  scrubStep: SCRUB_STEP,
  scrubLabelKey: 'sim016.scrub',
  formatScrub: (time) => formatQuantity(time, 0, i18n.t('units.day')),
});
const step = /** @type {HTMLButtonElement} */ (
  el('button', { type: 'button', 'data-testid': 'step', text: s('step') })
);
step.addEventListener('click', () => session.step());
// The step button stands with the other buttons, and only where nothing runs.
if (reducedMotion) playback.element.querySelector('.playback-buttons')?.append(step);
const toggle = /** @type {HTMLButtonElement} */ (
  playback.element.querySelector('[data-testid="play-toggle"]')
);
// With reduced motion nothing runs: start stays disabled and a button goes from one change of
// state to the next.
function holdStill() {
  if (reducedMotion) toggle.disabled = true;
  step.disabled = nextStep(stars, clock.time) <= clock.time;
}

// ---- The words: honesty, explanation, facts, image, sources ----
/** @param {readonly string[]} ids The numbers of sources, as links. */
const refs = (ids) =>
  el(
    'span',
    { class: 'refs' },
    ids.flatMap((id, i) => [
      ...(i ? [','] : []),
      el('a', {
        href: `#source-${id}`,
        text: String(SOURCES.findIndex((source) => source.id === id) + 1),
      }),
    ]),
  );
/** @param {string} key @param {string} [region] */
const line = (key, region) => el('p', { class: 'muted', 'data-region': region, text: s(key) });
/** @param {string} region @param {string} heading @param {(Node | string)[]} content */
const section = (region, heading, content) =>
  el('section', { class: 'card', 'data-region': region, 'aria-labelledby': `${region}-heading` }, [
    el('h2', { id: `${region}-heading`, text: s(heading) }),
    ...content,
  ]);

// ---- The right column ----
const controls = el('div', { 'data-region': 'controls', class: 'sim-controls' }, [
  playback.element,
  el('div', { class: 'control-row' }, [line('timescale'), labels.element]),
]);
const list = el(
  'ol',
  { class: 'star-rows' },
  rows.map(({ item }) => item),
);
const library = el(
  'section',
  { class: 'card', 'data-region': 'library', 'aria-labelledby': 'library-heading' },
  [
    el('div', { class: 'line-ends' }, [
      el('h2', { id: 'library-heading', text: s('library.heading') }),
      status,
    ]),
    el('p', { class: 'muted', text: s('axis.brightness') }),
    list,
    axis,
    el('div', { class: 'line-ends' }, [
      line('library.note'),
      el('p', { class: 'axis-name muted', text: s('axis.time') }),
    ]),
  ],
);
const side = el('div', { class: 'sim-side' });
// Beside the picture the catalogue stands on top. Under it, on a narrower screen, the controls
// come first, or the start button would fall below the fold of a phone. The nodes are moved, so
// that the reading and tab order stays the order on the screen.
const beside = matchMedia('(min-width: 1024px)');
const arrange = () => side.append(...(beside.matches ? [library, controls] : [controls, library]));
beside.addEventListener('change', arrange);
arrange();

document.title = s('title');
main.append(
  el('header', { class: 'sim-header' }, [
    el('h1', { 'data-region': 'title', text: s('title') }),
    line('kind', 'kind'),
    line('statement', 'statement'),
    el('p', { class: 'muted', 'data-region': 'depth', 'data-testid': 'depth' }, [
      el('span', { text: s('depth') }),
      ' ',
      refs(['depth']),
    ]),
    line('magnified', 'magnified'),
  ]),
  el('div', { class: 'sim-body' }, [
    stageColumn,
    side,
    el(
      'section',
      {
        class: 'explanation',
        'data-region': 'explanation',
        'aria-labelledby': 'explain-heading',
      },
      [
        el('h2', { id: 'explain-heading', text: s('explain.heading') }),
        ...['cause', 'year', 'size', 'repeat'].map((key) => line(`explain.${key}`)),
        el('p', { class: 'muted', 'data-region': 'confirm' }, [
          el('span', { text: s('explain.confirm') }),
          ' ',
          refs(CONFIRM_SOURCES),
        ]),
        el('p', { class: 'muted' }, [
          el('span', { text: s('links.heading') }),
          ...RELATED.flatMap(({ id, slug, key }) => [
            ' ',
            el('a', {
              'data-testid': id,
              href: `../${slug}/`,
              text: s(key),
            }),
          ]),
        ]),
      ],
    ),
    section('facts', 'facts.heading', [
      el(
        'ul',
        {},
        FACTS.map((fact) =>
          el('li', { 'data-fact': fact.id }, [
            el('span', { text: s(`facts.${fact.id}`) }),
            ' ',
            refs(fact.sources),
          ]),
        ),
      ),
      line('facts.run'),
    ]),
    section('image', 'image.heading', [
      el('p', { class: 'muted' }, [
        el('span', { text: s('image.caption') }),
        ' ',
        refs(IMAGE.sources),
      ]),
    ]),
    el(
      'section',
      { class: 'explanation', 'data-region': 'sources', 'aria-labelledby': 'sources-heading' },
      [
        el('h2', {
          id: 'sources-heading',
          text: s('sources.heading', { date: formatDate(OPENED, i18n.t) }),
        }),
        el(
          'ol',
          { id: 'sources', class: 'muted' },
          SOURCES.map(({ id, url }) =>
            el('li', { id: `source-${id}` }, [el('a', { href: url, text: s(`source.${id}`) })]),
          ),
        ),
      ],
    ),
  ]),
);

// ---- Pictures ----
let current = session.getState();

function draw() {
  const { ctx, size } = fit(canvas);
  drawStage(ctx, current, size, image, colours);
  stageLayout(current, size, pixels).forEach((place, i) => {
    const { button, label } = marks[i];
    const star = current.stars[i];
    button.hidden = !star.discovered;
    label.hidden = !star.discovered;
    button.style.setProperty('--ring', `${2 * (RING.chosen + RING.width)}px`);
    if (!star.discovered) return;
    const corner = labelPosition(place, {
      width: label.offsetWidth,
      height: label.offsetHeight,
    });
    label.style.transform = `translate(${corner.x}px, ${corner.y}px)`;
  });
  for (const { status, mark } of legend) {
    const small = fit(mark);
    drawBadge(small.ctx, status, small.size.width, colours);
  }
  rows.forEach(({ cutout, curve, waiting, button, mark }, i) => {
    const star = current.stars[i];
    const end = fit(mark);
    drawBadge(end.ctx, star.status, end.size.width, colours);
    button.disabled = !star.discovered;
    waiting.style.visibility = star.discovered ? 'hidden' : 'visible';
    const small = fit(cutout);
    if (star.discovered) drawCutout(small.ctx, star, image, small.size.width);
    else small.ctx.clearRect(0, 0, small.size.width, small.size.height);
    const record = fit(curve);
    drawCurve(record.ctx, star, record.size);
  });
  // The marks of the time axis stand where the curves put their days.
  const track = rows[0].curve;
  const { x } = curveLayout(track.getBoundingClientRect());
  const left = track.getBoundingClientRect().left - axis.getBoundingClientRect().left;
  for (const { day, element } of ticks) element.style.left = `${left + x(day)}px`;
}

let announced = -1;
/** @param {typeof current} state */
function show(state) {
  current = state;
  list.toggleAttribute('data-open', state.selected !== null);
  state.stars.forEach((star, i) => {
    const open = state.selected === star.number;
    // The circle on the picture and the row are two buttons for one star.
    for (const { button } of [marks[i], rows[i]]) {
      button.setAttribute('aria-label', nameOf(star.number, star.status));
    }
    marks[i].button.setAttribute('aria-pressed', String(open));
    const { item, button, panel, cases, eruption } = rows[i];
    button.setAttribute('aria-expanded', String(open));
    item.toggleAttribute('data-open', open);
    panel.hidden = !open;
    for (const { status, words } of cases) {
      words.style.visibility = status === star.status ? 'visible' : 'hidden';
    }
    if (eruption) eruption.style.visibility = star.erupted ? 'visible' : 'hidden';
    button.dataset.status = star.status ?? '';
  });
  // Written only when it changes, so that it is announced once.
  if (state.discovered !== announced) {
    announced = state.discovered;
    status.textContent = announced ? s('status.discovered', { number: announced }) : '';
  }
  draw();
}

session.subscribe(() => show(session.getState()));
// After the playback controls, which would enable the start button again.
clock.subscribe(holdStill);
holdStill();
show(current);
new ResizeObserver(draw).observe(main);
createFrameDriver({ clock }).start();

// Used by the browser tests and by frame capture.
Object.assign(window, {
  sim016: {
    objects,
    clock,
    session,
    /**
     * Shows video frame n, independently of the live clock and of the label switch.
     * @param {{ time?: number, labels?: boolean }} parameters
     * @param {number} n
     * @param {number} fps
     */
    renderFrame(parameters, n, fps) {
      clock.pause();
      const state = frameState(stars, parameters, n, fps);
      labels.set(parameters.labels ?? true);
      show(state);
      return state;
    },
  },
});
document.documentElement.dataset.ready = 'true';
