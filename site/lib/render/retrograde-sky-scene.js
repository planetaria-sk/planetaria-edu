/**
 * The sky view of SIM-010: a chart of directions as seen from the Earth, ecliptic longitude
 * growing to the left and latitude upwards. Drawing is a pure function of state and size. No
 * text is drawn.
 *
 * The chart is not a photograph: its box is 4:3 and shows a field of fixed size, so the axis of
 * latitude is stretched 3 times against the axis of longitude. Only the centre of the field
 * changes from one opposition to the next.
 */

import { drawJupiter, drawSaturn } from './planet-symbols.js';
import { drawDisc, drawMarker, drawPaths, STYLE } from './retrograde-style.js';
import { drawStars } from './starfield.js';

const RAD = Math.PI / 180;
/** Degrees of longitude and latitude that the chart shows. */
const WIDE = 44;
const HIGH = 11;
export const FIELD = Object.freeze({ longitude: WIDE * RAD, latitude: HIGH * RAD });
/** How much the axis of latitude is stretched against that of longitude, in the box of 4:3. */
export const LATITUDE_STRETCH = (WIDE * 3) / (HIGH * 4);
const TICK_STEP = { longitude: 5, latitude: 2 };
const TICK_LENGTH = 6;
/** Radius of the symbol of Mars and of a marker, logical pixels, on a wide chart. */
const MARS = 5.5;
const MARKER = 6;
/** Radii of the globes of the further planets, logical pixels, on a wide chart. */
const OTHER = { jupiter: 9, saturn: 6 };
const SYMBOL = { jupiter: drawJupiter, saturn: drawSaturn };
/**
 * Where the label of a marked instant stands. The first stationary point is the end of the
 * backward motion at greater longitude, which is the left one.
 */
const MARKER_SIDE = /** @type {const} */ ({
  station1: 'left',
  opposition: 'above',
  station2: 'right',
});
/** Charts narrower than this draw their symbols smaller. */
const NARROW = 400;
const NARROW_SCALE = 0.75;
/** The room the name of the ecliptic needs above its line; without it the name is left out. */
const NAME_ROOM = 24;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number, time: number }} PathPoint */
/** @typedef {ReturnType<typeof import('../core/retrograde-state.js').computeState>} State */
/** @typedef {import('./fixed-label.js').Anchor & { name: string }} Label */

/**
 * @param {{ longitude: number, latitude: number }} centre Of the field, rad.
 * @param {Size} size
 */
export function createSkyProjection(centre, { width, height }) {
  return {
    /** @param {number} longitude rad, continuous near the centre. @param {number} latitude */
    toScreen: (longitude, latitude) => ({
      x: width / 2 - ((longitude - centre.longitude) / FIELD.longitude) * width,
      y: height / 2 - ((latitude - centre.latitude) / FIELD.latitude) * height,
    }),
  };
}

/**
 * The multiples of a step, in degrees, that lie in the field along one axis.
 * @param {number} centre deg
 * @param {number} extent deg
 * @param {number} step deg
 */
function multiples(centre, extent, step) {
  const first = Math.ceil((centre - extent / 2) / step);
  const last = Math.floor((centre + extent / 2) / step);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * step);
}

/**
 * Where everything sits on a chart of a given size, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function skyLayout(state, size) {
  const { toScreen } = createSkyProjection(state.field, size);
  const scale = size.width < NARROW ? NARROW_SCALE : 1;
  const point = (/** @type {State['track'][number]} */ sample) => ({
    ...toScreen(sample.longitude, sample.latitude),
    time: sample.time,
  });
  const path = state.track.map(point);
  const backward = (state.backward?.track ?? []).map(point);
  const from = state.backward?.from ?? Infinity;
  const to = state.backward?.to ?? Infinity;
  const forward = [path.filter((p) => p.time <= from)];
  if (state.time > to) forward.push(path.filter((p) => p.time >= to));

  const last = path[path.length - 1];
  const mars = { x: last.x, y: last.y, radius: MARS * scale };
  const markers = state.markers.map((marker) => ({
    kind: marker.kind,
    date: marker.date,
    ...toScreen(marker.longitude, marker.latitude),
    radius: MARKER * scale,
  }));
  const zero = toScreen(state.field.longitude, 0).y;
  const ecliptic = zero >= 0 && zero <= size.height ? { y: zero } : null;

  // Only a planet whose centre lies in the field is shown.
  const planets = state.others
    .map((other) => ({
      name: other.name,
      ...toScreen(other.longitude, other.latitude),
      radius: OTHER[other.name] * scale,
    }))
    .filter((p) => p.x >= 0 && p.x <= size.width && p.y >= 0 && p.y <= size.height);

  /** @type {Label[]} */
  const labels = [
    { name: 'mars', ...mars, side: 'below' },
    ...planets.map((p) => ({ ...p, side: /** @type {const} */ ('below') })),
    ...markers.map(({ kind, x, y, radius }) => ({
      name: kind,
      x,
      y,
      radius,
      side: MARKER_SIDE[kind],
    })),
  ];
  if (ecliptic && ecliptic.y >= NAME_ROOM) {
    labels.push({ name: 'ecliptic', x: size.width, y: ecliptic.y, radius: 0, side: 'aboveEnd' });
  }

  const centre = { longitude: state.field.longitude / RAD, latitude: state.field.latitude / RAD };
  const ticks = {
    longitude: multiples(centre.longitude, WIDE, TICK_STEP.longitude).map((value) => ({
      value: ((value % 360) + 360) % 360,
      x: toScreen(value * RAD, state.field.latitude).x,
    })),
    latitude: multiples(centre.latitude, HIGH, TICK_STEP.latitude).map((value) => ({
      value,
      y: toScreen(state.field.longitude, value * RAD).y,
    })),
  };
  return { forward, backward, mars, planets, markers, ecliptic, labels, ticks, scale };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {import('./starfield.js').Star[]} stars
 */
export function drawSkyScene(ctx, state, size, stars) {
  const layout = skyLayout(state, size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);
  const { ecliptic, ticks } = layout;
  if (ecliptic) {
    const ends = [0, size.width].map((x) => ({ x, y: ecliptic.y }));
    drawPaths(ctx, [ends], STYLE.ecliptic);
  }
  drawPaths(
    ctx,
    [
      ...ticks.longitude.map(({ x }) => [
        { x, y: size.height },
        { x, y: size.height - TICK_LENGTH },
      ]),
      ...ticks.latitude.map(({ y }) => [
        { x: 0, y },
        { x: TICK_LENGTH, y },
      ]),
    ],
    STYLE.tick,
  );
  for (const planet of layout.planets) SYMBOL[planet.name](ctx, planet, planet.radius);
  drawPaths(ctx, layout.forward, STYLE.forward);
  if (layout.backward.length > 1) drawPaths(ctx, [layout.backward], STYLE.backward);
  for (const marker of layout.markers) drawMarker(ctx, marker.kind, marker, marker.radius);
  drawDisc(ctx, layout.mars, layout.mars.radius, STYLE.mars);
}
