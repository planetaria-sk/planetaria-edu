/**
 * SIM-022: the picture of the cosmic distance ladder, on Canvas 2D. One logarithmic axis with the
 * objects on it, five rungs climbing to the right, the bands two neighbours share, the dotted
 * link from radar to parallax, the line through the chosen object and, in a view of its own, the
 * enlarged linear scale of the range. The drawing writes no text: every word is a label of the
 * DOM layer, placed at one fixed offset from what it names (`placeFixed`, PL-4.7).
 *
 * The layout is a pure function of the size of the picture, the measured sizes of the labels and
 * the state. Where the eleven names of the objects would stand on one another they go to rows of
 * their own under the axis, joined to their objects by a line; the rows follow from the measured
 * widths of the words, so that a wider font gives more rows and never a collision.
 */
import { ASTRONOMICAL_UNIT, PARSEC } from '../physics/constants.js';
import { AXIS, OBJECTS, PARALLAX_MARKS, RUNGS } from '../physics/ladder-data.js';
import { bandBetween } from '../physics/ladder.js';
import { placeFixed } from './labels.js';

/** Height of one line of labels, px: the line height of the small text. */
export const LABEL_HEIGHT = 16;
/** The linear view shows the distance from half to one and a half times itself. */
export const RANGE_VIEW = Object.freeze({ low: 0.5, high: 1.5 });

const MARGIN = 12;
const BAR = 12;
/** The room of the name of a rung over its bar, px. */
const NAME = 18;
const TOP_ROW = 22;
const ROW = 18;
const TICK_LINE = 20;
const NEAR = 4;
/** The room between the end of a bar and the number beside it, px. */
const UNC_GAP = 6;
/** The room kept between two labels of a row of names, px. */
const APART = 6;
/** An object's line must clear a label by this much, px. */
const CLEAR = 2;
const MAX_ROWS = 14;
/** A bound on the search of the rows, which a font of any width finds an answer within. */
const MAX_VISITS = 30000;
/** The last arrangement of the names, which the same sizes ask for again. */
let lastKey = '';
/** @type {{ objects: any[], rows: number } | null} */
let lastResult = null;

const ACCENT = '#e4b66b';
const MUTED = '#aab4c8';
const TEXT = '#edf3fa';
const GRID = '#2c3d5a';
/** The data colours of the rungs: none of them is the accent of the interface. */
export const RUNG_COLORS = Object.freeze({
  radar: '#6f8fd0',
  parallax: '#3fb0a0',
  cepheids: '#c779b8',
  supernovae: '#8f7be0',
  redshift: '#e07a6a',
});

/** @type {readonly (readonly [string, number])[]} */
const TICKS = Object.freeze([
  ['au', ASTRONOMICAL_UNIT],
  ['pc', PARSEC],
  ['kpc', 1e3 * PARSEC],
  ['mpc', 1e6 * PARSEC],
  ['gpc', 1e9 * PARSEC],
]);

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {import('./labels.js').Anchor} Anchor */
/** @typedef {{ x: number, y: number, width: number, height: number }} Box */

/** @param {Record<string, Size>} sizes @param {string} id @returns {Size} */
const sizeOf = (sizes, id) => sizes[id] ?? { width: 60, height: LABEL_HEIGHT };

/** @param {Anchor} anchor @param {Size} size @param {Size} stage @returns {Box} */
function boxOf(anchor, size, stage) {
  return { ...placeFixed(anchor, size, stage), ...size };
}

/** @param {Box} a @param {Box} b @param {number} gap */
const overlap = (a, b, gap) =>
  a.x < b.x + b.width + gap &&
  b.x < a.x + a.width + gap &&
  a.y < b.y + b.height + gap &&
  b.y < a.y + a.height + gap;

/**
 * The rows of the names of the objects: the lowest row, and the way of standing in it, at which a
 * name lies on no other and no line between an object and its name crosses a name.
 * @param {{ id: string, x: number }[]} objects Nearest first.
 * @param {Record<string, Size>} sizes
 * @param {Size} stage
 * @param {number} axisY
 */
