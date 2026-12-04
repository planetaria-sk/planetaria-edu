/**
 * The stepped demonstration of SIM-015: marking the objects, then sending a copy of each to a
 * library. The state is plain data derived from the step the learner has asked for, the time of
 * the one clock and the chosen object. The times are presentation, in real seconds: the page has
 * no time scale (SIM-015.12).
 */

import { createClock } from './clock.js';

/** How many of the highest-ranked objects are shown. */
export const SHOWN = 24;
/** Margin of a rectangle around the bounding box of its object, in image pixels. */
export const MARGIN = 4;
/** A tap this near the centre of a rectangle takes it, in pixels of the screen. */
export const TAP_RADIUS = 22;

const MARK_STEP = 0.1;
const MARK_FADE = 0.1;
const FLIGHT = 1;
const STAGGER = 0.06;
const MARK = (SHOWN - 1) * MARK_STEP + MARK_FADE;
const TRAVEL = (SHOWN - 1) * STAGGER + FLIGHT;

/** Durations in seconds. The marking ends at `mark`, the whole demonstration at `end`. */
export const TIMING = Object.freeze({
  markStep: MARK_STEP,
  markFade: MARK_FADE,
  mark: MARK,
  flight: FLIGHT,
  stagger: STAGGER,
  travel: TRAVEL,
  end: MARK + TRAVEL,
});

/** @typedef {'none' | 'find' | 'save'} Step The last button pressed. */
/** @typedef {'ready' | 'marking' | 'marked' | 'travelling' | 'filled'} Phase */
/** @typedef {{ x: number, y: number, width: number, height: number }} Box */

/**
 * @typedef {object} SceneState
 * @property {Phase} phase
 * @property {number[]} marks How far each rectangle has appeared, 0 to 1, in the order of rank.
 * @property {number[]} flights How far each copy is on its way to the library, 0 to 1, eased.
 * @property {number | null} chosen Index of the chosen object.
 */

/** @param {number} value */
const unit = (value) => Math.min(Math.max(value, 0), 1);
/** @param {number} p Slow at both ends. */
const ease = (p) => p * p * (3 - 2 * p);

/**
 * The rectangle of an object: its bounding box with the margin, inside the image.
 * @param {Box} object
 * @param {number} imageWidth
 * @param {number} imageHeight
 * @returns {Box}
 */
export function rectangleOf(object, imageWidth, imageHeight) {
  const x = Math.max(object.x - MARGIN, 0);
  const y = Math.max(object.y - MARGIN, 0);
  return {
    x,
    y,
    width: Math.min(object.x + object.width + MARGIN, imageWidth) - x,
    height: Math.min(object.y + object.height + MARGIN, imageHeight) - y,
  };
}

/**
 * @param {{ step: Step, time: number, count: number, chosen: number | null }} input
 * @returns {SceneState}
 */
export function sceneState({ step, time, count, chosen }) {
  const marked = step === 'save' || (step === 'find' && time >= TIMING.mark);
  const filled = step === 'save' && time >= TIMING.end;
  /** @type {Phase} */
  let phase = 'ready';
  if (step === 'find') phase = marked ? 'marked' : 'marking';
  if (step === 'save') phase = filled ? 'filled' : 'travelling';
  return {
    phase,
    marks: Array.from({ length: count }, (_, i) => {
      if (marked) return 1;
      return step === 'find' ? unit((time - i * MARK_STEP) / MARK_FADE) : 0;
    }),
    flights: Array.from({ length: count }, (_, i) => {
      if (filled) return 1;
      return step === 'save' ? ease(unit((time - TIMING.mark - i * STAGGER) / FLIGHT)) : 0;
    }),
    chosen,
  };
}

/** The clock of the demonstration: one second of it is one real second. */
export const createSceneClock = () => createClock({ endTime: TIMING.end });

/**
 * The two buttons, the choice and the reset. With reduced motion each button shows its result
 * at once.
 * @param {{ clock: import('./clock.js').Clock, count: number, reducedMotion?: boolean }} options
 */
export function createSession({ clock, count, reducedMotion = false }) {
  /** @type {Step} */
  let step = 'none';
  /** @type {number | null} */
  let chosen = null;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const notify = () => {
    for (const listener of listeners) listener();
  };
  clock.subscribe(notify);

  const getState = () => sceneState({ step, time: clock.time, count, chosen });
  /** @param {number} end */
  const runTo = (end) => {
    clock.setEndTime(end);
    if (reducedMotion) clock.seek(end);
    else clock.play();
  };

  return {
    getState,
    /** @param {() => void} listener */
    subscribe(listener) {
      listeners.add(listener);
    },
    find() {
      if (step !== 'none') return;
      step = 'find';
      clock.reset();
      runTo(TIMING.mark);
    },
    /**
     * Possible only after the marking has ended (SIM-015.7). Lets go of the chosen object, so that
     * the page says what the cut-outs are doing.
     */
    save() {
      if (getState().phase !== 'marked') return;
      step = 'save';
      chosen = null;
      runTo(TIMING.end);
    },
    reset() {
      step = 'none';
      chosen = null;
      clock.reset();
    },
    /**
     * Chooses an object, or lets it go when it is chosen already.
     * @param {number} index
     */
    choose(index) {
      const { phase } = getState();
      if (phase !== 'marked' && phase !== 'filled') return;
      if (!Number.isInteger(index) || index < 0 || index >= count) return;
      chosen = chosen === index ? null : index;
      notify();
    },
    clearChoice() {
      if (chosen === null) return;
      chosen = null;
      notify();
    },
  };
}

/**
 * The state of video frame n of one step, independently of any live clock.
 * @param {{ step?: Step, chosen?: number | null }} parameters
 * @param {number} n
 * @param {number} fps
 * @param {number} [count]
 */
export function frameState({ step = 'find', chosen = null }, n, fps, count = SHOWN) {
  const start = step === 'save' ? TIMING.mark : 0;
  const end = step === 'save' ? TIMING.end : TIMING.mark;
  const time = Math.min(start + createSceneClock().timeOfFrame(n, fps), end);
  return sceneState({ step, time, count, chosen });
}

/**
 * The rectangle a pointer takes: of those under it or within the tap radius of it, the one whose
 * centre is nearest.
 * @param {{ x: number, y: number }} point
 * @param {Box[]} rectangles In the same coordinates as the point.
 * @returns {number | null}
 */
export function nearestRectangle(point, rectangles) {
  let best = null;
  let bestDistance = Infinity;
  for (const [i, r] of rectangles.entries()) {
    const distance = Math.hypot(point.x - r.x - r.width / 2, point.y - r.y - r.height / 2);
    const under =
      point.x >= r.x && point.x <= r.x + r.width && point.y >= r.y && point.y <= r.y + r.height;
    if ((under || distance <= TAP_RADIUS) && distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * The member of a group a key moves to: arrows by one, Home and End to the ends.
 * @param {number} index
 * @param {string} key
 * @param {number} count
 * @returns {number | null} Null for any other key.
 */
export function rove(index, key, count) {
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (key === 'ArrowRight' || key === 'ArrowDown') return Math.min(index + 1, count - 1);
  if (key === 'ArrowLeft' || key === 'ArrowUp') return Math.max(index - 1, 0);
  return null;
}
