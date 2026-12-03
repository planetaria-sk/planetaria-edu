/**
 * State and time progression of SIM-001, Earth-Mars communication.
 *
 * `computeState` is a pure function of parameters and simulation time. A session holds the few
 * things that are not time (the Sun-effects switch, a travelling signal, a preset marker) and
 * drives the injected clock between the two stated time scales. Nothing here reads wall-clock
 * time or touches the page.
 */

import { SECONDS_PER_DAY } from '../physics/constants.js';
import { distanceExtrema, longestLightTime } from '../physics/extrema.js';
import { distanceAt, elongationAt, isDisrupted, isPathBlocked } from '../physics/geometry.js';
import { roundTrip } from '../physics/light-time.js';
import { positionAt } from '../physics/planets.js';
import { dateOfTime, timeOfDate } from './calendar.js';
import { createClock } from './clock.js';

/** The date window: the validity of the orbital elements used by this page. */
export const WINDOW_START = timeOfDate(2000, 1, 1);
export const WINDOW_END = timeOfDate(2050, 1, 1);
/** The fixed starting date. Never taken from the device. */
export const DEFAULT_TIME = timeOfDate(2027, 1, 1);

/** The orbital time scales the learner can choose, simulated days per real second. */
export const ORBITAL_STEPS = /** @type {const} */ ([10, 20, 50, 100]);
/** The orbital time scale the page starts with and reset returns to. */
export const DEFAULT_ORBITAL_DAYS = 10;
/** The default orbital time scale as a clock rate: simulated seconds per real second. */
export const ORBITAL_RATE = DEFAULT_ORBITAL_DAYS * SECONDS_PER_DAY;
/** Real seconds in which the longest one-way trip of the window plays (SIM-001.5). */
export const SIGNAL_PLAY_SECONDS = 2;
/**
 * How long "reply received" stays while the orbits keep running, real seconds of playing. The
 * hold runs its time out also when the date window ends during it and the clock stops.
 */
export const REPLY_HOLD_SECONDS = 2;
/** Clock range kept beyond the arrival of a signal that outlasts the window, s. */
const OVERRUN_MARGIN = 3600;

/**
 * @typedef {ReturnType<typeof roundTrip>} Trip
 * @typedef {'clear' | 'disrupted' | 'blocked'} Link
 * @typedef {{ trip: Trip }} Travelling
 * @typedef {{ trip: Trip, live: boolean }} Receipt
 * @typedef {'nearest' | 'farthest'} Preset
 */

/** Every value the status of the state can take; the page keeps room for the longest. */
export const STATUSES = /** @type {const} */ ([
  'ready',
  'outbound',
  'inbound',
  'received',
  'disrupted',
  'blocked',
  'ignored',
  'ended',
]);

/**
 * The clock rate of one of the orbital steps.
 * @param {number} days Simulated days per real second.
 */
function orbitalRate(days) {
  if (!ORBITAL_STEPS.some((step) => step === days)) {
    throw new RangeError(`orbital speed must be one of ${ORBITAL_STEPS.join(', ')}, got ${days}`);
  }
  return days * SECONDS_PER_DAY;
}

/** @type {{ nearest: { time: number, value: number }, farthest: { time: number, value: number },
 *   longestLightTime: { time: number, value: number } } | undefined} */
let found;

/** The extremes of the window, found by the model on first use. */
export function extremes() {
  found ??= {
    ...distanceExtrema(WINDOW_START, WINDOW_END),
    longestLightTime: longestLightTime(WINDOW_START, WINDOW_END),
  };
  return found;
}

/** Signal time scale: simulated seconds per real second. */
export function signalRate() {
  return extremes().longestLightTime.value / SIGNAL_PLAY_SECONDS;
}

/** @param {Trip} trip */
const tripBlocked = ({ outbound, reply }) =>
  isPathBlocked(outbound.sendPosition, outbound.receivePosition) ||
  isPathBlocked(reply.sendPosition, reply.receivePosition);

/**
 * The state of the link for a signal and its reply. Disruption is judged from Earth: at
 * departure for the outbound leg and at arrival for the reply.
 * @param {Trip} trip
 * @returns {Link}
 */
function linkOf(trip) {
  if (tripBlocked(trip)) return 'blocked';
  const disrupted = [trip.outbound.departure, trip.reply.arrival].some((time) =>
    isDisrupted(elongationAt(time)),
  );
  return disrupted ? 'disrupted' : 'clear';
}

/**
 * @param {Trip} trip
 * @param {number} time
 */
function signalAt(trip, time) {
  const outbound = time < trip.outbound.arrival;
  const leg = outbound ? trip.outbound : trip.reply;
  const progress = Math.min(1, Math.max(0, (time - leg.departure) / leg.duration));
  const from = leg.sendPosition;
  const to = leg.receivePosition;
  return {
    leg: /** @type {'outbound' | 'inbound'} */ (outbound ? 'outbound' : 'inbound'),
    progress,
    from,
    to,
    position: from.map((x, i) => x + progress * (to[i] - x)),
    departure: trip.outbound.departure,
    arrival: trip.outbound.arrival,
    replyArrival: trip.reply.arrival,
  };
}

