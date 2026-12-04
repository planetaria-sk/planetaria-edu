/**
 * State and time progression of SIM-003, Kepler's second law.
 *
 * `computeState` is a pure function of simulation time and the parameters. A session holds the
 * parameters and drives the injected clock. Nothing here reads wall-clock time or touches the
 * page.
 *
 * The run is one period. It starts a quarter period before perihelion, so that the planet begins
 * outside both sectors; it sweeps sector A (around perihelion) and then sector B (around
 * aphelion). Once both are swept the learner may ask for the comparison, which runs on a clock of
 * its own in real seconds, because the clock of the run may be stopped or finished by then.
 */

import { ASTRONOMICAL_UNIT, SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import { orbitalPlanePosition } from '../physics/kepler.js';
import { equalTimePair, orbitalPeriod, speedAt, sweptSector } from '../physics/sectors.js';
import { createClock } from './clock.js';

/** The orbit shown: 1 au around the Sun. */
export const SEMI_MAJOR_AXIS = ASTRONOMICAL_UNIT;
/** Its period, s. It does not depend on the eccentricity. */
export const PERIOD = orbitalPeriod(SEMI_MAJOR_AXIS);
const START_ANOMALY = -Math.PI / 2;

export const ECCENTRICITY_RANGE = Object.freeze({ min: 0, max: 0.8, step: 0.01 });
export const DEFAULT_ECCENTRICITY = 0.5;
/** The length of each of the two equal times, days. */
export const INTERVAL_RANGE = Object.freeze({ min: 15, max: 90, step: 5 });
export const DEFAULT_INTERVAL = 60;
/** The time scales the learner can choose, simulated days per real second. */
export const TIME_SCALES = Object.freeze([10, 20, 40, 80]);
export const DEFAULT_TIME_SCALE = 20;

/** How long the transformation of the comparison takes, real seconds. */
export const COMPARE_SECONDS = 1.5;

/**
 * @typedef {'ready' | 'outside' | 'sweepingA' | 'between' | 'sweepingB' | 'swept' | 'finished'}
 *   Phase
 * @typedef {{ eccentricity?: number, intervalDays?: number, daysPerSecond?: number }} Parameters
 */

/** @param {Required<Parameters>} parameters */
function assertParameters({ eccentricity, intervalDays, daysPerSecond }) {
  const within = (/** @type {number} */ v, /** @type {{ min: number, max: number }} */ range) =>
    v >= range.min && v <= range.max;
  if (!within(eccentricity, ECCENTRICITY_RANGE)) {
    throw new RangeError(`eccentricity out of range: ${eccentricity}`);
  }
  if (!within(intervalDays, INTERVAL_RANGE)) {
    throw new RangeError(`interval out of range: ${intervalDays}`);
  }
  if (!TIME_SCALES.includes(daysPerSecond)) {
    throw new RangeError(`time scale must be one of ${TIME_SCALES.join(', ')}: ${daysPerSecond}`);
  }
}

/** @param {number} time */
const meanAnomalyAt = (time) => START_ANOMALY + (2 * Math.PI * time) / PERIOD;

/**
 * When the two sectors are swept: each is centred on its apsis, a quarter and three quarters of
 * the way through the run.
 * @param {number} intervalDays
 */
function sweepTimes(intervalDays) {
  const half = (intervalDays * DAY) / 2;
  const around = (/** @type {number} */ centre) => ({ start: centre - half, end: centre + half });
  return { a: around(PERIOD / 4), b: around((3 * PERIOD) / 4) };
}

/**
 * The times a step goes to: start, apsis and end of each sector, and the end of the run.
 * @param {number} intervalDays
 */
export function milestones(intervalDays) {
  const { a, b } = sweepTimes(intervalDays);
  return [a.start, PERIOD / 4, a.end, b.start, (3 * PERIOD) / 4, b.end, PERIOD];
}

/** @type {{ key: string, pair: ReturnType<typeof equalTimePair> } | null} */
let cached = null;

/**
 * The pair of sectors of an orbit and an interval; the last one is kept, because every frame of a
 * run asks for the same.
 * @param {number} eccentricity
 * @param {number} intervalDays
 */
function pairOf(eccentricity, intervalDays) {
  const key = `${eccentricity} ${intervalDays}`;
  if (cached?.key !== key) {
    const pair = equalTimePair({
      semiMajorAxis: SEMI_MAJOR_AXIS,
      eccentricity,
      fraction: (intervalDays * DAY) / PERIOD,
    });
    cached = { key, pair };
  }
  return cached.pair;
}

/**
 * One sector at a time: how much of it has been swept.
 * @param {import('../physics/sectors.js').Sector} sector
 * @param {{ start: number, end: number }} times
 * @param {number} time
 * @param {number} eccentricity
 */
function progressOf(sector, { start, end }, time, eccentricity) {
  const complete = time >= end;
  let swept = complete ? sector.area : 0;
  let sweptPoints = complete ? sector.points : null;
  if (!complete && time > start) {
    const part = sweptSector({
      semiMajorAxis: SEMI_MAJOR_AXIS,
      eccentricity,
      from: sector.from,
      to: sector.from + (sector.to - sector.from) * ((time - start) / (end - start)),
    });
    swept = part.area;
    sweptPoints = part.points;
  }
  return { ...sector, start, end, swept, sweptPoints, complete };
}

/**
 * Everything the page shows, from the time, the parameters and the comparison: whether the
 * learner has asked for it, and how many real seconds ago.
 * @param {Parameters & {
 *   time: number,
 *   reducedMotion?: boolean,
 *   comparison?: { requested: boolean, elapsed: number },
 * }} input
 */
export function computeState({
  time,
  eccentricity = DEFAULT_ECCENTRICITY,
  intervalDays = DEFAULT_INTERVAL,
  daysPerSecond = DEFAULT_TIME_SCALE,
  reducedMotion = false,
  comparison = { requested: false, elapsed: 0 },
}) {
  assertParameters({ eccentricity, intervalDays, daysPerSecond });
  const orbit = { semiMajorAxis: SEMI_MAJOR_AXIS, eccentricity };
  const meanAnomaly = meanAnomalyAt(time);
  const position = orbitalPlanePosition({ ...orbit, meanAnomaly });
  const pair = pairOf(eccentricity, intervalDays);
  const times = sweepTimes(intervalDays);
  const a = progressOf(pair.perihelion, times.a, time, eccentricity);
  const b = progressOf(pair.aphelion, times.b, time, eccentricity);
  const finished = time >= PERIOD;

  /** @type {Phase} */
  let phase = 'swept';
  if (finished) phase = 'finished';
  else if (time <= 0) phase = 'ready';
  else if (time < a.start) phase = 'outside';
  else if (time < a.end) phase = 'sweepingA';
  else if (time < b.start) phase = 'between';
  else if (time < b.end) phase = 'sweepingB';

  // The comparison can be asked for once both sectors are swept; with reduced motion it is
  // complete at once.
  const available = a.complete && b.complete;
  const requested = available && comparison.requested;
  let progress = 0;
  if (requested) {
    progress = reducedMotion ? 1 : Math.min(Math.max(comparison.elapsed / COMPARE_SECONDS, 0), 1);
  }

  return {
    time,
    meanAnomaly,
    eccentricity,
    intervalDays,
    daysPerSecond,
    circle: eccentricity === 0,
    semiMajorAxis: SEMI_MAJOR_AXIS,
    position,
    distance: Math.hypot(position.x, position.y),
    speed: speedAt({ ...orbit, meanAnomaly }),
    phase,
    sectors: { a, b },
    ratio: a.complete && b.complete ? a.swept / b.swept : null,
    comparison: { available, requested, progress },
    finished,
    canStep: reducedMotion && !finished,
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2), playing from
 * `time`. `compareAt` is the second of the video at which the comparison is asked for; it has no
 * effect before both sectors are swept, when there is nothing to ask.
 * @param {Parameters & { time?: number, compareAt?: number }} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState({ time = 0, compareAt, ...parameters }, n, fps) {
  const rate = (parameters.daysPerSecond ?? DEFAULT_TIME_SCALE) * DAY;
  const at = (/** @type {number} */ seconds) => Math.min(time + seconds * rate, PERIOD);
  const seconds = n / fps;
  const requested =
    compareAt !== undefined &&
    seconds >= compareAt &&
    computeState({ ...parameters, time: at(compareAt) }).comparison.available;
  const elapsed = requested ? seconds - /** @type {number} */ (compareAt) : 0;
  return computeState({ ...parameters, time: at(seconds), comparison: { requested, elapsed } });
}

/** The clock of this page: one period, from its start, at the default time scale. */
export function createSimulationClock() {
  return createClock({ initialTime: 0, endTime: PERIOD, rate: DEFAULT_TIME_SCALE * DAY });
}

/** The clock of the comparison: the length of the transformation, in real seconds. */
export function createComparisonClock() {
  return createClock({ endTime: COMPARE_SECONDS, rate: 1 });
}

/**
 * @param {{
 *   clock: import('./clock.js').Clock,
 *   comparisonClock?: import('./clock.js').Clock,
 *   reducedMotion?: boolean,
 * }} options
 */
export function createSession({
  clock,
  comparisonClock = createComparisonClock(),
  reducedMotion = false,
}) {
  const defaults = () => ({
    eccentricity: DEFAULT_ECCENTRICITY,
    intervalDays: DEFAULT_INTERVAL,
    daysPerSecond: DEFAULT_TIME_SCALE,
  });
  let parameters = defaults();
  let asked = false;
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

  /** The comparison goes back to its first state, within the change that is under way. */
  function forget() {
    const within = changing;
    changing = true;
    asked = false;
    comparisonClock.reset();
    changing = within;
  }

  clock.subscribe(() => {
    // Back before the end of a sweep, by whatever way, there is nothing to compare.
    if (asked && clock.time < sweepTimes(parameters.intervalDays).b.end) forget();
    if (!changing) emit();
  });
  comparisonClock.subscribe(() => {
    if (!changing) emit();
  });

  const getState = () =>
    computeState({
      time: clock.time,
      reducedMotion,
      comparison: { requested: asked, elapsed: comparisonClock.time },
      ...parameters,
    });

  /**
   * Takes new parameters, refusing bad ones before anything changes.
   * @param {Parameters} changed
   * @param {() => void} [operations]
   */
  function take(changed, operations = () => {}) {
    const next = { ...parameters, ...changed };
    assertParameters(next);
    change(() => {
      parameters = next;
      operations();
    });
  }

  return {
    getState,

    /** The learner asks for the comparison. Asking again changes nothing. */
    compare() {
      const { available, requested } = getState().comparison;
      if (!available || requested) return;
      change(() => {
        asked = true;
        comparisonClock.reset();
        if (reducedMotion) comparisonClock.seek(COMPARE_SECONDS);
        else comparisonClock.play();
      });
    },

    /** A new orbit: the comparison starts afresh. @param {number} eccentricity */
    setEccentricity(eccentricity) {
      take({ eccentricity }, () => clock.reset());
    },

    /** A new length of the equal times: the comparison starts afresh. @param {number} days */
    setIntervalDays(days) {
      take({ intervalDays: days }, () => clock.reset());
    },

    /** @param {number} days Simulated days per real second, one of `TIME_SCALES`. */
    setTimeScale(days) {
      take({ daysPerSecond: days }, () => clock.setRate(days * DAY));
    },

    /** The learner drags through time. @param {number} time */
    scrub(time) {
      clock.seek(time);
    },

    /** Moves on to the next milestone (reduced motion). */
    step() {
      if (!getState().canStep) return;
      const next = milestones(parameters.intervalDays).find((t) => t > clock.time + 1e-6);
      clock.seek(next ?? PERIOD);
    },

    /** Moves time on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
      comparisonClock.advance(dt);
    },

    reset() {
      change(() => {
        parameters = defaults();
        clock.setRate(DEFAULT_TIME_SCALE * DAY);
        clock.reset();
      });
    },

    /** @param {() => void} listener @returns {() => void} Unsubscribe. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
