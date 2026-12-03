/**
 * State and time progression of SIM-002, the transfer to Mars.
 *
 * `computeState` is a pure function of simulation time, the flight and the parameters. A session
 * holds the few things that are not time (the flight, a wait for a launch window, the chosen
 * orbital speed) and drives the injected clock. Nothing here reads wall-clock time or touches the
 * page.
 *
 * A flight departs at 00:00 of its departure date and lasts a whole number of days, so that it
 * arrives at 00:00 of its arrival date. It exists while the date is within those two dates,
 * inclusive; once the date leaves them the flight is gone for good.
 */

import { SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import {
  isDisrupted,
  isPathBlocked,
  longitudeAhead,
  solarElongation,
} from '../physics/geometry.js';
import {
  bestTransfer,
  nextWindowAfter,
  transferBetween,
  windowAfter,
  windowAt,
} from '../physics/launch-windows.js';
import { lightTimeBetween } from '../physics/light-time.js';
import { positionAt } from '../physics/planets.js';
import { propagate } from '../physics/two-body.js';
import { dateOfTime, timeOfDate } from './calendar.js';
import { createClock } from './clock.js';

/** The date window of the page. */
export const WINDOW_START = timeOfDate(2000, 1, 1);
export const WINDOW_END = timeOfDate(2050, 1, 1);
/** The fixed starting date. Never taken from the device. */
export const DEFAULT_TIME = timeOfDate(2026, 6, 1);

/** The orbital time scales the learner can choose, simulated days per real second. */
export const ORBITAL_STEPS = /** @type {const} */ ([10, 20, 50, 100]);
export const DEFAULT_ORBITAL_DAYS = 10;
/** The time scale while waiting for a launch window, simulated days per real second. */
export const WAITING_DAYS = 100;
/** How long the status says "departing", real seconds of playing. */
export const DEPARTING_SECONDS = 2;

/** Every value the status can take; the page keeps room for the longest. */
export const STATUSES = /** @type {const} */ ([
  'ready',
  'waiting',
  'departing',
  'flying',
  'disrupted',
  'blocked',
  'arrived',
  'noWindow',
  'ended',
]);
/** Every kind of text the launch-window row can show. */
export const WINDOW_KINDS = /** @type {const} */ (['opensIn', 'closesIn', 'none']);

/** Closer to the Earth than this there is no path whose direction could meet the Sun, m. */
const AT_EARTH = 1e6;

/**
 * @typedef {'clear' | 'disrupted' | 'blocked'} Link
 * @typedef {ReturnType<typeof planFlight>} Flight
 * @typedef {import('./clock.js').ClockState} ClockState
 */

/**
 * The flight that leaves on the date of a time.
 * @param {number} time
 */
export function planFlight(time) {
  const date = dateOfTime(time);
  const departure = timeOfDate(date.year, date.month, date.day);
  const days = Math.round(bestTransfer(departure).duration / DAY);
  const transfer = transferBetween(departure, days * DAY);
  const window = windowAt(departure);
  const following = window && windowAfter(window);
  return {
    departure,
    arrival: transfer.arrival,
    days,
    position: transfer.position,
    velocity: transfer.velocity,
    departurePhase: longitudeAhead(transfer.position, positionAt('mars', departure)),
    /** Days from the opening of this flight's window to the next opening. */
    interval: window && following ? (following.opens - window.opens) / DAY : null,
  };
}

/**
 * Whether the Sun spoils or blocks the straight path between the Earth and the ship.
 * @param {number[]} earth
 * @param {number[]} ship
 * @returns {Link}
 */
export function linkBetween(earth, ship) {
  if (Math.hypot(...ship.map((x, i) => x - earth[i])) < AT_EARTH) return 'clear';
  if (isPathBlocked(earth, ship)) return 'blocked';
  return isDisrupted(solarElongation(earth, ship)) ? 'disrupted' : 'clear';
}

/**
 * The launch-window row: whole days, rounded up, to the next opening or until closing.
 * @param {number} time
 * @returns {{ kind: typeof WINDOW_KINDS[number], days: number | null }}
 */
function windowRow(time) {
  const open = windowAt(time);
  if (open) return { kind: 'closesIn', days: Math.ceil((open.closes + DAY - time) / DAY) };
  const next = nextWindowAfter(time);
  if (next) return { kind: 'opensIn', days: Math.ceil((next.opens - time) / DAY) };
  return { kind: 'none', days: null };
}

/**
 * The ship, its distance from the Earth and the light times, at a time within the flight.
 * @param {Flight} flight
 * @param {number} time
 */
function shipAt(flight, time) {
  const start = { position: flight.position, velocity: flight.velocity };
  const earth = (/** @type {number} */ t) => positionAt('earth', t);
  // A signal that arrives after the ship has arrived meets it at Mars.
  const ship = (/** @type {number} */ t) =>
    t <= flight.arrival ? propagate(start, t - flight.departure).position : positionAt('mars', t);
  const position = ship(time);
  const out = lightTimeBetween({ from: earth, to: ship, departure: time });
  const back = lightTimeBetween({ from: ship, to: earth, departure: out.arrival });
  return {
    position,
    distance: Math.hypot(...position.map((x, i) => x - earth(time)[i])),
    oneWay: out.duration,
    roundTrip: out.duration + back.duration,
    link: linkBetween(earth(time), position),
    transfer: { ...start, elapsed: time - flight.departure },
  };
}

/**
 * Where Mars stands seen from the Sun, as the page says it: a whole number of degrees that is
 * never negative, and which side of the Earth. The side follows the exact angle.
 * @param {number} angle Mars ahead of the Earth, radians in (-pi, pi].
 * @returns {{ side: 'ahead' | 'behind', degrees: number }}
 */
export function relativePhase(angle) {
  return {
    side: angle < 0 ? 'behind' : 'ahead',
    degrees: Math.round((Math.abs(angle) * 180) / Math.PI),
  };
}

/**
 * Everything the page shows, from the time and the parameters.
 * @param {{ time: number, flight?: Flight | null, waiting?: boolean, orbitalDays?: number,
 *   reducedMotion?: boolean }} input
 */
export function computeState({
  time,
  flight = null,
  waiting = false,
  orbitalDays = DEFAULT_ORBITAL_DAYS,
  reducedMotion = false,
}) {
  const current = flight && time >= flight.departure && time <= flight.arrival ? flight : null;
  const ship = current && shipAt(current, time);
  const finished = time >= WINDOW_END;
  const row = windowRow(time);

  /** @type {'idle' | 'waiting' | 'departing' | 'flying' | 'arrived'} */
  let phase = waiting ? 'waiting' : 'idle';
  if (current) {
    if (time >= current.arrival) phase = 'arrived';
    else if (time - current.departure < DEPARTING_SECONDS * orbitalDays * DAY) phase = 'departing';
    else phase = 'flying';
  }

  /** @type {typeof STATUSES[number]} */
  let status;
  if (ship && phase === 'flying' && ship.link !== 'clear') status = ship.link;
  else if (phase !== 'idle') status = phase;
  else if (finished) status = 'ended';
  else status = row.kind === 'none' ? 'noWindow' : 'ready';

  const earth = positionAt('earth', time);
  const mars = positionAt('mars', time);
  const phaseAngle = longitudeAhead(earth, mars);
  return {
    time,
    date: dateOfTime(time),
    phase,
    status,
    window: row,
    phaseAngle,
    marsRelative: relativePhase(phaseAngle),
    positions: { earth, mars, ship: ship && ship.position },
    transfer: ship && ship.transfer,
    link: ship && ship.link,
    elapsed: current && time - current.departure,
    total: current && current.days * DAY,
    distance: ship && ship.distance,
    oneWay: ship && ship.oneWay,
    roundTrip: ship && ship.roundTrip,
    departurePhase: current && current.departurePhase,
    interval: current && current.interval,
    canLaunch: !finished && (phase === 'idle' || phase === 'arrived') && row.kind !== 'none',
    canCancel: phase === 'waiting',
    canStep: reducedMotion && ['waiting', 'departing', 'flying'].includes(phase),
    finished,
    scale: /** @type {'orbital' | 'waiting'} */ (phase === 'waiting' ? 'waiting' : 'orbital'),
    orbitalDays,
  };
}

/**
 * The clock rate of one of the orbital steps.
 * @param {number} days Simulated days per real second.
 */
function orbitalRate(days) {
  if (!ORBITAL_STEPS.some((step) => step === days)) {
    throw new RangeError(`orbital speed must be one of ${ORBITAL_STEPS.join(', ')}, got ${days}`);
  }
  return days * DAY;
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2). With `launch`,
 * launch is pressed at frame 0.
 * @param {{ time: number, orbitalDays?: number, launch?: boolean }} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState({ time, orbitalDays = DEFAULT_ORBITAL_DAYS, launch = false }, n, fps) {
  const seconds = n / fps;
  const rate = orbitalRate(orbitalDays);
  /** @param {number} at @param {Flight} flight */
  const along = (at, flight) =>
    computeState({ time: Math.min(at, flight.arrival), flight, orbitalDays });
  if (launch && computeState({ time }).canLaunch) {
    if (windowAt(time)) {
      const flight = planFlight(time);
      return along(flight.departure + seconds * rate, flight);
    }
    const { opens } = /** @type {import('../physics/launch-windows.js').Window} */ (
      nextWindowAfter(time)
    );
    const waited = (opens - time) / (WAITING_DAYS * DAY);
    if (seconds < waited) {
      return computeState({
        time: time + seconds * WAITING_DAYS * DAY,
        waiting: true,
        orbitalDays,
      });
    }
    return along(opens + (seconds - waited) * rate, planFlight(opens));
  }
  return computeState({ time: Math.min(time + seconds * rate, WINDOW_END), orbitalDays });
}

/** The clock of this page: the date window, starting at the default date, orbital scale. */
export function createSimulationClock() {
  return createClock({
    initialTime: WINDOW_START,
    startTime: DEFAULT_TIME,
    endTime: WINDOW_END,
    rate: DEFAULT_ORBITAL_DAYS * DAY,
  });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  let orbitalDays = DEFAULT_ORBITAL_DAYS;
  /** @type {Flight | null} */
  let flight = null;
  /** @type {{ from: number, until: number, previous: ClockState } | null} */
  let wait = null;
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  /** Drops a flight whose dates the clock has left. */
  function followFlight() {
    if (flight && (clock.time < flight.departure || clock.time > flight.arrival)) flight = null;
  }

  /**
   * Runs several clock operations as one change: the session ignores the notifications in
   * between and tells its own subscribers once.
   * @param {() => void} operations
   */
  function change(operations) {
    changing = true;
    operations();
    changing = false;
    followFlight();
    emit();
  }

  /** Sets the clock moving after a launch; with reduced motion it waits for the learner. */
  function run() {
    clock.play();
    clock.resume();
    if (reducedMotion) clock.pause();
  }

  /** @param {number} time A time inside a window. */
  function depart(time) {
    const planned = planFlight(time);
    change(() => {
      wait = null;
      flight = planned;
      clock.setRate(orbitalRate(orbitalDays));
      clock.setEndTime(WINDOW_END);
      clock.seek(planned.departure);
      run();
    });
  }

  /**
   * Ends a wait without a flight and returns the clock to the state it had before.
   * @param {number} time Where the clock is left.
   */
  function stopWaiting(time) {
    if (!wait) return;
    const { previous } = wait;
    wait = null;
    clock.setRate(orbitalRate(orbitalDays));
    clock.setEndTime(WINDOW_END);
    clock.reset();
    clock.seek(time);
    if (previous !== 'stopped') clock.play();
    if (previous === 'paused') clock.pause();
  }

  clock.subscribe(() => {
    if (changing) return;
    if (wait && clock.time >= wait.until) {
      depart(wait.until);
      return;
    }
    followFlight();
    emit();
  });

  const getState = () =>
    computeState({
      time: clock.time,
      flight,
      waiting: wait !== null,
      orbitalDays,
      reducedMotion,
    });

  return {
    getState,

    /**
     * Launches: at once inside a window, otherwise by running time forward to the next one.
     * @returns {boolean} False when the state allows no launch.
     */
    launch() {
      if (!getState().canLaunch) return false;
      const { time } = clock;
      if (windowAt(time)) {
        depart(time);
        return true;
      }
      const { opens } = /** @type {import('../physics/launch-windows.js').Window} */ (
        nextWindowAfter(time)
      );
      const previous = clock.state;
      change(() => {
        flight = null;
        wait = { from: time, until: opens, previous };
        clock.setRate(WAITING_DAYS * DAY);
        // The clock cannot run past the opening date, whatever the length of a frame.
        clock.setEndTime(opens);
        run();
      });
      return true;
    },

    /** Gives up waiting; the date reached stays. */
    cancel() {
      if (wait) change(() => stopWaiting(clock.time));
    },

    /** The learner drags through time. @param {number} time */
    scrub(time) {
      change(() => {
        if (wait) stopWaiting(time);
        else clock.seek(time);
      });
    },

    /**
     * Sets the orbital time scale. While waiting it takes effect when the wait ends.
     * @param {number} days Simulated days per real second, one of `ORBITAL_STEPS`.
     */
    setOrbitalSpeed(days) {
      const rate = orbitalRate(days);
      change(() => {
        orbitalDays = days;
        if (!wait) clock.setRate(rate);
      });
    },

    /**
     * Moves time on by dt real seconds; the frame driver feeds the page through this. A frame
     * that would carry a flight past its arrival stops exactly on it.
     * @param {number} dt
     */
    advance(dt) {
      const arriving =
        flight &&
        clock.running &&
        clock.time < flight.arrival &&
        clock.time + dt * clock.rate >= flight.arrival;
      if (!arriving) {
        clock.advance(dt);
        return;
      }
      const { arrival } = /** @type {Flight} */ (flight);
      change(() => {
        clock.seek(arrival);
        clock.pause();
      });
    },

    /** Moves the wait or the flight on by a quarter (reduced motion). */
    step() {
      if (!getState().canStep) return;
      const leg = wait ?? {
        from: /** @type {Flight} */ (flight).departure,
        until: /** @type {Flight} */ (flight).arrival,
      };
      const length = leg.until - leg.from;
      const quarter = Math.floor(((clock.time - leg.from) / length) * 4 + 1e-6) + 1;
      clock.seek(quarter >= 4 ? leg.until : leg.from + (length * quarter) / 4);
    },

    reset() {
      change(() => {
        flight = null;
        wait = null;
        orbitalDays = DEFAULT_ORBITAL_DAYS;
        clock.setRate(DEFAULT_ORBITAL_DAYS * DAY);
        clock.setEndTime(WINDOW_END);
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
