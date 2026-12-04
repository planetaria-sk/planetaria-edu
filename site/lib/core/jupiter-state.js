/**
 * State and time progression of SIM-011, Jupiter's four large moons.
 *
 * The dates have two parts: Galileo's nights of January 1610, and 2000 to 2050. Time runs
 * inside a window of consecutive nights; the clock holds the offset from the first of them.
 * `computeState` is a pure function of the parameters, and every view is drawn from the one
 * state it returns. Nothing here reads wall-clock time or touches the page.
 */

import { SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import { jupiterSystemAt } from '../physics/jupiter-moons.js';
import { dateOfTime, timeOfDate } from './calendar.js';
import { createClock } from './clock.js';

const HOUR = 3600;

/** The hour of every night of the notebook, UT. */
export const NIGHT_HOUR = 17;
/** The first part: 7 to 15 January 1610. */
export const GALILEO_NIGHTS = 9;
/** The nights of those on which Galileo writes that the sky was covered. */
const CLOUDED = [9, 14];
/** The second part: the window of a chosen date has this many nights. */
export const MODERN_NIGHTS = 30;
const MODERN_FIRST = { year: 2000, month: 1, day: 1 };
const MODERN_LAST = { year: 2050, month: 12, day: 31 };
/** The night the second part opens on: fixed, never the date of the device. */
export const MODERN_DEFAULT = { year: 2027, month: 1, day: 1 };
/** The places of the notebook. */
export const NOTEBOOK_ROWS = 9;
/** The time scales the learner can choose, hours of simulated time per real second. */
export const SPEEDS = /** @type {const} */ ([2, 6, 12, 24]);
export const DEFAULT_SPEED = 6;
/** With reduced motion the picture goes on by one night in this many real seconds. */
const STEP_SECONDS = 1;
/** An offset this close below a night counts as that night, s. */
const SLACK = 1e-3;

/** @typedef {'galileo' | 'modern'} Part */
/** @typedef {{ year: number, month: number, day: number }} Day */
/** @typedef {ReturnType<typeof jupiterSystemAt>['moons']} Moons */
/** @typedef {{ date: Day, current: boolean, moons: Moons }} Row */

/** @param {Day} date */
const nightOf = ({ year, month, day }) => timeOfDate(year, month, day) + NIGHT_HOUR * HOUR;

/** @param {number} year @param {number} month 1 to 12 */
export function daysInMonth(year, month) {
  const next = month === 12 ? timeOfDate(year + 1, 1, 1) : timeOfDate(year, month + 1, 1);
  return Math.round((next - timeOfDate(year, month, 1)) / DAY);
}

const GALILEO_START = nightOf({ year: 1610, month: 1, day: 7 });

/**
 * The window of 30 nights in which a chosen date of the second part stands, and the number of
 * its night in that window. A date outside 2000 to 2050 is taken as the nearest one inside.
 * @param {Day} date
 */
export function modernWindow(date) {
  const first = nightOf(MODERN_FIRST);
  const last = nightOf(MODERN_LAST);
  const chosen = Math.min(last, Math.max(first, nightOf(date)));
  const start = Math.min(chosen, last - (MODERN_NIGHTS - 1) * DAY);
  return { start, night: Math.round((chosen - start) / DAY) };
}

/**
 * @param {Part} part
 * @param {Day} date Of the second part: the date whose window is shown.
 */
function windowOf(part, date) {
  if (part === 'galileo') return { start: GALILEO_START, nights: GALILEO_NIGHTS };
  if (part === 'modern') return { start: modernWindow(date).start, nights: MODERN_NIGHTS };
  throw new RangeError(`no part of the dates named "${part}"`);
}

/** @param {number} offset */
const nightNumber = (offset) => Math.floor((offset + SLACK) / DAY);

/** @type {Map<number, Moons>} */
const nights = new Map();
/** @param {number} time */
function moonsAt(time) {
  let moons = nights.get(time);
  if (!moons) {
    moons = jupiterSystemAt(time).moons;
    nights.set(time, moons);
  }
  return moons;
}

/**
 * Everything the page shows.
 * @param {{ part: Part, offset: number, date?: Day, anchor?: number, names?: boolean,
 *   speedHours?: number, reducedMotion?: boolean }} input `date` fixes the window of the second
 *   part; `offset` is the time from the first night of the window, s; `anchor` is the night the
 *   notebook starts with.
 */
export function computeState({
  part,
  offset,
  date: chosen = MODERN_DEFAULT,
  anchor = 0,
  names = false,
  speedHours = DEFAULT_SPEED,
  reducedMotion = false,
}) {
  const window = windowOf(part, chosen);
  const span = (window.nights - 1) * DAY;
  const within = Math.min(span, Math.max(0, offset));
  const night = nightNumber(within);
  const shown = reducedMotion ? night * DAY : within;
  const time = window.start + shown;
  const date = dateOfTime(time);
  // J2000.0 is noon, so half a day brings midnight to the start of the count.
  const minutes = Math.floor(((((time + DAY / 2) % DAY) + DAY) % DAY) / 60);

  const first = Math.max(Math.min(anchor, night), night - (NOTEBOOK_ROWS - 1));
  /** @type {(Row | null)[]} */
  const notebook = Array.from({ length: NOTEBOOK_ROWS }, (_, i) => {
    const n = first + i;
    if (n > night) return null;
    const at = window.start + n * DAY;
    return { date: dateOfTime(at), current: n === night, moons: moonsAt(at) };
  });

  // Galileo's record belongs to a night from its evening to the next one.
  const record = part === 'galileo' ? dateOfTime(window.start + night * DAY).day : null;
  return {
    part,
    time,
    offset: within,
    span,
    night,
    date,
    hour: Math.floor(minutes / 60),
    minute: minutes % 60,
    window,
    system: jupiterSystemAt(time),
    notebook,
    record,
    clouded: record !== null && CLOUDED.includes(record),
    names,
    speedHours,
    stepped: reducedMotion,
    canPrevious: shown > 0,
    canNext: night < window.nights - 1,
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {Parameters<typeof computeState>[0]} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState(parameters, n, fps) {
  const { offset, speedHours = DEFAULT_SPEED } = parameters;
  return computeState({ ...parameters, offset: offset + (n / fps) * speedHours * HOUR });
}

/** The clock of this page: the offset inside a window. */
export function createSimulationClock() {
  return createClock({
    initialTime: 0,
    endTime: (GALILEO_NIGHTS - 1) * DAY,
    rate: DEFAULT_SPEED * HOUR,
  });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  /** @type {Part} */
  let part = 'galileo';
  let date = MODERN_DEFAULT;
  let anchor = 0;
  let speedHours = /** @type {number} */ (DEFAULT_SPEED);
  let names = false;
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  // With reduced motion the clock runs one night in a second, whatever the chosen time scale.
  const rate = () => (reducedMotion ? DAY / STEP_SECONDS : speedHours * HOUR);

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

  // A time before the first row of the notebook starts the notebook anew.
  clock.subscribe(() => {
    anchor = Math.min(anchor, nightNumber(clock.time));
    if (!changing) emit();
  });

  /**
   * Opens a window at one of its nights, stopped.
   * @param {number} night
   */
  function open(night) {
    const span = (windowOf(part, date).nights - 1) * DAY;
    clock.reset();
    clock.setEndTime(span);
    anchor = night;
    clock.seek(night * DAY);
    anchor = night;
  }

  if (reducedMotion) clock.setRate(rate());

  const getState = () =>
    computeState({
      part,
      offset: clock.time,
      date,
      anchor,
      names,
      speedHours,
      reducedMotion,
    });

  /** @param {Day} next */
  function chooseDate({ year, month, day }) {
    const chosen = { year, month, day: Math.min(day, daysInMonth(year, month)) };
    change(() => {
      part = 'modern';
      date = chosen;
      open(modernWindow(chosen).night);
    });
  }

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

    /** @param {Part} next */
    setPart(next) {
      windowOf(next, MODERN_DEFAULT);
      if (next === 'modern') {
        chooseDate(MODERN_DEFAULT);
        return;
      }
      change(() => {
        part = next;
        date = MODERN_DEFAULT;
        open(0);
      });
    },

    chooseDate,

    /** One of Galileo's nights, 0 the first: the notebook starts anew with it. @param {number} n */
    chooseNight(n) {
      change(() => {
        part = 'galileo';
        date = MODERN_DEFAULT;
        open(n);
      });
    },

    nextNight() {
      const { night, canNext } = getState();
      if (canNext) clock.seek((night + 1) * DAY);
    },

    /** Back to the time of this night, or from there to the night before. */
    previousNight() {
      const { night, offset, stepped, canPrevious } = getState();
      if (!canPrevious) return;
      const shown = stepped ? night * DAY : offset;
      clock.seek((shown - night * DAY > SLACK ? night : night - 1) * DAY);
    },

    /** @param {number} hours Simulated hours per real second, one of `SPEEDS`. */
    setSpeed(hours) {
      if (!SPEEDS.some((speed) => speed === hours)) {
        throw new RangeError(`speed must be one of ${SPEEDS.join(', ')}, got ${hours}`);
      }
      change(() => {
        speedHours = hours;
        clock.setRate(rate());
      });
    },

    /** The names and colours of the moons. @param {boolean} on */
    setNames(on) {
      change(() => {
        names = on;
      });
    },

    reset() {
      change(() => {
        part = 'galileo';
        date = MODERN_DEFAULT;
        speedHours = DEFAULT_SPEED;
        names = false;
        clock.setRate(rate());
        open(0);
      });
    },

    /** @param {() => void} listener @returns {() => void} Unsubscribe. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
