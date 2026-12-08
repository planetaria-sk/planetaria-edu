/**
 * SIM-022, the drawing of the two views. Layouts are pure functions of the state and a width: where
 * each label, bar, strip and tick lies, in logical pixels from the top left of the stage. The
 * drawing is a pure function of a layout, so that the same state always gives the same frame. All
 * text and all pictures of the objects are in the DOM layer of the page, which places them by
 * these layouts; nothing here writes text.
 */
import { SUN_PART, detailScale, lineScale } from '../core/ladder-axes.js';
import { DETAIL_END, DETAIL_TICKS, LANDMARKS, OBJECTS, RUNGS } from '../physics/ladder-data.js';
import { LIGHT_YEAR } from '../physics/constants.js';
import { assignRows, boxesOf } from './ladder-rows.js';

/** The colours of the five rungs, in the order of the ladder. */
export const COLORS = Object.freeze({
  radar: '#7f9bd1',
  parallax: '#6fc2a4',
  cepheids: '#f0c060',
  supernovae: '#e48c78',
  redshift: '#b49be0',
});
const LINE = '#8aa0c2';
const FAINT = '#2c3d5a';
const HATCH = '#43587c';

/** The text of a label of view 2 in a wide row: name, distance, share and range, in pixels. */
export const TEXT = 62;
/** The room of the enlarged strip of a range, with the gap above and below it. */
export const ZOOM_ROOM = 20;
/** The strip itself. */
export const ZOOM = 12;
/** The span of an enlarged strip, in percent of the distance each side: the slider reaches 20. */
export const ZOOM_SPAN = 25;
/** The largest picture, and the sizes on narrower stages: what fits the window. */
export const PICTURE = 76;

/**
 * The side of a picture for a module of this width (the picture of a stage narrower than the
 * module, such as the detail of a rung, is the same): 76 px where the module is wide, smaller where the height of
 * the window could not hold two rows of labels of that size.
 * @param {number} width
 */
export const pictureFor = (width) => (width >= 1200 ? PICTURE : width >= 700 ? 56 : 48);

/**
 * The part of a strip's track a range fills, as fractions from 0 to 1: the range runs from minus
 * to plus its share of the distance, on the linear scale of `ZOOM_SPAN` each side of the middle.
 * @param {number} percent
 */
export function zoomFill(percent) {
  const half = Math.min(percent, ZOOM_SPAN) / (2 * ZOOM_SPAN);
  return { from: 0.5 - half, to: 0.5 + half };
}
const PAD = 8;
const BAND = 26;
const STRIP = 11;
const STRIP_GAP = 5;
/** The room under the line for the labels of its ticks and its notes, on a wide and a narrow stage. */
const TICKS = 62;
const TICKS_STACKED = 110;
/** A stage narrower than this stacks the notes on the parts of the line, one to a row. */
const STACK_BELOW = 700;
/** The room under the strips for the label of the edge of the observable universe. */
export const EDGE_ROOM = 48;
/** The width of the label of the edge of the observable universe, and its height of two lines. */
export const EDGE_WIDTH = 330;
const EDGE_LABEL_HEIGHT = 34;
/**
 * A landmark (the microwave background) has a small picture and a label under the line, beside the
 * label of the edge: on a stage this wide or wider at its left, on a narrower one in a row of its
 * own above the label of the edge.
 */
const LANDMARK_PICTURE = 40;
/** On a wide stage the picture of a landmark is as large as the others: there is room. */
const LANDMARK_WIDE_FROM = 1200;
const LANDMARK_TEXT = 190;
const LANDMARK_GAP = 8;
const LANDMARK_ROW = 48;
const LANDMARK_BESIDE_FROM = 640;
const LANDMARK_LINE = '#f08fb0';
/** How far to the left of its place the line of a landmark runs, to stand clear of the edge. */
const LANDMARK_SHIFT = 8;
/** A stage narrower than this puts the note on the enlarged strips above the label of the edge. */
const NOTE_STACK_BELOW = 900;
const NOTE_ROOM = 18;
/** The same on a very narrow stage, where the note takes three lines. */
const NOTE_ROOM_NARROW = 48;
const NOTE_NARROW_BELOW = 500;
const MIN_BAR = 3;

/** The height of a row of view 2 for a label of this width: a narrow label takes more lines. */
export const rowHeightFor = (
  /** @type {number} */ labelWidth,
  /** @type {number} */ picture = PICTURE,
) =>
  picture +
  6 +
  ZOOM_ROOM +
  (labelWidth >= 140
    ? TEXT
    : labelWidth >= 125
      ? TEXT + 28
      : labelWidth >= 105
        ? TEXT + 46
        : TEXT + 60);
