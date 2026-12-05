/**
 * State and time progression of SIM-005, planetary transits.
 *
 * `computeState` is a pure function of the chosen system, how far its run has gone and the two
 * switches. The clock runs from 0 to 1 over the run of the chosen system, at the rate that makes
 * the stated number of hours pass in a second. Nothing here reads wall-clock time or touches the
 * page.
 */

import { systemById } from '../physics/transit-systems.js';
import {
  centralDuration,
  depthAt,
  orbitalSpeed,
  reach,
  sceneAt,
  transitSpan,
} from '../physics/transit.js';
import { createClock } from './clock.js';

const HOUR = 3600;

export const DEFAULT_SYSTEM = 'jupiter';
/** Half the time axis of the light curve, hours: one for all options of a group. */
export const AXIS_HOURS = Object.freeze({ solar: 48, real: 30, exo: 3, model: 15 });
/** Hours of the transit that pass in one second of the animation. */
export const HOURS_PER_SECOND = Object.freeze({ solar: 4, real: 2, exo: 0.25, model: 2 });
/** The one depth axis, logarithmic: from 1 ppm to 10 %. */
export const DEPTH_AXIS = Object.freeze({ floor: 1e-6, top: 0.1 });
/** The linear depths of the enlarged view of the Earth with the Moon, up to 100 ppm. */
export const ENLARGED_TOP = 100e-6;
/** The system that has the enlarged view. */
const ENLARGEABLE = 'earth-moon';
/** The room before first and after last contact, in radii of the star. */
export const MARGIN = 0.25;
/** Samples of the light curve between first and last contact. */
const SAMPLES = 600;

/**
 * How far down the depth axis a depth lies, 0 at no dip and 1 at the largest depth of the axis.
 * A logarithm has no zero: no dip, and any dip under the lowest value, lie at 0.
 * @param {number} depth
 */
export function depthLevel(depth) {
  if (!(depth > DEPTH_AXIS.floor)) return 0;
  return Math.log(depth / DEPTH_AXIS.floor) / Math.log(DEPTH_AXIS.top / DEPTH_AXIS.floor);
}

/** @param {string} id */
function speedOf(id) {
  const { semiMajorAxis, period } = systemById(id).orbit;
  return orbitalSpeed(semiMajorAxis, period);
}

/**
 * The run shown: from a little before first contact to a little after last contact, rings counted,
 * so that taking them away moves nothing.
 * @param {string} id
 */
function runOf(id) {
  const system = systemById(id);
  const { ahead, behind } = reach(system);
  const margin = (1 + MARGIN) * system.star.radius;
  const speed = speedOf(id);
  return { start: -(margin + ahead) / speed, end: (margin + behind) / speed };
}

/** @param {string} id Clock units, parts of the run, per real second. */
function rateOf(id) {
  const { start, end } = runOf(id);
  return (HOURS_PER_SECOND[group(id)] * HOUR) / (end - start);
}

/** @param {string} id @returns {keyof typeof AXIS_HOURS} */
const group = (id) => /** @type {keyof typeof AXIS_HOURS} */ (systemById(id).group);

/** @type {Map<string, { times: readonly number[], depths: readonly number[], max: number }>} */
const curves = new Map();

/**
 * The light curve across the whole axis: the contacts, the middle, and many moments between the
 * first and the last contact. Each is computed from the overlap; kept, since every frame asks.
 * @param {string} id
 * @param {boolean} rings
 */
function curveOf(id, rings) {
  const key = `${id} ${rings}`;
  let curve = curves.get(key);
  if (!curve) {
    const system = systemById(id);
    const half = AXIS_HOURS[group(id)] * HOUR;
    const { first, last } = transitSpan(system, { rings });
    const middle = system.moon ? -system.moon.offset / speedOf(id) / 2 : 0;
    const between = Array.from(
      { length: SAMPLES + 1 },
      (_, i) => first + ((last - first) * i) / SAMPLES,
    );
    const times = [...new Set([-half, ...between, 0, middle, half])].sort((a, b) => a - b);
    const depths = times.map((time) => depthAt(system, time, { rings }));
    curve = Object.freeze({
      times: Object.freeze(times),
      depths: Object.freeze(depths),
      max: Math.max(...depths),
    });
    curves.set(key, curve);
  }
  return curve;
}

/** Digits after the point of a depth in percent: three significant figures for other stars. */
const PERCENT_DIGITS = Object.freeze({ 'hd-209458-b': 2, 'gj-1214-b': 2, 'toi-1075-b': 3 });

/**
 * @typedef {object} Input
 * @property {string} [system]
 * @property {number} [progress] How far the run has gone, 0 to 1.
 * @property {boolean} [rings] Whether the rings are there, where the system has them.
 * @property {boolean} [enlarged] Whether the enlarged view of the curve is asked for.
 * @property {boolean} [reducedMotion]
 */

