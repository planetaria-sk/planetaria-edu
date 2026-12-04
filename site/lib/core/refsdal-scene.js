/**
 * The scene of the Supernova Refsdal ILLUSTRATION (SIM-006). Nothing here is a model of the
 * lens: every position, path and arrival is part of a drawing (scientific standard, section 1,
 * rule 5), and no number of this module is shown to a learner.
 *
 * Side view. Five pulses leave the supernova together and move along five drawn paths at one
 * drawn speed. Inside a shaded zone around the cluster a pulse is slowed, more the closer it
 * comes to the cluster: it covers the way at COMMON_SPEED / (1 + SLOWING * w^2), where
 * w = 1 - (distance / zone radius)^2. Outside the zone it moves at COMMON_SPEED. An arrival is
 * therefore made of the drawn length of a path and the drawn slowing on it, and nothing else.
 * The two outermost paths never enter the zone. That is deliberate: such a path shows one cause
 * of delay, its length, and the others show the slowing.
 *
 * Coordinates are drawing units of a view that is 1 wide and 0.75 high, x to the right and y
 * down. Time is the progress of the animation, from 0 to 1; it has no unit of real time.
 */

import { createClock } from './clock.js';

/** @typedef {{ x: number, y: number }} Point */
/** @typedef {'a' | 'b' | 'c' | 'd' | 'e'} PathId */

export const VIEW = Object.freeze({ width: 1, height: 0.75 });

const SOURCE = Object.freeze({ x: 0.113, y: 0.39 });
const EARTH = Object.freeze({ x: 0.887, y: 0.39 });
const CLUSTER = Object.freeze({ x: 0.5, y: 0.4575, radius: 0.108, core: 0.027 });
const ZONE = Object.freeze({ x: CLUSTER.x, y: CLUSTER.y, radius: 0.2025 });

export const LEFT = Object.freeze({
  source: SOURCE,
  earth: EARTH,
  cluster: CLUSTER,
  galaxy: Object.freeze({ x: 0.5, y: 0.2145, radius: 0.0315 }),
  zone: ZONE,
});

/** Half the width of the stretch over which a path bends, around the middle of the view. */
const BEND_HALF_WIDTH = 0.09;
/** How strongly a pulse is slowed at the very centre of the zone. */
const SLOWING = 7;
/** The progress at which the last pulse arrives; it fixes the common speed. */
const LAST_ARRIVAL = 0.88;

/** Where each path passes the middle of the view. */
const PASSES = /** @type {const} */ ([
  ['a', 0.057],
  ['b', 0.1515],
  ['c', 0.273],
  ['d', 0.3225],
  ['e', 0.5295],
]);

const STRAIGHT_STEPS = 200;
const BEND_STEPS = 600;

/**
 * @param {Point} a
 * @param {Point} b
 * @param {number} u
 */
const between = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
/**
 * @param {Point} a
 * @param {Point} b
 */
const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * How much longer a pulse takes for a piece of way at a place: 1 outside the zone.
 * @param {Point} point
 */
function slowness(point) {
  const r = distance(point, ZONE) / ZONE.radius;
  return r < 1 ? 1 + SLOWING * (1 - r * r) ** 2 : 1;
}

/**
 * A straight line from the supernova, a quadratic bend at the cluster and a straight line to the
 * Earth. The control point of the bend lies on both straight lines, so the path has no kink.
 * @param {number} pass Height at which the path passes the middle of the view.
 */
function course(pass) {
  const x = (SOURCE.x + EARTH.x) / 2;
  const k = (0.5 * BEND_HALF_WIDTH) / (x - SOURCE.x);
  const control = { x, y: (pass - k * SOURCE.y) / (1 - k) };
  const from = between(SOURCE, control, (x - BEND_HALF_WIDTH - SOURCE.x) / (x - SOURCE.x));
  const to = between(control, EARTH, BEND_HALF_WIDTH / (EARTH.x - x));
  /** @type {Point[]} */
  const points = [];
  for (let i = 0; i < STRAIGHT_STEPS; i++) points.push(between(SOURCE, from, i / STRAIGHT_STEPS));
  for (let i = 0; i < BEND_STEPS; i++) {
    const u = i / BEND_STEPS;
    points.push(between(between(from, control, u), between(control, to, u), u));
  }
  for (let i = 0; i <= STRAIGHT_STEPS; i++) points.push(between(to, EARTH, i / STRAIGHT_STEPS));
  return { bend: Object.freeze({ from, control, to }), points };
}