/** The least room between the labels of two ticks of an axis, in logical pixels. */
const TICK_GAP = 92;
/** A detail axis narrower than this puts its two notes one under the other. */
const DETAIL_STACK_BELOW = 600;

/**
 * The ticks whose labels fit: the first, then each that stands at least a gap after the last.
 * @template {{ x: number }} T
 * @param {T[]} ticks
 * @returns {T[]}
 */
export function labelTicks(ticks, gap = TICK_GAP) {
  /** @type {T[]} */
  const kept = [];
  for (const tick of ticks) {
    if (kept.length === 0 || tick.x - kept[kept.length - 1].x >= gap) kept.push(tick);
  }
  return kept;
}

/** The height of a row of view 1 for a label of this width. */
export const detailRowFor = (
  /** @type {number} */ labelWidth,
  /** @type {number} */ picture = PICTURE,
) => picture + 6 + (labelWidth >= 125 ? 46 : 78);

/** @param {number} width The width of a stage, in logical pixels. */
export const labelWidthFor = (width) => Math.min(176, Math.max(100, Math.floor(width / 5.8)));

/**
 * @param {ReturnType<typeof boxesOf>} boxes
 * @param {number} rows
 * @param {number} rowHeight
 */
const placeRows = (boxes, rows, rowHeight) =>
  boxes.map((box) => {
    const y0 = PAD + (rows - 1 - box.row) * rowHeight;
    return { ...box, y0, y1: y0 + rowHeight };
  });

/**
 * View 2: the distance line, the seven objects as bars with their labels, the strips of the
 * methods and the edge.
 * @param {ReturnType<typeof import('../core/ladder-state.js').computeState>} state
 * @param {number} width
 * @param {number} [picture] The side of a picture.
 */
export function whereLayout(state, width, picture = pictureFor(width)) {
  const scale = lineScale(width);
  const labelWidth = labelWidthFor(width);
  const places = state.where.objects.map((one) => ({ id: one.id, x: scale.x(one.distance) }));
  const assignment = assignRows(places, width, labelWidth, true, picture + 4);
  const rows = assignment.count;
  const rowHeight = rowHeightFor(labelWidth, picture);
  const boxes = placeRows(boxesOf(places, assignment, width, labelWidth), rows, rowHeight);
  const bandY = PAD + rows * rowHeight;
  const axisY = bandY + BAND + 10;
  /** @param {{ id?: string, distance: number, low: number, high: number }} one */
  const bar = (one) => {
    const x = scale.x(one.distance);
    const x0 = Math.min(scale.x(one.low), x - MIN_BAR / 2);
    const x1 = Math.max(scale.x(one.high), x + MIN_BAR / 2);
    return { id: one.id, x, x0, x1 };
  };
  const bars = state.where.objects.map((one) => ({ ...bar(one), rung: one.rung }));
  const edge = bar(state.where.edge);
  const stacked = width < STACK_BELOW;
  const stripsY = axisY + (stacked ? TICKS_STACKED : TICKS);
  const [sunPart, nearPart, farPart] = scale.parts;
  const noteY = axisY + 28;
  // On a wide stage a note stands at its part, the one on the break a row lower; on a narrow one
  // the notes stand one under another.
  const notes = stacked
    ? ['sun', 'break', 'near', 'far'].map((id, index) => ({
        id,
        x: 4,
        y: noteY + index * 15,
        align: 'left',
      }))
    : [
        { id: 'sun', x: sunPart.x0, y: noteY + 15, align: 'left' },
        { id: 'break', x: sunPart.x0 + 104, y: noteY + 15, align: 'left' },
        { id: 'near', x: nearPart.x0 + 4, y: noteY, align: 'left' },
        { id: 'far', x: farPart.x0 + 6, y: noteY, align: 'left' },
      ];
  // The piece of the Sun holds up to two astronomical units: a strip that goes further ends there.
  const place = (/** @type {number} */ d) =>
    d > SUN_PART.to && d < LIGHT_YEAR ? scale.parts[0].x1 : scale.x(d);
  const strips = RUNGS.map((rung, index) => ({
    id: rung.id,
    x0: place(rung.from),
    x1: place(rung.to),
    y: stripsY + index * (STRIP + STRIP_GAP),
    height: STRIP,
  }));
  const stripsEnd = stripsY + RUNGS.length * (STRIP + STRIP_GAP);
  const noteRoom =
    width >= NOTE_STACK_BELOW ? 0 : width < NOTE_NARROW_BELOW ? NOTE_ROOM_NARROW : NOTE_ROOM;
  // The label of the edge, and under the line beside it the landmarks, each with its own mark.
  const beside = width >= LANDMARK_BESIDE_FROM;
  const ownRow = beside ? 0 : LANDMARK_ROW;
  const edgeLabelY = stripsEnd + noteRoom + ownRow;
  const edgeLeft = Math.min(Math.max(edge.x - EDGE_WIDTH + 4, 0), width - EDGE_WIDTH);
  const size = width >= LANDMARK_WIDE_FROM ? PICTURE : LANDMARK_PICTURE;
  const edgeRoom = Math.max(EDGE_ROOM, size + 8);
  const groupWidth = size + LANDMARK_GAP + Math.min(LANDMARK_TEXT, width - 56);
  const groupX0 = beside ? Math.max(edgeLeft - LANDMARK_GAP - groupWidth, 0) : 4;
  // Beside the edge label the group stands under the note; in a row of its own it stands above it,
  // so that the line of its mark does not run through the note.
  const groupY0 = stripsEnd + (beside ? noteRoom : 0) + 2;
  const landmarks = LANDMARKS.map((one) => {
    const x = scale.x(one.distance);
    return {
      id: one.id,
      x,
      group: { x0: groupX0, x1: groupX0 + groupWidth, y0: groupY0, y1: groupY0 + size },
      picture: { x: groupX0, y: groupY0, size },
      text: {
        x: groupX0 + size + LANDMARK_GAP,
        y: groupY0,
        width: groupWidth - size - LANDMARK_GAP,
      },
      // The mark is a diamond on the band at its place; the line leaves it down and to the left,
      // so that it is apart from the line of the edge, which is a hair's breadth to the right.
      mark: { x, y: bandY + BAND / 2, r: 5 },
      path: [
        { x, y: bandY + BAND / 2 + 5 },
        { x: x - LANDMARK_SHIFT, y: bandY + BAND },
        { x: x - LANDMARK_SHIFT, y: groupY0 - 3 },
        { x: groupX0 + size / 2, y: groupY0 - 3 },
        { x: groupX0 + size / 2, y: groupY0 },
      ],
    };
  });
  return {
    width,
    height: stripsEnd + edgeRoom + noteRoom + ownRow,
    scale,
    labelTicks: labelTicks(scale.ticks, 72),
    labelWidth,
    picture,
    rows,
    boxes,
    bars,
    edge,
    bandY,
    bandHeight: BAND,
    axisY,
    strips,
    notes,
    edgeLabelY,
    edgeBox: {
      x0: edgeLeft,
      x1: edgeLeft + EDGE_WIDTH,
      y0: edgeLabelY + 8,
      y1: edgeLabelY + 8 + EDGE_LABEL_HEIGHT,
    },
    landmarks,
    zoomNote: {
      x: 4,
      width: width < NOTE_STACK_BELOW ? width - 8 : Math.max(groupX0 - LANDMARK_GAP - 4, 120),
      y: width < NOTE_STACK_BELOW ? stripsEnd + ownRow + 2 : stripsEnd + 8,
    },
  };
}

