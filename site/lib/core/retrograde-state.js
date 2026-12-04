/**
 * State and time progression of SIM-010, the apparent retrograde motion of Mars.
 *
 * Time runs inside the window of a chosen opposition; the clock holds the offset from the start
 * of that window. `computeState` is a pure function of the parameters, and both views are drawn
 * from the one state it returns: the backward motion is marked in both from the same samples.
 * Nothing here reads wall-clock time or touches the page.
 */

import { SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import { geocentricDirection, wrapAngle } from '../physics/geocentric.js';
import { positionAt } from '../physics/planets.js';
import {
  APPARITION_REACH,
  apparition,
  oppositionsBetween,
  unwrappedLongitude,
} from '../physics/retrograde.js';
import { dateOfTime, timeOfDate } from './calendar.js';
import { createClock } from './clock.js';

/** The validity of the orbital elements: no window reaches outside it. */
const VALID_FROM = timeOfDate(1800, 1, 1);
const VALID_TO = timeOfDate(2051, 1, 1);
/** The window of an opposition reaches this many days either side of its date. */
export const WINDOW_DAYS = 100;
const SPAN = 2 * WINDOW_DAYS * DAY;
/** The page starts with the first opposition after this fixed date, never the device's. */
const DEFAULT_AFTER = timeOfDate(2027, 1, 1);
/** The time scales the learner can choose, simulated days per real second. */
export const SPEEDS = /** @type {const} */ ([2, 5, 10, 20]);
export const DEFAULT_SPEED = 10;
/** Kept lines of sight are this far apart in time (SIM-010.6). */
export const LINE_STEP_DAYS = 10;
/** The further planets the sky view shows where they are (SIM-010.11). */
const OTHERS = /** @type {const} */ (['jupiter', 'saturn']);
/** A step of the reduced-motion mode moves at least this far, s. */
const STEP_MARGIN = 1;

/** @typedef {{ year: number, month: number, day: number }} Day */
/** @typedef {{ time: number, earth: number[], mars: number[], longitude: number,
 *   latitude: number }} Sample */
/** @typedef {'station1' | 'opposition' | 'station2'} MarkerKind */
/** @typedef {'ready' | 'before' | 'backward' | 'after' | 'finished'} Phase */
/** What the motion on the sky is called: "station" on the calendar day of a stationary point.
 * @typedef {'direct' | 'retrograde' | 'station'} Motion */

/** @type {{ time: number, date: Day }[] | undefined} */
let found;

/** The oppositions whose window lies inside the validity, computed on first use. */
export function oppositionList() {
  found ??= oppositionsBetween(VALID_FROM + APPARITION_REACH, VALID_TO - APPARITION_REACH).map(
    (time) => ({ time, date: dateOfTime(time) }),
  );
  return found;
}

export function defaultIndex() {
  return oppositionList().findIndex(({ time }) => time > DEFAULT_AFTER);
}

/** @param {number} index */
function oppositionAt(index) {
  const entry = oppositionList()[index];
  if (!entry) throw new RangeError(`no opposition with the index ${index}`);
  return entry;
}

/** @param {number} index Of the list of oppositions. */
export function windowOf(index) {
  const { year, month, day } = oppositionAt(index).date;
  const start = timeOfDate(year, month, day) - WINDOW_DAYS * DAY;
  return { start, end: start + SPAN };
}

/** @type {Map<number, ReturnType<typeof apparition>>} */
const apparitions = new Map();

/** @param {number} index */
export function apparitionOf(index) {
  let result = apparitions.get(index);
  if (!result) {
    result = apparition(oppositionAt(index).time);
    apparitions.set(index, result);
  }
  return result;
}

/**
 * Both planets and the direction of Mars at one instant. The longitude is carried continuously
 * near that of the opposition.
 * @param {number} time
 * @param {number} reference
 * @returns {Sample}
 */
function sampleAt(time, reference) {
  return {
    time,
    earth: positionAt('earth', time),
    mars: positionAt('mars', time),
    longitude: unwrappedLongitude(time, reference),
    latitude: geocentricDirection('mars', time).latitude,
  };
}

/** @param {Day} x @param {Day} y */
const sameDay = (x, y) => x.year === y.year && x.month === y.month && x.day === y.day;

/** @param {number[]} values */
const middle = (values) => (Math.min(...values) + Math.max(...values)) / 2;

/** @type {Map<number, { samples: Sample[], field: { longitude: number, latitude: number } }>} */
const paths = new Map();

/**
 * The whole path of a window: one sample a day, and one at each stationary point and at the
 * opposition, with the centre of the field that holds it.
 * @param {number} index
 */
function pathOf(index) {
  let result = paths.get(index);
  if (result) return result;
  const { start } = windowOf(index);
  const a = apparitionOf(index);
  const times = Array.from({ length: 2 * WINDOW_DAYS + 1 }, (_, i) => start + i * DAY);
  times.push(a.firstStation, a.opposition, a.secondStation);
  times.sort((x, y) => x - y);
  const samples = times.map((time) => sampleAt(time, a.longitude));
  result = {
    samples,
    field: {
      longitude: middle(samples.map((s) => s.longitude)),
      latitude: middle(samples.map((s) => s.latitude)),
    },
  };
  paths.set(index, result);
  return result;
}

/**
 * Everything the page shows.
 * @param {{ index: number, offset: number, lines?: boolean, speedDays?: number,
 *   reducedMotion?: boolean }} input `offset` is the time from the start of the window, s.
 */
export function computeState({
  index,
  offset,
  lines = false,
  speedDays = DEFAULT_SPEED,
  reducedMotion = false,
}) {
  const window = windowOf(index);
  const a = apparitionOf(index);
  const { samples, field } = pathOf(index);
  const within = Math.min(SPAN, Math.max(0, offset));
  const time = window.start + within;
  const now = sampleAt(time, a.longitude);
  const track = [...samples.filter((s) => s.time < time), now];

  const reached = time >= a.firstStation;
  const to = Math.min(time, a.secondStation);
  const backward = reached
    ? {
        from: a.firstStation,
        to,
        track: track.filter((s) => s.time >= a.firstStation && s.time <= to),
      }
    : null;

  const moving = time > a.firstStation && time < a.secondStation;
  /** @type {Phase} */
  let phase = moving ? 'backward' : time < a.opposition ? 'before' : 'after';
  if (within === 0) phase = 'ready';
  if (within === SPAN) phase = 'finished';

  /** @type {[MarkerKind, number][]} */
  const instants = [
    ['station1', a.firstStation],
    ['opposition', a.opposition],
    ['station2', a.secondStation],
  ];
  const markers = instants
    .filter(([, at]) => time >= at)
    .map(([kind, at]) => ({ kind, date: dateOfTime(at), ...sampleAt(at, a.longitude) }));

  const kept = lines ? Math.floor(within / (LINE_STEP_DAYS * DAY)) + 1 : 0;
  const sightLines = Array.from({ length: kept }, (_, i) =>
    sampleAt(window.start + i * LINE_STEP_DAYS * DAY, a.longitude),
  );

  const direction = geocentricDirection('mars', time);
  const dates = {
    opposition: dateOfTime(a.opposition),
    firstStation: dateOfTime(a.firstStation),
    secondStation: dateOfTime(a.secondStation),
  };
  const date = dateOfTime(time);
  const stationary = [dates.firstStation, dates.secondStation].some((d) => sameDay(d, date));
  /** @type {Motion} */
  const motion = stationary ? 'station' : moving ? 'retrograde' : 'direct';
  return {
    index,
    time,
    offset: within,
    date,
    window,
    speedDays,
    linesKept: lines,
    phase,
    motion,
    positions: { earth: now.earth, mars: now.mars },
    distance: direction.distance,
    longitude: direction.longitude,
    latitude: direction.latitude,
    apparition: a,
    dates,
    track,
    backward,
    markers,
    sightLines,
    others: OTHERS.map((name) => {
      const seen = geocentricDirection(name, time);
      const near = a.longitude + wrapAngle(seen.longitude - a.longitude);
      return { name, longitude: near, latitude: seen.latitude };
    }),
    field,
    canStep: reducedMotion && within < SPAN,
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {Parameters<typeof computeState>[0]} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState(parameters, n, fps) {
  const { offset, speedDays = DEFAULT_SPEED } = parameters;
  return computeState({ ...parameters, offset: offset + (n / fps) * speedDays * DAY });
}

/** The clock of this page: the offset inside a window. */
export function createSimulationClock() {
  return createClock({ initialTime: 0, endTime: SPAN, rate: DEFAULT_SPEED * DAY });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  let index = defaultIndex();
  let speedDays = /** @type {number} */ (DEFAULT_SPEED);
  let lines = false;
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  /**
   * Runs several clock operations as one change.
   * @param {() => void} operations
   */
  function change(operations) {
    changing = true;
    operations();
    changing = false;
    emit();
  }

  clock.subscribe(() => {
    if (!changing) emit();
  });

  const getState = () =>
    computeState({ index, offset: clock.time, lines, speedDays, reducedMotion });

  return {
    getState,

    /** @param {number} dt Real seconds, fed by the frame driver. */
    advance(dt) {
      clock.advance(dt);
    },

    /** The learner drags through the window. @param {number} offset */
    scrub(offset) {
      clock.seek(offset);
    },

    /** Starts the window of another opposition. @param {number} next */
    choose(next) {
      oppositionAt(next);
      change(() => {
        index = next;
        clock.reset();
      });
    },

    /** @param {number} days Simulated days per real second, one of `SPEEDS`. */
    setSpeed(days) {
      if (!SPEEDS.some((speed) => speed === days)) {
        throw new RangeError(`speed must be one of ${SPEEDS.join(', ')}, got ${days}`);
      }
      change(() => {
        speedDays = days;
        clock.setRate(days * DAY);
      });
    },

    /** @param {boolean} on */
    setLines(on) {
      change(() => {
        lines = on;
      });
    },

    /** Moves to the next marked instant, or to the end of the window (reduced motion). */
    step() {
      const { window, apparition: a, offset } = getState();
      const stops = [a.firstStation, a.opposition, a.secondStation, window.end];
      const next = stops.map((t) => t - window.start).find((t) => t > offset + STEP_MARGIN);
      if (next !== undefined) clock.seek(next);
    },

    reset() {
      change(() => {
        index = defaultIndex();
        speedDays = DEFAULT_SPEED;
        lines = false;
        clock.setRate(DEFAULT_SPEED * DAY);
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