/** @param {number} pass */
function measure(pass) {
  const { bend, points } = course(pass);
  let length = 0;
  let closest = Infinity;
  /** The way of a pulse in "delayed length": length weighted by the slowing, up to each point. */
  const delayed = [0];
  for (let i = 1; i < points.length; i++) {
    // A piece of way is slowed only if all of it lies inside the zone, so that outside the zone
    // a pulse moves at exactly the common speed.
    const inside = [points[i - 1], points[i]].every((p) => distance(p, ZONE) < ZONE.radius);
    const middle = between(points[i - 1], points[i], 0.5);
    const piece = distance(points[i - 1], points[i]);
    length += piece;
    closest = Math.min(closest, distance(points[i], ZONE));
    delayed.push(delayed[i - 1] + piece * (inside ? slowness(middle) : 1));
  }
  return { bend, points, length, closest, delayed };
}

const measured = PASSES.map(([id, pass]) => ({ id, ...measure(pass) }));
const lastWay = Math.max(...measured.map((p) => p.delayed[p.delayed.length - 1]));

/** The one drawn speed of every pulse, in drawing units per whole animation. */
export const COMMON_SPEED = lastWay / LAST_ARRIVAL;

/**
 * @typedef {object} Path
 * @property {PathId} id
 * @property {{ from: Point, control: Point, to: Point }} bend
 * @property {Point[]} points
 * @property {number} length
 * @property {number} closest Smallest distance to the centre of the zone.
 * @property {number[]} delayed
 * @property {number} arrival Progress at which the pulse reaches the Earth.
 */

/** @type {readonly Path[]} */
export const PATHS = measured.map((p) => ({
  ...p,
  arrival: p.delayed[p.delayed.length - 1] / COMMON_SPEED,
}));

/** The paths in the order in which their light arrives. */
export const ARRIVAL_ORDER = Object.freeze(
  [...PATHS].sort((a, b) => a.arrival - b.arrival).map((p) => p.id),
);

/** An image appears at `from` of its brightness and is complete after `length` of progress. */
export const FADE = Object.freeze({ from: 0.3, length: 0.025 });
/** How long the fourth image stays "just appeared" before the wait for the fifth begins. */
const FOURTH_HOLD = 0.04;

/** Real seconds of one run of the animation. Never shown: it is no time scale. */
export const DURATION_SECONDS = 20;

/** The schematic of the telescope view. The cross and the fifth image are placed by hand. */
export const RIGHT = Object.freeze({
  clusterLight: Object.freeze({ x: 0.52, y: 0.165, radius: 0.22 }),
  lens: Object.freeze({ x: 0.665, y: 0.525, radius: 0.045 }),
  /** Three images of the one host galaxy, drawn as arcs. */
  hosts: Object.freeze([
    { id: 'cross', x: 0.665, y: 0.525, radius: 0.13, angle: -0.5 },
    { id: 'second', x: 0.36, y: 0.35, radius: 0.1, angle: 0.7 },
    { id: 'third', x: 0.84, y: 0.2, radius: 0.07, angle: 2.2 },
  ]),
  /** A few galaxies of the cluster. */
  galaxies: Object.freeze([
    { x: 0.52, y: 0.165, radius: 0.05, tilt: -0.6 },
    { x: 0.16, y: 0.16, radius: 0.022, tilt: 0.9 },
    { x: 0.2, y: 0.61, radius: 0.026, tilt: 0.3 },
    { x: 0.4, y: 0.66, radius: 0.016, tilt: -1.1 },
    { x: 0.9, y: 0.62, radius: 0.02, tilt: 1.3 },
    { x: 0.68, y: 0.12, radius: 0.015, tilt: 0.1 },
  ]),
  images: Object.freeze([
    { id: 'a', x: 0.745, y: 0.535, host: 'cross' },
    { id: 'b', x: 0.585, y: 0.515, host: 'cross' },
    { id: 'c', x: 0.665, y: 0.448, host: 'cross' },
    { id: 'd', x: 0.65, y: 0.605, host: 'cross' },
    { id: 'e', x: 0.34, y: 0.325, host: 'second' },
  ]),
});