/**
 * View 1: the detail of a rung or, with a method chosen, nothing (the page shows its text).
 * @param {{ kind: string, id: string, from?: number, to?: number, objects?: string[] }} detail
 * @param {number} width
 * @param {number} [picture] The side of a picture.
 */
export function detailLayout(detail, width, picture = pictureFor(width)) {
  const from = /** @type {number} */ (detail.from);
  const to = /** @type {number} */ (detail.to);
  const ticks = /** @type {Record<string, any>} */ (DETAIL_TICKS)[detail.id];
  const end = /** @type {Record<string, number>} */ (DETAIL_END)[detail.id];
  const scale = detailScale({ from, to, ticks, end }, width);
  const labelWidth = labelWidthFor(width);
  const mine = [...OBJECTS, ...LANDMARKS].filter((one) => one.rung === detail.id);
  const places = mine.map((one) => ({ id: one.id, x: scale.x(one.distance) }));
  const assignment = assignRows(places, width, labelWidth, true, picture + 4);
  const rows = assignment.count;
  const boxes = placeRows(
    boxesOf(places, assignment, width, labelWidth),
    rows,
    detailRowFor(labelWidth, picture),
  );
  const squeezed = OBJECTS.filter((one) => one.rung !== detail.id)
    .map((one) => ({ id: one.id, rung: one.rung, x: scale.x(one.distance) }))
    .filter((dot) => dot.x < scale.core.x0 || dot.x > scale.core.x1);
  const axisY = PAD + rows * detailRowFor(labelWidth, picture) + 14;
  const stacked = width < DETAIL_STACK_BELOW;
  const notes = [
    { id: 'near', x: 4, y: axisY + 34, align: 'left' },
    {
      id: end === undefined ? 'far' : 'edge',
      x: width - 4,
      y: axisY + (stacked ? 50 : 34),
      align: 'right',
    },
  ];
  return {
    width,
    height: axisY + TICKS + (stacked ? 30 : 0) - 10,
    scale,
    labelTicks: labelTicks(scale.ticks),
    labelWidth,
    picture,
    rows,
    boxes,
    squeezed,
    rightStrip: end === undefined,
    axisY,
    notes,
  };
}