/**
 * Everything the page shows, from the time and the parameters.
 *
 * While a signal travels, distance and delays are those of that signal, fixed at sending. A
 * receipt that is not live keeps showing them after the reply has arrived. The orbital speed is
 * carried through so that it can be stated; no other value depends on it.
 *
 * @param {{ time: number, sunEffects: boolean, orbitalDays?: number, signal?: Travelling | null,
 *   receipt?: Receipt | null, preset?: Preset | null, reducedMotion?: boolean }} input
 */
export function computeState({
  time,
  sunEffects,
  orbitalDays = DEFAULT_ORBITAL_DAYS,
  signal = null,
  receipt = null,
  preset = null,
  reducedMotion = false,
}) {
  const now = signal ? signal.trip : roundTrip(time);
  const shown = !signal && receipt && !receipt.live ? receipt.trip : now;
  const link = linkOf(now);
  const travelling = signal ? signalAt(signal.trip, time) : null;
  const finished = !signal && time >= WINDOW_END;

  const phase = travelling ? travelling.leg : receipt ? 'received' : 'idle';
  const idleStatus = link === 'clear' ? 'ready' : sunEffects ? link : 'ignored';
  const status = phase !== 'idle' ? phase : finished ? 'ended' : idleStatus;
  const switchHint = !signal && link !== 'clear' ? 'switchOff' : null;
  const note = sunEffects ? switchHint : 'idealised';

  const path = travelling
    ? { from: travelling.from, to: travelling.to }
    : { from: now.outbound.sendPosition, to: now.outbound.receivePosition };

  return {
    time,
    date: dateOfTime(time),
    sunEffects,
    phase,
    status,
    link,
    note,
    canSend: !signal && !finished && time < WINDOW_END && (!sunEffects || link === 'clear'),
    canStep: reducedMotion && signal !== null,
    finished,
    scale: signal ? 'signal' : 'orbital',
    orbitalDays,
    preset,
    distance: distanceAt(shown.outbound.departure),
    oneWay: shown.outbound.duration,
    roundTrip: shown.total,
    positions: { earth: positionAt('earth', time), mars: positionAt('mars', time) },
    signal: travelling,
    path: { ...path, blocked: isPathBlocked(path.from, path.to) },
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {{ time: number, sunEffects: boolean, orbitalDays?: number, send?: boolean }} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState(
  { time, sunEffects, orbitalDays = DEFAULT_ORBITAL_DAYS, send = false },
  n,
  fps,
) {
  const seconds = n / fps;
  const rate = orbitalRate(orbitalDays);
  const shared = { sunEffects, orbitalDays };
  if (send && computeState({ ...shared, time }).canSend) {
    const trip = roundTrip(time);
    const at = time + seconds * signalRate();
    if (at < trip.reply.arrival) return computeState({ ...shared, time: at, signal: { trip } });
    const receipt = { trip, live: false };
    return computeState({ ...shared, time: trip.reply.arrival, receipt });
  }
  return computeState({ ...shared, time: Math.min(time + seconds * rate, WINDOW_END) });
}

/** The clock of this page: the date window, starting at the default date, orbital scale. */
export function createSimulationClock() {
  return createClock({
    initialTime: WINDOW_START,
    startTime: DEFAULT_TIME,
    endTime: WINDOW_END,
    rate: ORBITAL_RATE,
  });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  let sunEffects = true;
  let orbitalDays = DEFAULT_ORBITAL_DAYS;
  /** @type {{ trip: Trip, previous: import('./clock.js').ClockState } | null} */
  let signal = null;
  /**
   * A received reply. While the orbits run it is held until the simulated time `until`; when
   * the date window ends during the hold, the clock stops and `left` counts the rest in real
   * seconds. With both null it stays until the learner's next action.
   * @type {{ trip: Trip, until: number | null, left: number | null } | null}
   */
  let receipt = null;
  /** @type {{ name: Preset, time: number } | null} */
  let preset = null;
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  /**
   * Runs several clock operations as one change: the session ignores the notifications in
   * between and tells its own subscribers once.
   * @param {() => void} operations
   */
  function change(operations) {
    changing = true;
    operations();
    changing = false;
    emit();
  }

  /**
   * Returns the clock to the orbital scale, in the state it was in before sending.
   * @param {import('./clock.js').ClockState} previous
   * @param {number} time
   */
  function restore(previous, time) {
    clock.setRate(orbitalRate(orbitalDays));
    clock.setEndTime(WINDOW_END);
    clock.reset();
    clock.seek(time);
    if (previous !== 'stopped') clock.play();
    if (previous === 'paused') clock.pause();
  }

  /** Ends a travelling signal, if any, at the given time. @param {number} time */
  function endSignal(time) {
    if (!signal) return;
    const { previous } = signal;
    signal = null;
    restore(previous, time);
  }

  /** @param {{ trip: Trip, previous: import('./clock.js').ClockState }} arrived */
  function complete({ trip, previous }) {
    change(() => {
      endSignal(trip.reply.arrival);
      const held = previous === 'running';
      const atEnd = held && clock.finished;
      receipt = {
        trip,
        until: held && !atEnd ? clock.time + REPLY_HOLD_SECONDS * clock.rate : null,
        left: atEnd ? REPLY_HOLD_SECONDS : null,
      };
    });
  }

  /**
   * Keeps a received reply in step with the clock: ends it, or notes that the window ended
   * while it was being held.
   * @param {NonNullable<typeof receipt>} held
   */
  function followReceipt({ trip, until, left }) {
    if (until !== null && clock.finished && clock.time <= until) {
      receipt = { trip, until: null, left: (until - clock.time) / clock.rate };
      return;
    }
    let over = clock.running;
    if (left !== null) over = !clock.finished;
    else if (until !== null) over = clock.time > until;
    if (over) receipt = null;
  }

  clock.subscribe(() => {
    if (changing) return;
    if (signal && clock.time >= signal.trip.reply.arrival) {
      complete(signal);
      return;
    }
    if (receipt) followReceipt(receipt);
    if (preset && clock.time !== preset.time) preset = null;
    emit();
  });

  const getState = () =>
    computeState({
      time: clock.time,
      sunEffects,
      orbitalDays,
      signal,
      receipt: receipt && {
        trip: receipt.trip,
        live: receipt.until !== null || receipt.left !== null,
      },
      preset: preset && preset.name,
      reducedMotion,
    });

  return {
    getState,

    /** Sends a signal now, if the state allows it. @returns {boolean} */
    send() {
      if (!getState().canSend) return false;
      const trip = roundTrip(clock.time);
      const previous = clock.state;
      change(() => {
        receipt = null;
        preset = null;
        signal = { trip, previous };
        if (trip.reply.arrival >= WINDOW_END) {
          clock.setEndTime(trip.reply.arrival + OVERRUN_MARGIN);
        }
        clock.setRate(signalRate());
        clock.play();
        clock.resume();
        if (reducedMotion) clock.pause();
      });
      return true;
    },

    /** The learner drags through time. @param {number} time */
    scrub(time) {
      change(() => {
        receipt = null;
        preset = null;
        if (signal) endSignal(time);
        else clock.seek(time);
      });
    },

    /** @param {Preset} name */
    preset(name) {
      if (name !== 'nearest' && name !== 'farthest') {
        throw new RangeError(`unknown preset "${name}"`);
      }
      const { time } = extremes()[name];
      change(() => {
        receipt = null;
        endSignal(time);
        clock.reset();
        clock.seek(time);
        clock.play();
        clock.pause();
        preset = { name, time };
      });
    },

    /** @param {boolean} on */
    setSunEffects(on) {
      change(() => {
        sunEffects = on;
        receipt = null;
        // With the effects back on, a signal does not go on flying if its own trip would be
        // refused, or if sending is refused at this moment.
        const refused = (/** @type {Trip} */ trip) => linkOf(trip) !== 'clear';
        if (on && signal && (refused(signal.trip) || refused(roundTrip(clock.time)))) {
          endSignal(clock.time);
        }
      });
    },

    /**
     * Sets the orbital time scale. A travelling signal keeps the signal scale; the new
     * orbital scale takes effect when the clock returns to it.
     * @param {number} days Simulated days per real second, one of `ORBITAL_STEPS`.
     */
    setOrbitalSpeed(days) {
      const rate = orbitalRate(days);
      change(() => {
        // A reply being held keeps the playing time it has left at the new speed.
        if (receipt && receipt.until !== null) {
          const left = ((receipt.until - clock.time) * days) / orbitalDays;
          receipt = { ...receipt, until: clock.time + left };
        }
        orbitalDays = days;
        if (!signal) clock.setRate(rate);
      });
    },

    /**
     * Moves time on by dt real seconds; the frame driver feeds the page through this. The time
     * goes to the clock, except while a reply is held at the end of the date window, where the
     * clock has stopped and the hold is counted down here.
     * @param {number} dt
     */
    advance(dt) {
      if (!receipt || receipt.left === null) {
        clock.advance(dt);
        return;
      }
      const left = receipt.left - dt;
      receipt = left > 0 ? { ...receipt, left } : null;
      if (!receipt) emit();
    },

    /** Moves a travelling signal on by a quarter of its leg (reduced motion). */
    step() {
      if (!signal) return;
      const { outbound, reply } = signal.trip;
      const leg = clock.time < outbound.arrival ? outbound : reply;
      const quarter = Math.floor(((clock.time - leg.departure) / leg.duration) * 4 + 1e-6) + 1;
      clock.seek(quarter >= 4 ? leg.arrival : leg.departure + (leg.duration * quarter) / 4);
    },

    reset() {
      change(() => {
        signal = null;
        receipt = null;
        preset = null;
        sunEffects = true;
        orbitalDays = DEFAULT_ORBITAL_DAYS;
        clock.setRate(ORBITAL_RATE);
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