export const PHASES = Object.freeze(
  /** @type {const} */ ([
    'ready',
    'travelling',
    'first',
    'second',
    'third',
    'fourth',
    'waiting',
    'fifth',
    'finished',
  ]),
);

const arrivals = ARRIVAL_ORDER.map(
  (id) => /** @type {Path} */ (PATHS.find((p) => p.id === id)).arrival,
);

/** The moments of the stepped mode: the start, each arrival with its image complete, the end. */
export const STEPS = Object.freeze([0, ...arrivals.map((t) => t + FADE.length), 1]);

/** @param {number} progress */
export const nextStep = (progress) => STEPS.find((step) => step > progress) ?? 1;

/** @param {number} progress */
function phaseAt(progress) {
  if (progress === 0) return 'ready';
  if (progress === 1) return 'finished';
  const count = arrivals.filter((t) => progress >= t).length;
  if (count === 4 && progress >= arrivals[3] + FOURTH_HOLD) return 'waiting';
  return /** @type {const} */ (['travelling', 'first', 'second', 'third', 'fourth', 'fifth'])[
    count
  ];
}

/**
 * Where a pulse is: the point of its path that it has reached.
 * @param {Path} path
 * @param {number} progress Before the arrival of the pulse.
 * @returns {Point}
 */
function pulseAt({ points, delayed }, progress) {
  const way = progress * COMMON_SPEED;
  let low = 0;
  let high = delayed.length - 1;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (delayed[middle] <= way) low = middle;
    else high = middle;
  }
  return between(points[low], points[high], (way - delayed[low]) / (delayed[high] - delayed[low]));
}

/**
 * @typedef {object} SceneState
 * @property {number} progress
 * @property {typeof PHASES[number]} phase
 * @property {{ id: PathId, pulse: Point | null, arrived: boolean }[]} paths
 * @property {{ id: PathId, visible: boolean, fade: number }[]} images
 */

/**
 * The state of both views at a moment of the animation. A pure function of the progress.
 * @param {number} progress From 0 to 1.
 * @returns {SceneState}
 */
export function sceneState(progress) {
  if (!(progress >= 0 && progress <= 1)) {
    throw new RangeError(`progress must lie from 0 to 1, got ${progress}`);
  }
  return {
    progress,
    phase: phaseAt(progress),
    paths: PATHS.map((path) => {
      const arrived = progress >= path.arrival;
      return { id: path.id, pulse: arrived ? null : pulseAt(path, progress), arrived };
    }),
    images: PATHS.map(({ id, arrival }) => {
      const visible = progress >= arrival;
      const share = Math.min((progress - arrival) / FADE.length, 1);
      return { id, visible, fade: visible ? FADE.from + (1 - FADE.from) * share : 0 };
    }),
  };
}

/** The clock of the animation: its time is the progress. */
export const createSceneClock = () => createClock({ endTime: 1, rate: 1 / DURATION_SECONDS });

/** @param {{ clock: import('./clock.js').Clock }} options */
export function createSession({ clock }) {
  return {
    getState: () => sceneState(clock.time),
    /** @param {() => void} listener */
    subscribe: (listener) => clock.subscribe(() => listener()),
    reset: () => clock.reset(),
    /** The stepped mode: on to the next arrival. */
    step: () => clock.seek(nextStep(clock.time)),
  };
}

/**
 * The state of video frame n, independently of any live clock.
 * @param {{ progress?: number }} parameters Where the sequence starts.
 * @param {number} n
 * @param {number} fps
 */
export function frameState({ progress = 0 }, n, fps) {
  const clock = createSceneClock();
  return sceneState(Math.min(progress + clock.timeOfFrame(n, fps), 1));
}
