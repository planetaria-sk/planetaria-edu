/**
 * The SIM-004 stage. Drawing is a pure function of state and size. No text is drawn.
 *
 * The plane of the shot is seen face on, the launch point above the centre of the Earth, the shot
 * to the right. Heights are not to scale: the mountain stands for the launch altitude of 2 km.
 * `drawnRadius` is the whole mapping, in drawn radii of the Earth:
 *
 *   from the ground to the launch altitude   1 + MOUNTAIN * (r - R) / altitude
 *   from the launch altitude outwards        (1 + MOUNTAIN) * r / launch radius
 *
 * Angles round the centre are the model's everywhere. Above the launch altitude one factor holds
 * for all heights, so that every circle, ellipse and parabola keeps its shape; only the Earth is
 * drawn smaller against them. Below it the heights are stretched, and the short falls are shown a
 * second time in a close-up, with a scale of distances and a stretched one of heights.
 *
 * The camera frames the Earth, the mountain and every whole path on the stage. It depends on which
 * shots are there and on the size of the stage, never on time.
 */

import { createRng } from '../core/rng.js';
import { LAUNCH_ALTITUDE, LAUNCH_RADIUS, PRESET_IDS, fallOf, runOf } from '../core/cannon-state.js';
import { EARTH_MEAN_RADIUS as R } from '../physics/constants.js';
import { drawStars } from './starfield.js';

/** The height of the launch point as drawn, in drawn radii of the Earth. */
export const MOUNTAIN = 0.22;
const ALTITUDE_FACTOR = MOUNTAIN / LAUNCH_ALTITUDE;
const ORBIT_FACTOR = (1 + MOUNTAIN) / LAUNCH_RADIUS;

/**
 * The mountain, in drawn radii: a slope on the left, a flat top under the cannon, and a cliff
 * under the muzzle, so that a ball that falls straight down falls beside it.
 */
const MOUNTAIN_SHAPE = [
  [-0.42, 0.9],
  [-0.25, 1.04],
  [-0.17, 1.065],
  [-0.1, 1.205],
  [0, 1.205],
  [-0.008, 0.99],
  [0, 0.9],
];
const SHOULDER = { x: -0.17, y: 1.1 };
/** The camera keeps at least this much above the centre: the cannon on its mountain. */
const TOP = 1 + MOUNTAIN + 0.04;

/** Room around the framed paths, logical pixels: the labels of the cannon and of the circle. */
const PAD = Object.freeze({ top: 26, side: 12, bottom: 24 });
const BARREL = Object.freeze({ least: 18, share: 0.11 });
/**
 * How much of an open path beyond its run the camera still holds, rad; the rest leaves it. A
 * hyperbola recedes faster, so half the angle holds a like length of it.
 */
const FRAMED_BEYOND = { parabola: (2 * Math.PI) / 45, hyperbola: Math.PI / 45 };

