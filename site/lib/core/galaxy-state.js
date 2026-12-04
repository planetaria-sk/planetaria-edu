/**
 * State and time progression of SIM-012, galaxy rotation curves.
 *
 * The clock holds the time since the start, s. `computeState` is a pure function of the
 * parameters, and the chart, the galaxy view and the values are all made from the one state it
 * returns. Nothing here reads wall-clock time or touches the page.
 */

import {
  KILOPARSEC,
  NGC3198,
  darkShare,
  discMassInside,
  discSpeed,
  haloMassInside,
  haloSpeed,
  orbitalPeriod,
  totalSpeed,
} from '../physics/galaxy-rotation.js';
import { SECONDS_PER_DAY } from '../physics/constants.js';
import { createClock } from './clock.js';

/** A million Julian years, s. */
export const MEGAYEAR = 1e6 * 365.25 * SECONDS_PER_DAY;
/** The dark matter, as a multiple of the documented amount. */
export const AMOUNT = Object.freeze({ min: 0, max: 2, step: 0.05, documented: 1 });
/** The distance of the chosen marker, kpc. */
export const DISTANCE = Object.freeze({ min: 1, max: 30, step: 0.5, initial: 20 });
/** The time scales the learner can choose, million years in one second. */
export const SPEEDS = /** @type {const} */ ([10, 25, 50, 100]);
export const DEFAULT_SPEED = 25;
/** The time the galaxy can be followed over, s. */
export const SPAN = 2000 * MEGAYEAR;
/** With reduced motion the picture goes on by this much once a second, s. */
export const STEP = 25 * MEGAYEAR;
const STEP_SECONDS = 1;
/** The distances of the markers of the galaxy view, kpc. */
export const MARKER_RADII = Object.freeze([3, 6, 9, 12, 15, 18, 21, 24, 27, 30]);
/** Spacing of the samples of the curves, kpc. */
export const SAMPLE = 0.25;

/** The distances the curves are sampled at, kpc. */
const RADII = Array.from({ length: 30 / SAMPLE + 1 }, (_, i) => i * SAMPLE);

/** The parts that do not depend on the amount of dark matter, km/s. */
const FIXED = RADII.map((r) => ({
  r,
  disc: discSpeed(r * KILOPARSEC) / 1000,
  halo: haloSpeed(r * KILOPARSEC) / 1000,
}));

const FIT = (() => {
  const from = NGC3198.measured.from / KILOPARSEC;
  const to = NGC3198.measured.to / KILOPARSEC;
  const inside = RADII.filter((r) => r > from && r < to);
  return Object.freeze(
    [from, ...inside, to].map((r) => ({ r, speed: totalSpeed(r * KILOPARSEC, 1) / 1000 })),
  );
})();

/**
 * The curves of the chart for an amount of dark matter, kpc and km/s, and the published fit to
 * the observations, which is the model at the documented amount over the measured distances.
 * @param {number} amount
 */
export function rotationCurves(amount) {
  const parts = FIXED.map(({ r, disc, halo }) => {
    const scaled = Math.sqrt(amount) * halo;
    return { r, disc, halo: scaled, total: Math.hypot(disc, scaled) };
  });
  return { parts, fit: FIT };
}

/** @param {number} value @param {{ min: number, max: number, step: number }} range */
function within(value, { min, max, step }) {
  const held = Math.min(max, Math.max(min, value));
  return Math.round(Math.round(held / step) * step * 1000) / 1000;
}

/** @param {number} radius kpc @param {number} speed m/s */
const period = (radius, speed) => orbitalPeriod(radius * KILOPARSEC, speed) / MEGAYEAR;

/**
 * Everything the page shows.
 * @param {{ offset: number, amount?: number, distance?: number, speed?: number,
 *   reducedMotion?: boolean }} input `offset` is the time since the start, s.
 */
export function computeState({
  offset,
  amount: wanted = AMOUNT.documented,
  distance: chosen = DISTANCE.initial,
  speed = DEFAULT_SPEED,
  reducedMotion = false,
}) {
  if (!Number.isFinite(offset)) throw new RangeError(`time must be finite, got ${offset}`);
  const amount = within(wanted, AMOUNT);
  const distance = within(chosen, DISTANCE);
  const held = Math.min(SPAN, Math.max(0, offset));
  const time = reducedMotion ? Math.floor(held / STEP + 1e-9) * STEP : held;

  /** The angle an orbit of this radius has turned through, rad. @param {number} radius kpc */
  const orbit = (radius) => {
    const v = totalSpeed(radius * KILOPARSEC, amount);
    return { radius, speed: v / 1000, angle: (v / (radius * KILOPARSEC)) * time };
  };

  const metres = distance * KILOPARSEC;
  const total = totalSpeed(metres, amount);
  const visible = discSpeed(metres);
  const disc = discMassInside(metres);
  return {
    time,
    offset: held,
    amount,
    distance,
    speed,
    stepped: reducedMotion,
    share: darkShare(amount),
    curves: rotationCurves(amount),
    markers: MARKER_RADII.map(orbit),
    selected: {
      ...orbit(distance),
      speedNone: visible / 1000,
      period: period(distance, total),
      periodNone: period(distance, visible),
      mass: disc + haloMassInside(metres, amount),
      massNone: disc,
    },
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {Parameters<typeof computeState>[0]} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState(parameters, n, fps) {
  const { offset, speed = DEFAULT_SPEED } = parameters;
  return computeState({ ...parameters, offset: offset + (n / fps) * speed * MEGAYEAR });
}

export function createSimulationClock() {
  return createClock({ initialTime: 0, endTime: SPAN, rate: DEFAULT_SPEED * MEGAYEAR });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  let amount = /** @type {number} */ (AMOUNT.documented);
  let distance = /** @type {number} */ (DISTANCE.initial);
  let speed = /** @type {number} */ (DEFAULT_SPEED);
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  // With reduced motion the clock runs one step in a second, whatever the chosen time scale.
  const rate = () => (reducedMotion ? STEP / STEP_SECONDS : speed * MEGAYEAR);

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  /** Runs several operations as one change. @param {() => void} operations */
  function change(operations) {
    changing = true;
    operations();
    changing = false;
    emit();
  }

  clock.subscribe(() => {
    if (!changing) emit();
  });
  if (reducedMotion) clock.setRate(rate());

  return {
    getState: () => computeState({ offset: clock.time, amount, distance, speed, reducedMotion }),

    /** @param {number} dt Real seconds, fed by the frame driver. */
    advance(dt) {
      clock.advance(dt);
    },

    /** @param {number} offset */
    scrub(offset) {
      clock.seek(offset);
    },

    /** @param {number} next The dark matter, as a multiple of the documented amount. */
    setAmount(next) {
      change(() => {
        amount = within(next, AMOUNT);
      });
    },

    /** @param {number} next kpc */
    setDistance(next) {
      change(() => {
        distance = within(next, DISTANCE);
      });
    },

    /** @param {number} next Million years in a second, one of `SPEEDS`. */
    setSpeed(next) {
      if (!SPEEDS.some((s) => s === next)) {
        throw new RangeError(`speed must be one of ${SPEEDS.join(', ')}, got ${next}`);
      }
      change(() => {
        speed = next;
        clock.setRate(rate());
      });
    },

    reset() {
      change(() => {
        amount = AMOUNT.documented;
        distance = DISTANCE.initial;
        speed = DEFAULT_SPEED;
        clock.setRate(rate());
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