function placeObjects(objects, sizes, stage, axisY) {
  const key = JSON.stringify([
    objects,
    objects.map((o) => sizeOf(sizes, `object-${o.id}`)),
    stage.width,
    axisY,
  ]);
  if (key === lastKey) return /** @type {NonNullable<typeof lastResult>} */ (lastResult);
  /** @type {{ x: number, row: number, box: Box, align: 'center' | 'start' | 'end', anchor: Anchor }[]} */
  const placed = [];
  let visited = 0;
  let rows = 1;

  /** @param {number} i The object to place; the nearer ones are placed. @returns {boolean} */
  function search(i) {
    if (i === objects.length) return true;
    const object = objects[i];
    const size = sizeOf(sizes, `object-${object.id}`);
    for (let row = 0; row < rows; row++) {
      const top = axisY + NEAR + row * ROW;
      const centre = top + ROW / 2;
      for (const align of /** @type {const} */ (['center', 'start', 'end'])) {
        if (++visited > MAX_VISITS) return false;
        /** @type {Anchor} */
        const anchor =
          align === 'center'
            ? { x: object.x, y: top, radius: 0, side: 'below' }
            : { x: object.x, y: centre, radius: 0, side: align === 'start' ? 'right' : 'left' };
        const box = boxOf(anchor, size, stage);
        const clashes = placed.some((other) => {
          if (other.row === row) return overlap(box, other.box, APART);
          // The line of the deeper of two runs through the row of the other: not through its name.
          const [upper, deeper] = other.row < row ? [other, { x: object.x }] : [{ box }, other];
          return deeper.x > upper.box.x - CLEAR && deeper.x < upper.box.x + upper.box.width + CLEAR;
        });
        if (clashes) continue;
        placed.push({ x: object.x, row, box, align, anchor });
        if (search(i + 1)) return true;
        placed.pop();
      }
    }
    return false;
  }

  // The fewest rows in which every name finds a place; the search of each number is bounded.
  while (rows <= MAX_ROWS) {
    visited = 0;
    placed.length = 0;
    if (search(0)) break;
    rows++;
  }
  if (rows > MAX_ROWS)
    throw new RangeError(`no room for the names of the objects in ${MAX_ROWS} rows`);
  const out = objects.map((object, i) => {
    const { row, align, anchor } = placed[i];
    const top = axisY + NEAR + row * ROW;
    return {
      id: object.id,
      x: object.x,
      row,
      align,
      anchor,
      leader: { x: object.x, y0: axisY, y1: align === 'center' ? top : top + ROW / 2 },
    };
  });
  lastKey = key;
  lastResult = { objects: out, rows: Math.max(0, ...out.map((o) => o.row + 1)) };
  return lastResult;
}

/**
 * Everything the picture shows, from its size, the sizes of its labels and the state.
 * @param {Size} size
 * @param {Record<string, Size>} sizes The measured size of each label, by id.
 * @param {ReturnType<typeof import('../core/ladder-state.js').computeState>} state
 */