/** The close-up: its height as a share of the stage, and its fixed parts, logical pixels. */
const CLOSE = Object.freeze({ share: 0.42, least: 230, most: 320, margin: 4, inner: 6 });
/** The rows of the title with the scale bar, and of the stretch of the heights. */
const TITLE_STRIP = 52;
/** Between those rows and the level of the muzzle. */
const HEAD = 22;
const ROW = 16;
const ROWS_STRIP = 4 * ROW + 6;
/** Left of the cannon: the mark of the height of the mountain, and the mountain. */
const LEFT = 76;
/** From the cliff to the mark of the height. */
const MARK = 32;
/** The ground shown beyond the cannon: at least this far, m; the farthest fall ends at this share. */
const LEAST_REACH = 20000;
const FARTHEST_AT = 0.9;
/** How many times the heights may be stretched against the distances: the largest that fits. */
const STRETCHES = [2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
/** Under the foot of the mountain, m: what the ground covers. */
const FOOT = -600;
/**
 * The mountain of the close-up: logical pixels left of its cliff, which is at the cannon, against
 * heights in m. Its width says nothing; its height is the launch altitude.
 */
const CLOSE_MOUNTAIN = [
  [-26, FOOT],
  [-22, 0.55 * LAUNCH_ALTITUDE],
  [-17, 0.6 * LAUNCH_ALTITUDE],
  [-13, LAUNCH_ALTITUDE],
  [0, LAUNCH_ALTITUDE],
  [0, FOOT],
];
/** The two lengths of the scale bar, km: the shorter where it is long enough to read. */
const BAR = Object.freeze({ short: 5, long: 10, least: 40 });
/** The slow shot that is compared with a flat Earth. */
const COMPARED = 'mach10';

/** Colour of each speed; the label with the speed tells them apart as well. */
export const SHOT_COLOURS = Object.freeze({
  car: '#9bcfff',
  plane: '#b8e08a',
  mach3: '#ffd36b',
  mach10: '#f4978a',
  circular: '#d9a5ff',
  tenKm: '#7fe0d0',
  escape: '#f5b26b',
  thirteenKm: '#ff8fc7',
});
const COLOURS = {
  ocean: '#2f6ea8',
  deep: '#143a66',
  land: '#4f7f5c',
  rim: 'rgba(170, 210, 245, 0.7)',
  rock: '#8a7a68',
  rockLine: '#c3b29c',
  iron: '#e4e9f2',
  wood: '#b8855a',
  ball: '#ffffff',
  box: '#0b1424',
  border: '#2c3d5a',
  ground: '#1d4a70',
  bar: '#edf3fa',
  faint: 'rgba(237, 243, 250, 0.5)',
};
/**
 * The land on the disc is an illustration, the same on every drawing: it is no map of the Earth.
 * Each patch is a ring of corners at uneven distances from its middle.
 */
const LAND_SEED = 20261204;
const LAND_PATCHES = 11;
const LAND_CORNERS = 36;

/** Where on a path the speed of a long shot is written, rad. */
const LONG_MARK = {
  circle: Math.PI,
  ellipse: Math.PI,
  parabola: Math.PI / 3,
  // Further round than on the parabola, where the two paths have parted.
  hyperbola: Math.PI / 2,
};

export const LABEL_NAMES = Object.freeze([
  'earth',
  'mountain',
  'cannon',
  'closeup',
  'scale',
  'stretch',
  'height',
  'flat',
  ...PRESET_IDS.map((preset) => `shot-${preset}`),
  // The note at the end of each path that goes on.
  ...PRESET_IDS.filter((preset) => runOf(preset).beyond).map((preset) => `continues-${preset}`),
]);

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {{ x: number, y: number, width: number, height: number }} Box */
/** @typedef {ReturnType<typeof import('../core/cannon-state.js').computeState>} State */
/** @typedef {import('../core/cannon-state.js').PathPoint} PathPoint */

/** @param {number} radius Distance from the centre of the Earth, m. @returns {number} */
export const drawnRadius = (radius) =>
  radius < LAUNCH_RADIUS ? 1 + ALTITUDE_FACTOR * (radius - R) : ORBIT_FACTOR * radius;

/**
 * A point of a path in the plane of the drawing, in drawn radii, y upwards.
 * @param {PathPoint} point
 */
export function drawnPoint({ angle, radius }) {
  const r = drawnRadius(radius);
  return { x: r * Math.sin(angle), y: r * Math.cos(angle) };
}

/** A point of a path in the true plane of the close-up, m above the ground under the cannon. */
const truePoint = (/** @type {PathPoint} */ { angle, radius }) => ({
  x: radius * Math.sin(angle),
  y: radius * Math.cos(angle) - R,
});

/** The height of the ground beside the cannon, m: the true curve of the Earth. */
const ground = (/** @type {number} */ x) => Math.sqrt(R * R - x * x) - R;

const clamp = (/** @type {number} */ v, /** @type {number} */ low, /** @type {number} */ high) =>
  Math.min(Math.max(v, low), high);

/**
 * The close-up of the slow shots, or nothing if there is none on the stage. It has a scale of
 * distances and one of heights: the heights are stretched, by a factor the page states. Both
 * apply to the flat plane that touches the ground under the cannon, so that the ground is drawn
 * with its own curvature at these scales.
 * @param {State} state
 * @param {Size} size
 */
function closeUpLayout(state, size) {
  const slow = state.shots.filter((shot) => shot.kind === 'impact');
  if (slow.length === 0) return null;
  const height = clamp(CLOSE.share * size.height, CLOSE.least, CLOSE.most);
  const box = {
    x: CLOSE.margin,
    y: size.height - height - CLOSE.margin,
    width: size.width - 2 * CLOSE.margin,
    height,
  };
  const plot = {
    x: box.x + CLOSE.inner,
    y: box.y + TITLE_STRIP,
    width: box.width - 2 * CLOSE.inner,
    height: box.height - TITLE_STRIP - ROWS_STRIP,
  };
  const farthest = Math.max(
    ...slow.map((shot) => truePoint(shot.points[shot.points.length - 1]).x),
  );
  const reach = Math.max(LEAST_REACH, farthest / FARTHEST_AT);
  // Heights from the level of the muzzle down to the ground at the far edge.
  const mostUp = (plot.height - HEAD) / (LAUNCH_ALTITUDE - ground(reach));
  const along = Math.min((plot.width - LEFT) / reach, mostUp / STRETCHES[0]);
  const fitting = STRETCHES.filter((f) => f * along <= mostUp);
  const stretch = fitting[fitting.length - 1];
  const up = stretch * along;
  const originX = plot.x + LEFT;
  const originY = plot.y + HEAD + LAUNCH_ALTITUDE * up;
  const toScreen = (/** @type {Point} */ p) => ({
    x: originX + p.x * along,
    y: originY - p.y * up,
  });
  const shots = slow.map((shot) => ({
    preset: shot.preset,
    current: shot.current,
    trail: shot.trail.map((point) => toScreen(truePoint(point))),
    full: shot.points.map((point) => toScreen(truePoint(point))),
  }));
  const muzzle = toScreen({ x: 0, y: LAUNCH_ALTITUDE });
  const current = shots.find((shot) => shot.current);
  const km = BAR.short * 1000 * along >= BAR.least ? BAR.short : BAR.long;
  const length = km * 1000 * along;
  // Nothing is shown before it is there: the mark comes with the end of the shot it belongs to.
  const compared = slow.find((shot) => shot.preset === COMPARED);
  const flat =
    compared && (!compared.current || state.finished)
      ? {
          from: toScreen({ x: 0, y: 0 }),
          point: toScreen({
            x: /** @type {NonNullable<ReturnType<typeof fallOf>>} */ (fallOf(COMPARED)).flat
              .distance,
            y: 0,
          }),
        }
      : null;
  return {
    box,
    pixelsPerMetre: along,
    pixelsPerMetreUp: up,
    stretch,
    shots,
    flat,
    ball: current ? current.trail[current.trail.length - 1] : null,
    cannon: { muzzle, base: { x: muzzle.x - BARREL.least, y: muzzle.y } },
    mountain: CLOSE_MOUNTAIN.map(([x, y]) => ({ x: originX + x, y: originY - y * up })),
    height: { x: originX - MARK, top: muzzle.y, bottom: originY },
    ground: Array.from({ length: 41 }, (_, i) => {
      const px = box.x + (box.width * i) / 40;
      return toScreen({ x: (px - originX) / along, y: ground((px - originX) / along) });
    }),
    bar: { x: box.x + box.width - length - 14, y: box.y + 11, length, km },
  };
}

/**
 * Where everything sits on a stage of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function sceneLayout(state, size) {
  const closeUp = closeUpLayout(state, size);
  const main = {
    x: 0,
    y: 0,
    width: size.width,
    height: closeUp ? closeUp.box.y - CLOSE.margin : size.height,
  };
  const lines = state.shots.map((shot) => shot.points.map(drawnPoint));
  const onward = state.shots.flatMap((shot) =>
    (shot.beyond ?? []).filter(
      (point) =>
        point.angle <=
        shot.endAngle + FRAMED_BEYOND[/** @type {'parabola' | 'hyperbola'} */ (shot.kind)],
    ),
  );
  const framed = [{ x: -1, y: -1 }, { x: 1, y: TOP }, ...lines.flat(), ...onward.map(drawnPoint)];
  const bounds = framed.reduce(
    (b, p) => ({
      left: Math.min(b.left, p.x),
      right: Math.max(b.right, p.x),
      low: Math.min(b.low, p.y),
      high: Math.max(b.high, p.y),
    }),
    { left: 0, right: 0, low: 0, high: 0 },
  );
  const room = {
    width: main.width - 2 * PAD.side,
    height: main.height - PAD.top - PAD.bottom,
  };
  const wide = bounds.right - bounds.left;
  const tall = bounds.high - bounds.low;
  const scale = Math.min(room.width / wide, room.height / tall);
  const earth = {
    x: PAD.side + (room.width - wide * scale) / 2 - bounds.left * scale,
    y: PAD.top + (room.height - tall * scale) / 2 + bounds.high * scale,
    radius: scale,
  };
  const toScreen = (/** @type {Point} */ p) => ({
    x: earth.x + p.x * scale,
    y: earth.y - p.y * scale,
  });
  const shots = state.shots.map((shot, i) => ({
    preset: shot.preset,
    kind: shot.kind,
    current: shot.current,
    full: lines[i].map(toScreen),
    trail: shot.trail.map((point) => toScreen(drawnPoint(point))),
    beyond: shot.beyond && shot.beyond.map((point) => toScreen(drawnPoint(point))),
  }));
  const muzzle = toScreen({ x: 0, y: 1 + MOUNTAIN });
  const barrel = Math.max(BARREL.least, BARREL.share * scale);
  const cannon = { muzzle, base: { x: muzzle.x - barrel, y: muzzle.y } };

  /** @type {Record<string, Point>} */
  const anchors = {
    earth: { x: earth.x, y: earth.y },
    mountain: toScreen(SHOULDER),
    cannon: { x: muzzle.x - barrel / 2, y: muzzle.y },
  };
  if (closeUp) {
    const { box, bar, height, flat } = closeUp;
    anchors.closeup = { x: box.x, y: box.y };
    anchors.scale = { x: bar.x + bar.length / 2, y: bar.y };
    anchors.stretch = { x: box.x, y: box.y };
    anchors.height = { x: height.x, y: (height.top + height.bottom) / 2 };
    if (flat) anchors.flat = flat.point;
  }
  /** The end of each path that goes on, once it is drawn to there. */
  const continues = /** @type {Record<string, Point>} */ ({});
  state.shots.forEach((shot, i) => {
    // Nothing is named before it is there: a kept shot is whole, the current one is drawn as far
    // as it has flown.
    const reached = (/** @type {number} */ angle) =>
      !shot.current || state.ball.angle >= angle - 1e-9;
    const name = `shot-${shot.preset}`;
    if (shot.kind === 'impact') {
      if (!shot.current || state.finished) {
        const fall = /** @type {NonNullable<typeof closeUp>} */ (closeUp).shots.find(
          (s) => s.preset === shot.preset,
        );
        anchors[name] = /** @type {NonNullable<typeof fall>} */ (fall).full.slice(-1)[0];
      }
      return;
    }
    const mark = LONG_MARK[shot.kind];
    if (reached(mark)) {
      const point = shot.points.reduce((best, p) =>
        Math.abs(p.angle - mark) < Math.abs(best.angle - mark) ? p : best,
      );
      anchors[name] = toScreen(drawnPoint(point));
    }
    if (shot.beyond && (!shot.current || state.finished)) {
      continues[shot.preset] = shots[i].full[shots[i].full.length - 1];
      anchors[`continues-${shot.preset}`] = continues[shot.preset];
    }
  });

  const at = drawnPoint(state.ball);
  return {
    main,
    earth,
    mountain: MOUNTAIN_SHAPE.map(([x, y]) => toScreen({ x, y })),
    cannon,
    shots,
    ball: toScreen(at),
    closeUp,
    continues,
    anchors,
  };
}

