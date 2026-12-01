/**
 * Animation-frame driver: feeds `clock.advance(dt)` from `requestAnimationFrame`.
 *
 * This is the ONLY place that touches frame timestamps. The clock, the models and the renderers
 * never read time. The driver takes the timestamp the browser passes to the frame callback (it
 * never asks the platform for the current time) and turns the difference between two frames into
 * the dt it hands to the clock.
 *
 * Cap: dt is limited to MAX_DT = 0.1 s. When a tab is in the background, or a frame takes very
 * long, the next timestamp can be seconds ahead of the last one. Without the cap the simulation
 * would jump by that whole gap. With it, a frame rate below 10 fps makes the simulation run
 * slower than real time instead of jumping, and a returning tab continues smoothly.
 */

/** Largest dt (real seconds) handed to the clock in one frame. */
export const MAX_DT = 0.1;

/**
 * @param {{
 *   clock: { advance: (dt: number) => void },
 *   raf?: (cb: (timestamp: number) => void) => number,
 *   caf?: (id: number) => void,
 *   maxDt?: number,
 *   onFrame?: (dt: number) => void,
 * }} options
 */
export function createFrameDriver({
  clock,
  raf = (cb) => globalThis.requestAnimationFrame(cb),
  caf = (id) => globalThis.cancelAnimationFrame(id),
  maxDt = MAX_DT,
  onFrame,
}) {
  if (!Number.isFinite(maxDt) || maxDt <= 0) {
    throw new RangeError(`maxDt must be a positive finite number, got ${maxDt}`);
  }

  /** @type {number | null} */
  let handle = null;
  /** @type {number | null} */
  let last = null;

  /** @param {number} timestamp Milliseconds, from the browser. */
  function frame(timestamp) {
    handle = raf(frame);
    if (last !== null) {
      const dt = Math.min(Math.max((timestamp - last) / 1000, 0), maxDt);
      clock.advance(dt);
      onFrame?.(dt);
    }
    last = timestamp;
  }

  return {
    get running() {
      return handle !== null;
    },
    start() {
      if (handle !== null) return;
      last = null;
      handle = raf(frame);
    },
    stop() {
      if (handle === null) return;
      caf(handle);
      handle = null;
      last = null;
    },
  };
}