export function ladderLayout(size, sizes, state) {
  const { width } = size;
  const x0 = MARGIN;
  const x1 = width - MARGIN;
  const xOf = (/** @type {number} */ position) =>
    x0 + ((position - AXIS.min) / (AXIS.max - AXIS.min)) * (x1 - x0);

  // The names of the objects first: how many rows they need sets where the axis lies.
  const dots = OBJECTS.map((one) => ({ id: one.id, x: xOf(Math.log10(one.distance)) }));
  const probe = placeObjects(dots, sizes, size, 0);
  const axisY = size.height - (NEAR + probe.rows * ROW + NEAR);
  const named = placeObjects(dots, sizes, size, axisY);

  const tickTop = axisY - NEAR - TICK_LINE;
  const regionTop = TOP_ROW;
  const regionBottom = tickTop - NEAR;
  const pitch = (regionBottom - regionTop) / RUNGS.length;

  const rungs = RUNGS.map((rung, index) => {
    const barBottom = regionBottom - 2 - index * pitch;
    const rx0 = xOf(Math.log10(rung.from));
    const rx1 = xOf(Math.log10(rung.to));
    // A bar in the right half of the picture has its words end where it ends.
    const alignEnd = rx0 > (x0 + x1) / 2;
    const textX = alignEnd ? rx1 : rx0;
    const side = alignEnd ? 'left' : 'right';
    const top = barBottom - BAR;
    const y = (top + barBottom) / 2;
    const reaches = state.reaching.includes(rung.id);
    const inChain = state.chain.includes(rung.id);
    const chosen = state.rung === rung.id;
    // The number of the errors stands at the right end of the bar, or at its left end where the
    // picture has no room for it on the right.
    const room = sizeOf(sizes, `unc-${rung.id}`).width;
    const onRight = rx1 + UNC_GAP + room <= width - MARGIN / 3;
    return {
      id: rung.id,
      index,
      x0: rx0,
      x1: rx1,
      top,
      bottom: barBottom,
      y,
      alignEnd,
      color: /** @type {Record<string, string>} */ (RUNG_COLORS)[rung.id],
      reaches,
      inChain,
      chosen,
      lit: state.step === 'ladder' ? reaches : state.step === 'rungs' ? chosen : inChain,
      accumulated: state.accumulated[index],
      own: state.sigmas[index],
      name: /** @type {Anchor} */ ({ x: textX, y: top - 2 - LABEL_HEIGHT / 2, radius: 0, side }),
      unc: /** @type {Anchor} */ (
        onRight
          ? { x: rx1 + UNC_GAP, y, radius: 0, side: 'right' }
          : { x: rx0 - UNC_GAP, y, radius: 0, side: 'left' }
      ),
      uncEnd: onRight ? rx1 + UNC_GAP + room : rx1,
    };
  });

  /** The middle of the free height between a bar and the name of the rung under it. */
  const middle = (/** @type {number} */ lowerIndex) => {
    const lower = rungs[lowerIndex];
    const upper = rungs[lowerIndex + 1];
    return (upper.bottom + lower.top - NAME) / 2;
  };

  const bands = RUNGS.slice(1).flatMap((rung, i) => {
    const lower = RUNGS[i];
    const shared = bandBetween(lower.id, rung.id);
    if (!shared) return [];
    const lowerRung = rungs[i];
    const upperRung = rungs[i + 1];
    const mid = middle(i);
    return [
      {
        lower: lower.id,
        upper: rung.id,
        x0: xOf(Math.log10(shared.from)),
        x1: xOf(Math.log10(shared.to)),
        top: upperRung.bottom,
        bottom: lowerRung.top,
        label: /** @type {Anchor} */ ({
          x: (xOf(Math.log10(shared.from)) + xOf(Math.log10(shared.to))) / 2,
          y: mid + LABEL_HEIGHT / 2 + 2,
          radius: 0,
          side: 'above',
        }),
      },
    ];
  });

  const radar = rungs[0];
  const parallax = rungs[1];
  // In the step of the errors the link starts beyond the number at the right end of radar.
  const leaves = state.step === 'errors' ? radar.uncEnd + 4 : radar.x1;
  const elbow = Math.max(leaves + 8, parallax.x0 - 14);
  const arrow = {
    from: { x: leaves, y: radar.y },
    to: { x: parallax.x0, y: parallax.y },
    elbow,
    label: /** @type {Anchor} */ ({ x: elbow - 6, y: middle(0), radius: 0, side: 'left' }),
  };

  const marks = PARALLAX_MARKS.map((mark) => ({
    id: mark.id,
    x: xOf(Math.log10(mark.distance)),
    y0: parallax.top,
    y1: parallax.bottom,
  }));

  const ticks = TICKS.map(([id, metres]) => ({
    id,
    position: Math.log10(metres),
    x: xOf(Math.log10(metres)),
    anchor: /** @type {Anchor} */ ({
      x: xOf(Math.log10(metres)),
      y: axisY - NEAR,
      radius: 0,
      side: 'above',
    }),
  }));

  const marker = {
    shown: state.step !== 'rungs',
    x: xOf(state.shown),
    y0: TOP_ROW - 2,
    y1: axisY,
    label: /** @type {Anchor} */ ({
      x: xOf(state.shown),
      y: TOP_ROW - 2,
      radius: 0,
      side: 'above',
    }),
  };

  /** @type {{ id: string, anchor: Anchor }[]} */
  const labels = [
    ...named.objects.map((o) => ({ id: `object-${o.id}`, anchor: o.anchor })),
    ...rungs.flatMap((r) => [
      { id: `rung-${r.id}`, anchor: r.name },
      ...(state.step === 'errors' ? [{ id: `unc-${r.id}`, anchor: r.unc }] : []),
    ]),
    ...bands.map((b, i) => ({ id: `band-${i}`, anchor: b.label })),
    { id: 'arrow', anchor: arrow.label },
    ...ticks.map((t) => ({ id: `tick-${t.id}`, anchor: t.anchor })),
    ...(marker.shown ? [{ id: 'marker', anchor: marker.label }] : []),
  ];

  return {
    size,
    step: state.step,
    xOf,
    axis: { y: axisY, x0, x1 },
    pitch,
    rows: named.rows,
    ticks,
    objects: named.objects,
    rungs,
    marks,
    bands,
    arrow,
    marker,
    labels,
  };
}