/** @typedef {(size: Size) => Point} Offset From the anchor to the top left corner of a label. */

/**
 * The speed of a slow shot, in a row of its own under the point where it lands, ending there: the
 * leader of a faster shot, which lands farther out, does not run through it.
 */
const inRow = (/** @type {number} */ row) => (/** @type {Size} */ s) => ({
  x: 2 - s.width,
  y: 4 + row * ROW,
});

/** @type {Record<string, Offset>} */
const OFFSETS = {
  earth: (s) => ({ x: -s.width / 2, y: -s.height / 2 }),
  mountain: (s) => ({ x: -s.width - 2, y: -s.height / 2 }),
  cannon: (s) => ({ x: -s.width / 2, y: -s.height - 8 }),
  closeup: () => ({ x: CLOSE.inner, y: 3 }),
  scale: (s) => ({ x: -s.width / 2, y: 5 }),
  stretch: () => ({ x: CLOSE.inner, y: 19 }),
  height: (s) => ({ x: -s.width - 4, y: -s.height / 2 }),
  // Above the mark, where no path runs; its leader reaches down to it.
  flat: (s) => ({ x: 48 - s.width, y: -s.height - 52 }),
  // Below its end, clear of the speed of the circle under the Earth.
  'continues-escape': (s) => ({ x: -s.width - 12, y: 0 }),
  'continues-thirteenKm': (s) => ({ x: -s.width - 12, y: -s.height / 2 }),
  'shot-car': inRow(0),
  'shot-plane': inRow(1),
  'shot-mach3': inRow(2),
  'shot-mach10': inRow(3),
  'shot-circular': (s) => ({ x: -s.width / 2, y: 4 }),
  'shot-tenKm': (s) => ({ x: -s.width / 2, y: -s.height - 4 }),
  'shot-escape': (s) => ({ x: 2, y: -s.height - 2 }),
  // Above the path, which falls away to the right.
  'shot-thirteenKm': (s) => ({ x: -8, y: -s.height - 6 }),
};