/** Everything the page shows. @param {Input} input */
export function computeState({
  system: id = DEFAULT_SYSTEM,
  progress = 0,
  rings = true,
  enlarged = false,
  reducedMotion = false,
}) {
  const system = systemById(id);
  if (!(progress >= 0 && progress <= 1)) {
    throw new RangeError(`progress must lie in 0 to 1, got ${progress}`);
  }
  const canRing = Boolean(system.ring);
  const withRings = canRing && rings;
  const canEnlarge = id === ENLARGEABLE;
  const run = runOf(id);
  const time = run.start + progress * (run.end - run.start);
  const depth = depthAt(system, time, { rings: withRings });
  const curve = curveOf(id, withRings);
  const speed = speedOf(id);
  const span = transitSpan(system, { rings: withRings });
  const finished = progress >= 1;

  /** @type {'ready' | 'before' | 'transit' | 'after' | 'finished'} */
  let phase = 'transit';
  if (finished) phase = 'finished';
  else if (progress === 0) phase = 'ready';
  else if (time < span.first) phase = 'before';
  else if (time > span.last) phase = 'after';

  return {
    system: id,
    group: group(id),
    illustrative: Boolean(system.illustrative),
    progress,
    time,
    run,
    axisHours: AXIS_HOURS[group(id)],
    hoursPerSecond: HOURS_PER_SECOND[group(id)],
    canRing,
    rings: withRings,
    canEnlarge,
    enlarged: canEnlarge && enlarged,
    starRadius: system.star.radius,
    planetRadius: system.planet.radius,
    ratio: system.planet.radius / system.star.radius,
    speed,
    duration: centralDuration(system.star.radius, speed),
    scene: sceneAt(system, time, { rings: withRings }),
    depth,
    brightness: 1 - depth,
    maxDepth: curve.max,
    curve,
    percentDigits: PERCENT_DIGITS[/** @type {keyof typeof PERCENT_DIGITS} */ (id)] ?? 4,
    phase,
    finished,
    canStep: reducedMotion && !finished,
  };
}

/**
 * The places a step goes to, as parts of the run: where the planet and the moon touch the edge of
 * the star from outside and from inside, where the outer ring does if the rings are there, where
 * the planet passes the middle, and the end.
 * @param {string} id
 * @param {{ rings?: boolean }} [options]
 */
export function milestones(id, { rings = true } = {}) {
  const system = systemById(id);
  const run = runOf(id);
  const speed = speedOf(id);
  const star = system.star.radius;
  const bodies = [{ offset: 0, radius: system.planet.radius }];
  if (system.moon) bodies.push(system.moon);
  if (system.ring && rings) {
    bodies.push({ offset: 0, radius: Math.max(...system.ring.bands.map((b) => b.outer)) });
  }
  const times = [
    0,
    ...bodies.flatMap(({ offset, radius }) =>
      [-star - radius, -star + radius, star - radius, star + radius].map(
        (x) => (x - offset) / speed,
      ),
    ),
  ];
  const parts = times.map((time) => (time - run.start) / (run.end - run.start));
  return [...new Set([...parts, 1])].sort((a, b) => a - b);
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {Input} parameters
 * @param {number} n
 * @param {number} fps
 */
export function frameState({ system = DEFAULT_SYSTEM, progress = 0, ...rest }, n, fps) {
  const moved = Math.min(progress + (n / fps) * rateOf(system), 1);
  return computeState({ ...rest, system, progress: moved });
}

/** The clock of this page: one run, from its start, at the speed of the default system. */
export function createSimulationClock() {
  return createClock({ endTime: 1, rate: rateOf(DEFAULT_SYSTEM) });
}

/** @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options */
export function createSession({ clock, reducedMotion = false }) {
  const defaults = () => ({ system: DEFAULT_SYSTEM, rings: true, enlarged: false });
  let parameters = defaults();
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  clock.subscribe(() => {
    if (!changing) emit();
  });

  /**
   * Takes new parameters and runs the operations on the clock as one change.
   * @param {Partial<ReturnType<typeof defaults>>} changed
   * @param {() => void} [operations]
   */
  function take(changed, operations = () => {}) {
    parameters = { ...parameters, ...changed };
    changing = true;
    operations();
    changing = false;
    emit();
  }

  const getState = () => computeState({ ...parameters, progress: clock.time, reducedMotion });

  /** @param {string} id */
  const restart = (id) => () => {
    clock.setRate(rateOf(id));
    clock.reset();
  };

  /** @param {number} progress */
  const scrub = (progress) => clock.seek(progress);

  return {
    getState,

    /** Another system: its run starts afresh, with its rings and without the enlarged view. */
    select(/** @type {string} */ id) {
      systemById(id);
      take({ ...defaults(), system: id }, restart(id));
    },

    setRings(/** @type {boolean} */ rings) {
      take({ rings });
    },

    setEnlarged(/** @type {boolean} */ enlarged) {
      take({ enlarged });
    },

    scrub,

    /** The learner drags the planet to `x`, metres from the middle of the star. */
    dragTo(/** @type {number} */ x) {
      const { run, speed } = getState();
      scrub(Math.min(Math.max((x / speed - run.start) / (run.end - run.start), 0), 1));
    },

    /** Moves on to the next milestone (reduced motion). */
    step() {
      if (!getState().canStep) return;
      const next = milestones(parameters.system, parameters).find((p) => p > clock.time + 1e-9);
      clock.seek(next ?? 1);
    },

    /** Moves time on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
    },

    reset() {
      take(defaults(), restart(DEFAULT_SYSTEM));
    },

    /** @param {() => void} listener @returns {() => void} Unsubscribe. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
