/**
 * State and time progression of SIM-004, Newton's cannon.
 *
 * `computeState` is a pure function of simulation time, the chosen speed and the shots fired
 * before. A session holds those and drives the injected clock. Nothing here reads wall-clock time
 * or touches the page.
 *
 * Every speed is a preset (SIM-004.7). A run goes from the launch to the end of what there is to
 * see: the impact, one revolution, or on an open path the angle `OPEN_END_ANGLE`, or less where
 * it is by then as far out as the escape path at that angle. Short falls and orbits have a time
 * scale of their own, which the page states.
 */

import { EARTH_GM, EARTH_MEAN_RADIUS, SEA_LEVEL_SPEED_OF_SOUND } from '../physics/constants.js';
import {
  circularSpeed,
  escapeSpeed,
  flatFall,
  launchPath,
  limitAngle,
  radiusAt,
  stateAtTime,
  timeAtAngle,
} from '../physics/horizontal-launch.js';
import { createClock } from './clock.js';

/**
 * The height of the launch point above the mean radius, m: a round value, the height of a high
 * mountain and small against the radius of the Earth.
 */
export const LAUNCH_ALTITUDE = 2000;
export const LAUNCH_RADIUS = EARTH_MEAN_RADIUS + LAUNCH_ALTITUDE;
/** At the launch point, m/s. */
export const CIRCULAR_SPEED = circularSpeed(EARTH_GM, LAUNCH_RADIUS);
export const ESCAPE_SPEED = escapeSpeed(EARTH_GM, LAUNCH_RADIUS);

const METRES_PER_SECOND_OF_KMH = 1 / 3.6;

/** The speeds the learner may choose, m/s, in the order of the requirement. */
const SPEEDS = Object.freeze({
  car: 120 * METRES_PER_SECOND_OF_KMH,
  plane: 900 * METRES_PER_SECOND_OF_KMH,
  mach3: 3 * SEA_LEVEL_SPEED_OF_SOUND,
  mach10: 10 * SEA_LEVEL_SPEED_OF_SOUND,
  circular: CIRCULAR_SPEED,
  tenKm: 10000,
  escape: ESCAPE_SPEED,
  thirteenKm: 13000,
});

/** @typedef {keyof typeof SPEEDS} Preset */

export const PRESET_IDS = Object.freeze(/** @type {Preset[]} */ (Object.keys(SPEEDS)));
export const DEFAULT_PRESET = /** @type {Preset} */ ('car');

/** Simulated seconds per real second: a fall to the ground, and everything longer. */
export const FALL_TIME_SCALE = 5;
export const ORBIT_TIME_SCALE = 600;

/** How far round the Earth the run of an open path goes at most, rad (115 degrees). */
export const OPEN_END_ANGLE = (23 * Math.PI) / 36;
/** How far from the centre the escape path, a parabola, is at that angle, m. */
const OPEN_END_RADIUS = (2 * LAUNCH_RADIUS) / (1 + Math.cos(OPEN_END_ANGLE));
/** How far beyond that angle the rest of an open path is drawn, rad. */
const BEYOND = Math.PI / 9;
/** A path stays this share short of the angle it never reaches. */
const SHORT_OF_LIMIT = 0.97;
const POINTS = 240;
/** The shares of a run a step goes to (reduced motion). */
const STEPS = [0.25, 0.5, 0.75, 1];

/** @param {string} preset @returns {number} m/s */
export function speedOf(preset) {
  if (!Object.hasOwn(SPEEDS, preset)) throw new RangeError(`unknown speed preset "${preset}"`);
  return SPEEDS[/** @type {Preset} */ (preset)];
}

/**
 * @typedef {{ angle: number, radius: number }} PathPoint Angle from the launch, rad; distance
 *   from the centre of the Earth, m.
 */

/**
 * @param {import('../physics/horizontal-launch.js').Path} path
 * @param {number} from rad
 * @param {number} to rad
 * @param {number} segments
 * @returns {PathPoint[]}
 */
const sample = (path, from, to, segments) =>
  Array.from({ length: segments + 1 }, (_, i) => {
    const angle = i === segments ? to : from + ((to - from) * i) / segments;
    return { angle, radius: radiusAt(path, angle) };
  });

/** The angle at which a hyperbola is `radius` from the centre, rad: its own equation solved. */
const angleOfRadius = (
  /** @type {import('../physics/horizontal-launch.js').Path} */ { k, radius: from },
  /** @type {number} */ radius,
) => Math.acos(((from * k) / radius - 1) / (k - 1));

/**
 * A path as a run and as a line: how far round it goes, how long that takes, its points, and on an
 * open path the points beyond the end of the run.
 * @param {import('../physics/horizontal-launch.js').Path} path
 */
export function shotOf(path) {
  const { impact, period, kind } = path;
  const reach = SHORT_OF_LIMIT * limitAngle(path);
  // A faster path than the escape path is as far out sooner.
  const farOut = path.k > 2 ? angleOfRadius(path, OPEN_END_RADIUS) : OPEN_END_ANGLE;
  let endAngle = Math.min(OPEN_END_ANGLE, farOut, reach - BEYOND / 4);
  if (impact) endAngle = impact.angle;
  else if (period) endAngle = 2 * Math.PI;
  let duration = timeAtAngle(path, endAngle);
  if (impact) duration = impact.time;
  else if (period) duration = period;
  const open = !impact && !period;
  return {
    path,
    kind,
    endAngle,
    duration,
    timeScale: impact ? FALL_TIME_SCALE : ORBIT_TIME_SCALE,
    points: sample(path, 0, endAngle, POINTS),
    beyond: open ? sample(path, endAngle, Math.min(endAngle + BEYOND, reach), POINTS / 4) : null,
  };
}