/**
 * Where the labels of the stage go: each at one offset from what it names, for the whole run.
 * @param {ReturnType<typeof sceneLayout>} layout
 * @param {Record<string, Size>} extents The size of the labels, by name; a label whose thing is
 *   not on the stage is left out of the result.
 * @returns {Record<string, Box>}
 */
export function stageLabels(layout, extents) {
  return Object.fromEntries(
    Object.entries(extents)
      .filter(([name]) => Object.hasOwn(layout.anchors, name))
      .map(([name, size]) => {
        const offset = OFFSETS[name](size);
        const at = layout.anchors[name];
        return [name, { x: at.x + offset.x, y: at.y + offset.y, ...size }];
      }),
  );
}

/** @param {CanvasRenderingContext2D} ctx @param {Point[]} points */
function trace(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point[]} points
 * @param {{ colour: string, width: number, dash?: number[], alpha?: number }} style
 */
function line(ctx, points, { colour, width, dash = [], alpha = 1 }) {
  trace(ctx, points);
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

/** @param {CanvasRenderingContext2D} ctx @param {Point[]} points @param {string} colour */
function area(ctx, points, colour) {
  trace(ctx, points);
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
}

/** @param {CanvasRenderingContext2D} ctx @param {Point} at @param {number} radius @param {string | CanvasGradient} fill */
function disc(ctx, at, radius, fill) {
  ctx.beginPath();
  ctx.arc(at.x, at.y, radius, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** @param {CanvasRenderingContext2D} ctx @param {{ x: number, y: number, radius: number }} earth */
function drawEarth(ctx, earth) {
  const { x, y, radius } = earth;
  const shade = ctx.createRadialGradient(
    x - 0.35 * radius,
    y - 0.35 * radius,
    0.1 * radius,
    x,
    y,
    radius,
  );
  shade.addColorStop(0, COLOURS.ocean);
  shade.addColorStop(1, COLOURS.deep);
  disc(ctx, earth, radius, shade);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.clip();
  const rng = createRng(LAND_SEED);
  for (let i = 0; i < LAND_PATCHES; i++) {
    const at = { x: x + rng.range(-0.9, 0.9) * radius, y: y + rng.range(-0.9, 0.9) * radius };
    const size = rng.range(0.08, 0.3) * radius;
    const squash = rng.range(0.5, 1);
    let reach = 1;
    const coast = Array.from({ length: LAND_CORNERS }, (_, k) => {
      const turn = (2 * Math.PI * k) / LAND_CORNERS;
      reach = clamp(reach + rng.range(-0.28, 0.28), 0.45, 1.35);
      return {
        x: at.x + Math.cos(turn) * reach * size,
        y: at.y + Math.sin(turn) * reach * size * squash,
      };
    });
    area(ctx, coast, COLOURS.land);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.strokeStyle = COLOURS.rim;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** @param {CanvasRenderingContext2D} ctx @param {{ muzzle: Point, base: Point }} cannon */
function drawCannon(ctx, { muzzle, base }) {
  const length = muzzle.x - base.x;
  line(ctx, [base, muzzle], { colour: COLOURS.iron, width: Math.max(5, 0.3 * length) });
  const wheel = { x: base.x + 0.35 * length, y: base.y + 0.22 * length };
  disc(ctx, wheel, 0.27 * length, COLOURS.wood);
  disc(ctx, wheel, 0.08 * length, COLOURS.box);
}

/** @param {CanvasRenderingContext2D} ctx @param {NonNullable<ReturnType<typeof closeUpLayout>>} closeUp */
function drawCloseUp(ctx, closeUp) {
  const { box, bar } = closeUp;
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.fillStyle = COLOURS.box;
  ctx.fill();
  ctx.clip();
  const bottom = box.y + box.height;
  // The ground is drawn over the foot of the mountain.
  area(ctx, closeUp.mountain, COLOURS.rock);
  area(
    ctx,
    [...closeUp.ground, { x: box.x + box.width, y: bottom }, { x: box.x, y: bottom }],
    COLOURS.ground,
  );
  line(ctx, closeUp.ground, { colour: COLOURS.rim, width: 1 });
  // The mark of the height of the mountain, on the scale of heights.
  const { height, flat } = closeUp;
  const across = (/** @type {number} */ y) => [
    { x: height.x - 3, y },
    { x: height.x + 3, y },
  ];
  for (const part of [
    [
      { x: height.x, y: height.top },
      { x: height.x, y: height.bottom },
    ],
    across(height.top),
    across(height.bottom),
  ]) {
    line(ctx, part, { colour: COLOURS.bar, width: 1.5 });
  }
  // A flat Earth, faintly: its ground, and where the shot would land on it.
  if (flat) {
    line(ctx, [flat.from, flat.point], { colour: COLOURS.faint, width: 1, dash: [3, 4] });
    const { x, y } = flat.point;
    for (const side of [-1, 1]) {
      line(
        ctx,
        [
          { x: x - 4, y: y - 4 * side },
          { x: x + 4, y: y + 4 * side },
        ],
        { colour: COLOURS.faint, width: 1.5 },
      );
    }
  }
  for (const shot of [...closeUp.shots].sort((a, b) => Number(a.current) - Number(b.current))) {
    const colour = SHOT_COLOURS[shot.preset];
    line(ctx, shot.trail, shotStyle(shot.preset, shot.current));
    const end = shot.full[shot.full.length - 1];
    if (!shot.current) disc(ctx, end, 3, colour);
  }
  drawCannon(ctx, closeUp.cannon);
  if (closeUp.ball) disc(ctx, closeUp.ball, 4, COLOURS.ball);
  const tick = (/** @type {number} */ x) => [
    { x, y: bar.y - 3 },
    { x, y: bar.y + 3 },
  ];
  for (const part of [
    [
      { x: bar.x, y: bar.y },
      { x: bar.x + bar.length, y: bar.y },
    ],
    tick(bar.x),
    tick(bar.x + bar.length),
  ]) {
    line(ctx, part, { colour: COLOURS.bar, width: 1.5 });
  }
  ctx.restore();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.width, box.height);
  ctx.strokeStyle = COLOURS.border;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** The current shot is a broad unbroken line, a kept one thinner and dashed. */
const shotStyle = (
  /** @type {keyof typeof SHOT_COLOURS} */ preset,
  /** @type {boolean} */ current,
) =>
  current
    ? { colour: SHOT_COLOURS[preset], width: 2.5 }
    : { colour: SHOT_COLOURS[preset], width: 1.5, dash: [7, 4], alpha: 0.85 };

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawScene(ctx, state, size, stars) {
  const layout = sceneLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  drawEarth(ctx, layout.earth);
  area(ctx, layout.mountain, COLOURS.rock);
  line(ctx, layout.mountain.slice(0, -1), { colour: COLOURS.rockLine, width: 1 });
  for (const shot of [...layout.shots].sort((a, b) => Number(a.current) - Number(b.current))) {
    line(ctx, shot.trail, shotStyle(shot.preset, shot.current));
    if (shot.beyond && (!shot.current || state.finished)) {
      line(ctx, shot.beyond, { colour: SHOT_COLOURS[shot.preset], width: 1.5, dash: [2, 6] });
    }
  }
  drawCannon(ctx, layout.cannon);
  const current = layout.shots.find((shot) => shot.current);
  disc(ctx, layout.ball, 4.5, COLOURS.ball);
  if (current) {
    ctx.beginPath();
    ctx.arc(layout.ball.x, layout.ball.y, 7, 0, 2 * Math.PI);
    ctx.strokeStyle = SHOT_COLOURS[current.preset];
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (layout.closeUp) drawCloseUp(ctx, layout.closeUp);
}