/** @param {CanvasRenderingContext2D} ctx @param {number} x0 @param {number} x1 @param {number} y @param {number} height */
function hatched(ctx, x0, x1, y, height) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y, x1 - x0, height);
  ctx.clip();
  ctx.strokeStyle = HATCH;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = x0 - height; x < x1; x += 5) {
    ctx.moveTo(x, y + height);
    ctx.lineTo(x + height, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y0 @param {number} y1 */
function vertical(ctx, x, y0, y1) {
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof whereLayout>} layout
 */
export function drawWhere(ctx, layout) {
  const { width, scale, bandY, bandHeight, axisY } = layout;
  ctx.clearRect(0, 0, width, layout.height);
  // The band, in its three parts; the break between the first two is left empty.
  ctx.fillStyle = '#111c33';
  for (const part of scale.parts) ctx.fillRect(part.x0, bandY, part.x1 - part.x0, bandHeight);
  ctx.fillStyle = '#16233f';
  const far = scale.parts[2];
  ctx.fillRect(far.x0, bandY, scale.end - far.x0, bandHeight);
  // The line with its ticks, and the mark of the break.
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  for (const part of scale.parts.filter((p) => p.id === 'sun')) {
    ctx.beginPath();
    ctx.moveTo(part.x0, axisY);
    ctx.lineTo(part.x1, axisY);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(scale.parts[1].x0, axisY);
  ctx.lineTo(scale.end, axisY);
  ctx.stroke();
  const mid = (scale.break.x0 + scale.break.x1) / 2;
  for (const dx of [-3, 3]) {
    ctx.beginPath();
    ctx.moveTo(mid + dx - 3, axisY + 6);
    ctx.lineTo(mid + dx + 3, axisY - 6);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const tick of scale.ticks) {
    vertical(ctx, tick.x, axisY - 6, axisY + 6);
    for (const minor of tick.minor) vertical(ctx, minor.x, axisY - 3, axisY + 3);
  }
  // The lines from the labels to the places, through the band.
  ctx.strokeStyle = FAINT;
  for (const box of layout.boxes) vertical(ctx, box.x, box.y1 - 2, bandY + bandHeight);
  // The strips of the methods.
  for (const strip of layout.strips) {
    ctx.fillStyle = COLORS[/** @type {keyof typeof COLORS} */ (strip.id)];
    ctx.fillRect(strip.x0, strip.y, Math.max(strip.x1 - strip.x0, MIN_BAR), strip.height / 2);
  }
  // The edge of the observable universe, from the band to its label.
  ctx.strokeStyle = '#f4f7fb';
  ctx.lineWidth = 2;
  vertical(ctx, layout.edge.x, bandY - 6, layout.edgeLabelY + 4);
  // Each landmark: its own mark down from the line, then along to its label.
  ctx.strokeStyle = LANDMARK_LINE;
  ctx.lineWidth = 1.5;
  ctx.fillStyle = LANDMARK_LINE;
  for (const { mark, path } of layout.landmarks) {
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (const point of path.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mark.x, mark.y - mark.r);
    ctx.lineTo(mark.x + mark.r, mark.y);
    ctx.lineTo(mark.x, mark.y + mark.r);
    ctx.lineTo(mark.x - mark.r, mark.y);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof detailLayout>} layout
 * @param {string} [color] The colour of the rung.
 */
export function drawDetail(ctx, layout, color = COLORS.cepheids) {
  const { width, scale, axisY } = layout;
  ctx.clearRect(0, 0, width, layout.height);
  hatched(ctx, scale.left.x0, scale.left.x1, axisY - 7, 14);
  if (layout.rightStrip) hatched(ctx, scale.right.x0, scale.right.x1, axisY - 7, 14);
  ctx.strokeStyle = LINE;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, axisY);
  ctx.lineTo(width, axisY);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (const tick of scale.ticks) vertical(ctx, tick.x, axisY - 5, axisY + 5);
  ctx.strokeStyle = FAINT;
  for (const box of layout.boxes) vertical(ctx, box.x, box.y1 - 2, axisY);
  ctx.fillStyle = '#5b6f95';
  for (const dot of layout.squeezed) {
    ctx.beginPath();
    ctx.arc(dot.x, axisY, 2.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.fillStyle = color;
  for (const box of layout.boxes) {
    ctx.beginPath();
    ctx.arc(box.x, axisY, 4, 0, 2 * Math.PI);
    ctx.fill();
  }
}
