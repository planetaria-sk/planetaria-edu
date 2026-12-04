/**
 * State and time progression of SIM-009, the comparison of a model with the Sun in the middle
 * and a model with the Earth in the middle. It holds the first scene, Mars and its loop, and the
 * session with its choice between that and the second, Venus and its phases.
 *
 * The clock holds the offset from the start of the scene's window. `computeState` is a pure
 * function of the parameters, and every view is drawn from the one state it returns: the backward
 * motion is marked in all of them from the same samples. The direction of Mars on the sky is
 * worked out once for each model, from the positions of that model. Nothing here reads wall-clock time or
 * touches the page.
 */

import {
  MARS_PAIR,
  directionOf,
  geocentricOuter,
  heliocentric,
  separationAt,
} from '../physics/circular-models.js';
import { backwardMotion } from '../physics/circular-retrograde.js';
import { SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import { createClock } from './clock.js';
import {
  VENUS_DEFAULT_SPEED,
  VENUS_STOPS,
  VENUS_WINDOW,
  computeVenusState,
} from './models-venus-state.js';

/** The window of the first scene, days, and the day of the opposition in it. */
export const MARS_WINDOW_DAYS = 300;
export const OPPOSITION_DAY = 150;
const SPAN = MARS_WINDOW_DAYS * DAY;
const OPPOSITION = OPPOSITION_DAY * DAY;
/** The time scales the learner can choose, simulated days per real second. */
export const SPEEDS = /** @type {const} */ ([5, 10, 20, 40]);
export const DEFAULT_SPEED = 10;
/** Mars is called stationary this close to a stationary point, s. */
const STANDSTILL = 0.5 * DAY;
/** A step of the reduced-motion mode moves at least this far, s. */
const STEP_MARGIN = 1;
const SHOWN = /** @type {const} */ (['both', 'helio', 'geo']);
const SCENES = /** @type {const} */ (['mars', 'venus']);

/** @typedef {typeof SHOWN[number]} Shown Which model views are on the page. */
/** @typedef {typeof SCENES[number]} Scene */
/** @typedef {ReturnType<typeof computeState> | ReturnType<typeof computeVenusState>} AnyState */
/** @typedef {'station1' | 'opposition' | 'station2'} MarkerKind */
/** @typedef {'ready' | 'before' | 'backward' | 'after' | 'finished'} Phase */
/** @typedef {'direct' | 'retrograde' | 'station'} Motion */
/**
 * @typedef {{ offset: number, directions: { helio: number, geo: number },
 *   helio: ReturnType<typeof heliocentric>,
 *   geo: ReturnType<typeof geocentricOuter> }} Sample
 */

const motionOfModel = backwardMotion(MARS_PAIR);
const INTERVAL = Object.freeze({
  first: OPPOSITION + motionOfModel.first,
  second: OPPOSITION + motionOfModel.second,
});
/** @type {readonly [MarkerKind, number][]} */
const INSTANTS = [
  ['station1', INTERVAL.first],
  ['opposition', OPPOSITION],
  ['station2', INTERVAL.second],
];

/**
 * Both models at one instant. The direction of Mars from the Earth in each is counted from that
 * at the opposition, counterclockwise.
 * @param {number} offset From the start of the window, s.
 * @returns {Sample}
 */
function sampleAt(offset) {
  const time = offset - OPPOSITION;
  const helio = heliocentric(MARS_PAIR, time);
  const geo = geocentricOuter(MARS_PAIR, time);
  return {
    offset,
    directions: {
      helio: directionOf(helio.earth, helio.planet),
      // The Earth is the middle of that model.
      geo: directionOf([0, 0], geo.planet),
    },
    helio,
    geo,
  };
}

/** @type {Sample[] | undefined} */
let path;

/** One sample a day, and one at each marked instant, computed on first use. */
function wholePath() {
  if (!path) {
    const offsets = new Set(Array.from({ length: MARS_WINDOW_DAYS + 1 }, (_, i) => i * DAY));
    for (const [, offset] of INSTANTS) offsets.add(offset);
    path = [...offsets].sort((a, b) => a - b).map(sampleAt);
  }
  return path;
}

/** @param {string} shown */
function assertShown(shown) {
  if (!SHOWN.some((name) => name === shown)) {
    throw new RangeError(`shown must be one of ${SHOWN.join(', ')}, got ${shown}`);
  }
}

/**
 * Everything the page shows.
 * @param {{ offset: number, trace?: boolean, shown?: Shown, speedDays?: number,
 *   reducedMotion?: boolean }} input `offset` is the time from the start of the window, s.
 */
export function computeState({
  offset,
  trace = false,
  shown = 'both',
  speedDays = DEFAULT_SPEED,
  reducedMotion = false,
}) {
  assertShown(shown);
  const within = Math.min(SPAN, Math.max(0, offset));
  const now = sampleAt(within);
  const track = [...wholePath().filter((s) => s.offset < within), now];

  const { first, second } = INTERVAL;
  const backward =
    within >= first
      ? {
          from: first,
          to: Math.min(within, second),
          track: track.filter((s) => s.offset >= first && s.offset <= second),
        }
      : null;

  const moving = within > first && within < second;
  /** @type {Phase} */
  let phase = moving ? 'backward' : within < OPPOSITION ? 'before' : 'after';
  if (within === 0) phase = 'ready';
  if (within === SPAN) phase = 'finished';

  const stationary = [first, second].some((at) => Math.abs(within - at) <= STANDSTILL);
  /** @type {Motion} */
  const motion = stationary ? 'station' : moving ? 'retrograde' : 'direct';

  return {
    scene: /** @type {const} */ ('mars'),
    offset: within,
    days: within / DAY,
    /** From the opposition, s. */
    time: within - OPPOSITION,
    phase,
    motion,
    helio: now.helio,
    geo: now.geo,
    directions: now.directions,
    separation: separationAt(now.helio.earth, [0, 0], now.helio.planet),
    interval: { ...INTERVAL },
    track,
    backward,
    markers: INSTANTS.filter(([, at]) => within >= at).map(([kind, at]) => ({
      kind,
      ...sampleAt(at),
    })),
    trace,
    shown,
    speedDays,
    canStep: reducedMotion && within < SPAN,
  };
}

/** The window and the first time scale of each scene. */
const SETTINGS = {
  mars: { span: SPAN, speed: DEFAULT_SPEED },
  venus: { span: VENUS_WINDOW, speed: VENUS_DEFAULT_SPEED },
};

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {Parameters<typeof computeState>[0] & { scene?: Scene }} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 * @returns {AnyState}
 */
export function frameState({ scene = 'mars', ...parameters }, n, fps) {
  const { offset, speedDays = SETTINGS[scene].speed } = parameters;
  const at = { ...parameters, speedDays, offset: offset + (n / fps) * speedDays * DAY };
  return scene === 'venus' ? computeVenusState(at) : computeState(at);
}

/** The clock of this page: the offset inside the window of the scene. */
export function createSimulationClock() {
  return createClock({ initialTime: 0, endTime: SPAN, rate: DEFAULT_SPEED * DAY });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  let scene = /** @type {Scene} */ ('mars');
  let speedDays = /** @type {number} */ (DEFAULT_SPEED);
  let trace = false;
  let shown = /** @type {Shown} */ ('both');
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

  /**
   * Starts a scene at day 0 with everything of it as at first.
   * @param {Scene} next
   */
  function start(next) {
    change(() => {
      scene = next;
      speedDays = SETTINGS[next].speed;
      trace = false;
      shown = 'both';
      clock.setRate(speedDays * DAY);
      // To the start first, so that moving the end cannot finish the clock.
      clock.reset();
      clock.setEndTime(SETTINGS[next].span);
    });
  }

  /** @returns {AnyState} */
  const getState = () =>
    scene === 'venus'
      ? computeVenusState({ offset: clock.time, speedDays, reducedMotion })
      : computeState({ offset: clock.time, trace, shown, speedDays, reducedMotion });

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

    /** @param {Scene} next */
    setScene(next) {
      if (!SCENES.some((name) => name === next)) {
        throw new RangeError(`scene must be one of ${SCENES.join(', ')}, got ${next}`);
      }
      start(next);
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
    setTrace(on) {
      change(() => {
        trace = on;
      });
    },

    /** @param {Shown} next */
    setShown(next) {
      assertShown(next);
      change(() => {
        shown = next;
      });
    },

    /** Moves to the next marked instant, or to the end of the window (reduced motion). */
    step() {
      const stops = scene === 'venus' ? VENUS_STOPS : [...INSTANTS.map(([, at]) => at), SPAN];
      const next = stops.find((at) => at > clock.time + STEP_MARGIN);
      if (next !== undefined) clock.seek(next);
    },

    /** Back to the first scene, with everything restored. */
    reset() {
      start('mars');
    },

    /** @param {() => void} listener @returns {() => void} Unsubscribe. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