/**
 * The box of every label, as the page places it, and whether it is shown. Each label of the
 * layout is shown; none is moved to make room.
 * @param {ReturnType<typeof ladderLayout>} layout
 * @param {Record<string, Size>} sizes
 * @param {Size} stage
 * @returns {(Box & { id: string, shown: boolean })[]}
 */
export function labelBoxes(layout, sizes, stage) {
  return layout.labels.map(({ id, anchor }) => ({
    id,
    ...boxOf(anchor, sizeOf(sizes, id), stage),
    shown: true,
  }));
}

/** @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} w @param {number} h @param {number} r */
function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof import('../core/ladder-state.js').computeState>} state
 * @param {Size} size
 * @param {ReturnType<typeof ladderLayout>} layout
 */
export function drawLadder(ctx, state, size, layout) {
  ctx.clearRect(0, 0, size.width, size.height);
  const { axis } = layout;

  // A line for every decade of distance: each is ten times the one before.
  ctx.lineWidth = 1;
  for (let position = Math.ceil(AXIS.min); position <= AXIS.max; position++) {
    const x = layout.xOf(position);
    ctx.strokeStyle = GRID;
    ctx.beginPath();
    ctx.moveTo(x, TOP_ROW);
    ctx.lineTo(x, axis.y);
    ctx.stroke();
  }

  // The bands the lower rung calibrates the upper in.
  for (const band of layout.bands) {
    ctx.fillStyle = 'rgba(228, 182, 107, 0.16)';
    ctx.fillRect(band.x0, band.top, band.x1 - band.x0, band.bottom - band.top);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 1;
    ctx.strokeRect(band.x0, band.top, band.x1 - band.x0, band.bottom - band.top);
    ctx.setLineDash([]);
  }

  // The link of radar to parallax: the size of the orbit of the Earth.
  const { from, to, elbow } = layout.arrow;
  ctx.strokeStyle = MUTED;
  ctx.fillStyle = MUTED;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([2, 4]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(elbow - 8, from.y);
  ctx.quadraticCurveTo(elbow, from.y, elbow, from.y - 8);
  ctx.lineTo(elbow, to.y + 8);
  ctx.quadraticCurveTo(elbow, to.y, elbow + 8, to.y);
  ctx.lineTo(to.x - 6, to.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - 7, to.y - 4);
  ctx.lineTo(to.x - 7, to.y + 4);
  ctx.closePath();
  ctx.fill();

  // The rungs: those the step lights are drawn in full, the others dimmed.
  for (const rung of layout.rungs) {
    ctx.globalAlpha = rung.lit ? 1 : 0.4;
    ctx.fillStyle = rung.color;
    roundRect(ctx, rung.x0, rung.top, rung.x1 - rung.x0, BAR, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (rung.lit) {
      ctx.strokeStyle = TEXT;
      ctx.lineWidth = rung.chosen && layout.step === 'rungs' ? 3 : 1;
      roundRect(ctx, rung.x0, rung.top, rung.x1 - rung.x0, BAR, 3);
      ctx.stroke();
    }
    if (layout.step === 'ladder' && rung.inChain) {
      ctx.fillStyle = ACCENT;
      ctx.fillRect(rung.x0, rung.bottom + 1, rung.x1 - rung.x0, 2);
    }
  }

  // The marks of the instruments in the parallax rung, where it is the one on view.
  if (layout.step === 'rungs' && state.rung === 'parallax') {
    ctx.strokeStyle = '#0b1424';
    ctx.lineWidth = 2;
    for (const mark of layout.marks) {
      ctx.beginPath();
      ctx.moveTo(mark.x, mark.y0);
      ctx.lineTo(mark.x, mark.y1);
      ctx.stroke();
    }
  }

  // The axis, its ticks and the objects.
  ctx.strokeStyle = MUTED;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(axis.x0, axis.y);
  ctx.lineTo(axis.x1, axis.y);
  ctx.stroke();
  for (const tick of layout.ticks) {
    ctx.beginPath();
    ctx.moveTo(tick.x, axis.y - 6);
    ctx.lineTo(tick.x, axis.y + 6);
    ctx.stroke();
  }
  for (const object of layout.objects) {
    const chosen = object.id === state.objectId && layout.step !== 'rungs';
    ctx.strokeStyle = chosen ? ACCENT : GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(object.leader.x, object.leader.y0);
    ctx.lineTo(object.leader.x, object.leader.y1);
    ctx.stroke();
    ctx.fillStyle = chosen ? ACCENT : TEXT;
    ctx.beginPath();
    ctx.arc(object.x, axis.y, chosen ? 5 : 3.5, 0, 2 * Math.PI);
    ctx.fill();
  }

  // The line through the chosen object, and the marker on the axis: not in the step of the rungs.
  const { marker } = layout;
  if (!marker.shown) return;
  ctx.strokeStyle = ACCENT;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(marker.x, marker.y0);
  ctx.lineTo(marker.x, marker.y1);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.arc(marker.x, axis.y, 6, 0, 2 * Math.PI);
  ctx.fill();
}

/**
 * The enlarged linear view of the range of the chosen distance.
 * @param {Size} size
 * @param {ReturnType<typeof import('../core/ladder-state.js').computeState>} state
 */
export function rangeLayout(size, state) {
  const x0 = 2 * MARGIN;
  const x1 = size.width - 2 * MARGIN;
  const y = size.height * 0.62;
  const xOf = (/** @type {number} */ ratio) =>
    x0 + ((ratio - RANGE_VIEW.low) / (RANGE_VIEW.high - RANGE_VIEW.low)) * (x1 - x0);
  const lowRatio = state.range.low / state.distance;
  const highRatio = state.range.high / state.distance;
  const range = {
    x0: xOf(Math.max(lowRatio, RANGE_VIEW.low)),
    x1: xOf(Math.min(highRatio, RANGE_VIEW.high)),
  };
  const centre = { x: xOf(1), y };
  return {
    x0,
    x1,
    y,
    xOf,
    range,
    centre,
    clipped: lowRatio < RANGE_VIEW.low || highRatio > RANGE_VIEW.high,
    labels: [
      {
        id: 'range-low',
        anchor: /** @type {Anchor} */ ({ x: range.x0, y, radius: 8, side: 'left' }),
      },
      {
        id: 'range-high',
        anchor: /** @type {Anchor} */ ({ x: range.x1, y, radius: 8, side: 'right' }),
      },
      {
        id: 'range-centre',
        anchor: /** @type {Anchor} */ ({ x: centre.x, y, radius: 12, side: 'above' }),
      },
    ],
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof import('../core/ladder-state.js').computeState>} _state
 * @param {Size} size
 * @param {ReturnType<typeof rangeLayout>} layout
 */
export function drawRange(ctx, _state, size, layout) {
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.strokeStyle = MUTED;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(layout.x0, layout.y);
  ctx.lineTo(layout.x1, layout.y);
  ctx.stroke();
  for (const ratio of [RANGE_VIEW.low, 0.75, 1, 1.25, RANGE_VIEW.high]) {
    const x = layout.xOf(ratio);
    ctx.beginPath();
    ctx.moveTo(x, layout.y - (ratio === 1 ? 10 : 5));
    ctx.lineTo(x, layout.y + 5);
    ctx.stroke();
  }
  ctx.fillStyle = ACCENT;
  ctx.fillRect(layout.range.x0, layout.y - 5, Math.max(layout.range.x1 - layout.range.x0, 2), 10);
  ctx.fillStyle = TEXT;
  ctx.fillRect(layout.centre.x - 1, layout.y - 10, 2, 20);
}