const runs = new Map(
  PRESET_IDS.map((preset) => [
    preset,
    shotOf(
      launchPath({
        radius: LAUNCH_RADIUS,
        speed: speedOf(preset),
        mu: EARTH_GM,
        surfaceRadius: EARTH_MEAN_RADIUS,
      }),
    ),
  ]),
);

/** @param {string} preset */
export function runOf(preset) {
  speedOf(preset);
  return /** @type {ReturnType<typeof shotOf>} */ (runs.get(/** @type {Preset} */ (preset)));
}

/**
 * How long and how far a shot that lands falls: over the round Earth, the distance measured along
 * the ground, and for comparison over a flat one. Nothing for a shot that does not land.
 * @param {string} preset
 */
export function fallOf(preset) {
  const { path } = runOf(preset);
  if (!path.impact) return null;
  return {
    round: { time: path.impact.time, distance: path.impact.angle * EARTH_MEAN_RADIUS },
    flat: flatFall({
      height: LAUNCH_ALTITUDE,
      speed: path.speed,
      mu: EARTH_GM,
      surfaceRadius: EARTH_MEAN_RADIUS,
    }),
  };
}

/** The presets of a list, each once, in the order of the requirement. */
const inOrder = (/** @type {Iterable<string>} */ presets) => {
  const named = new Set(presets);
  return PRESET_IDS.filter((preset) => named.has(preset));
};

/**
 * Everything the page shows.
 * @param {{
 *   preset?: string,
 *   time?: number,
 *   fired?: Iterable<string>,
 *   reducedMotion?: boolean,
 * }} input `fired` are the shots fired so far; the current one counts as fired once time has run.
 */
export function computeState({
  preset = DEFAULT_PRESET,
  time = 0,
  fired = [],
  reducedMotion = false,
}) {
  const run = runOf(preset);
  const now = Math.min(Math.max(time, 0), run.duration);
  const ball = stateAtTime(run.path, now);
  const launched = now > 0;
  const finished = now >= run.duration;
  const kept = inOrder(launched ? [...fired, preset] : fired);
  const shots = inOrder([...kept, preset]).map((id) => {
    const shot = runOf(id);
    const current = id === preset;
    let trail = shot.points;
    if (current && !finished) {
      trail = [
        ...shot.points.filter((point) => point.angle < ball.angle),
        { angle: ball.angle, radius: ball.radius },
      ];
      if (!launched) trail = [shot.points[0]];
    }
    return { ...shot, preset: id, speed: speedOf(id), current, trail };
  });
  return {
    preset: /** @type {Preset} */ (preset),
    speed: speedOf(preset),
    kind: run.kind,
    path: run.path,
    time: now,
    duration: run.duration,
    timeScale: run.timeScale,
    ball,
    launched,
    finished,
    fired: kept,
    shots,
    canStep: reducedMotion && !finished,
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2), playing from
 * `time`.
 * @param {{ preset?: string, time?: number, fired?: string[] }} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState({ preset = DEFAULT_PRESET, time = 0, fired = [] }, n, fps) {
  return computeState({ preset, fired, time: time + (n / fps) * runOf(preset).timeScale });
}

/** The clock of this page: the run of the first speed. */
export function createSimulationClock() {
  const { duration, timeScale } = runOf(DEFAULT_PRESET);
  return createClock({ initialTime: 0, endTime: duration, rate: timeScale });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  let preset = DEFAULT_PRESET;
  /** @type {Set<string>} */
  const fired = new Set();
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  /**
   * Runs several operations as one change: subscribers are told once.
   * @param {() => void} operations
   */
  function change(operations) {
    changing = true;
    operations();
    changing = false;
    emit();
  }

  clock.subscribe(() => {
    if (changing) return;
    if (clock.time > 0) fired.add(preset);
    emit();
  });

  /** Back to the cannon, with the run of the chosen speed. */
  function load() {
    const { duration, timeScale } = runOf(preset);
    clock.reset();
    clock.setEndTime(duration);
    clock.setRate(timeScale);
  }

  const getState = () => computeState({ preset, time: clock.time, fired, reducedMotion });

  return {
    getState,

    /** Loads the cannon with another speed; the shots fired stay. @param {string} next */
    choose(next) {
      speedOf(next);
      if (next === preset) return;
      change(() => {
        preset = /** @type {Preset} */ (next);
        load();
      });
    },

    /** Takes every shot off the stage. */
    clearShots() {
      change(() => {
        fired.clear();
        load();
      });
    },

    /** The learner drags through time. @param {number} time */
    scrub(time) {
      clock.seek(time);
    },

    /** Moves on to the next quarter of the run (reduced motion). */
    step() {
      if (!getState().canStep) return;
      const { duration } = runOf(preset);
      const next = STEPS.map((share) => share * duration).find((t) => t > clock.time + 1e-6);
      clock.seek(next ?? duration);
    },

    /** Moves time on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
    },

    reset() {
      change(() => {
        preset = DEFAULT_PRESET;
        fired.clear();
        load();
      });
    },

    /** @param {() => void} listener @returns {() => void} Unsubscribe. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
