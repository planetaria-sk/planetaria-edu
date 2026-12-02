/**
 * The single simulation clock.
 *
 * The clock never reads wall-clock time. The caller passes elapsed real seconds to
 * `advance(dt)` (the animation-frame driver in `ui/frame-driver.js` does this for interactive
 * pages) or sets time directly with `seek(t)`. For video, `timeOfFrame(n, fps)` gives the exact
 * time of frame `n`, computed directly and never accumulated.
 *
 * States: `stopped` (initial, after reset, after finishing), `running`, `paused`.
 * Time is in simulation time units; `rate` is simulation time units per real second.
 *
 * The range is [initial time, end time]. The clock starts at, and resets to, its start time,
 * which is the initial time unless a later one is given.
 */

/**
 * @typedef {'stopped' | 'running' | 'paused'} ClockState
 *
 * @typedef {object} Clock
 * @property {number} time Current simulation time.
 * @property {number} initialTime Earliest time of the range.
 * @property {number} startTime Time the clock starts at and returns to on reset.
 * @property {number} endTime Time at which the clock finishes; Infinity when there is none.
 * @property {number} rate Simulation time units per real second.
 * @property {ClockState} state
 * @property {boolean} running
 * @property {boolean} finished True once time has reached the end time.
 * @property {() => void} play Start from the stopped state.
 * @property {() => void} pause
 * @property {() => void} resume Continue from the paused state.
 * @property {() => void} reset Back to the start time, stopped, not finished.
 * @property {(t: number) => void} seek Set time directly, clamped to [initialTime, endTime].
 * @property {(dt: number) => void} advance Move time on by dt real seconds while running.
 * @property {(rate: number) => void} setRate
 * @property {(endTime: number) => void} setEndTime Move the end; time beyond it is clamped.
 * @property {(n: number, fps: number) => number} timeOfFrame
 * @property {(fn: (clock: Clock) => void) => () => void} subscribe Returns an unsubscribe function.
 */

/**
 * @param {number} value
 * @param {string} name
 */
function assertPositiveFinite(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number, got ${value}`);
  }
}

/**
 * @param {{ initialTime?: number, startTime?: number, rate?: number, endTime?: number }} [options]
 * @returns {Clock}
 */
export function createClock({
  initialTime = 0,
  startTime = initialTime,
  rate = 1,
  endTime = Infinity,
} = {}) {
  if (!Number.isFinite(initialTime)) {
    throw new RangeError(`initialTime must be finite, got ${initialTime}`);
  }
  assertPositiveFinite(rate, 'rate');
  /** @param {number} end */
  const assertEnd = (end) => {
    if (!(end > initialTime)) {
      throw new RangeError(`endTime must be greater than initialTime, got ${end}`);
    }
  };
  assertEnd(endTime);
  if (!(startTime >= initialTime && startTime < endTime)) {
    throw new RangeError(`startTime must lie inside the range, got ${startTime}`);
  }

  let end = endTime;
  let time = startTime;
  let currentRate = rate;
  /** @type {ClockState} */
  let state = 'stopped';
  let finished = false;
  /** @type {Set<(clock: Clock) => void>} */
  const subscribers = new Set();

  /** @type {Clock} */
  const clock = {
    get time() {
      return time;
    },
    get initialTime() {
      return initialTime;
    },
    get startTime() {
      return startTime;
    },
    get endTime() {
      return end;
    },
    get rate() {
      return currentRate;
    },
    get state() {
      return state;
    },
    get running() {
      return state === 'running';
    },
    get finished() {
      return finished;
    },

    play() {
      if (state === 'stopped' && !finished) {
        state = 'running';
        notify();
      }
    },
    pause() {
      if (state === 'running') {
        state = 'paused';
        notify();
      }
    },
    resume() {
      if (state === 'paused') {
        state = 'running';
        notify();
      }
    },
    reset() {
      time = startTime;
      state = 'stopped';
      finished = false;
      notify();
    },
    seek(t) {
      if (!Number.isFinite(t)) throw new RangeError(`seek time must be finite, got ${t}`);
      time = Math.min(Math.max(t, initialTime), end);
      if (time >= end) finish();
      else finished = false;
      notify();
    },
    advance(dt) {
      if (!Number.isFinite(dt) || dt < 0) {
        throw new RangeError(`dt must be a non-negative finite number, got ${dt}`);
      }
      if (state !== 'running' || dt === 0) return;
      time = Math.min(time + dt * currentRate, end);
      if (time >= end) finish();
      notify();
    },
    setRate(r) {
      assertPositiveFinite(r, 'rate');
      currentRate = r;
      notify();
    },
    timeOfFrame(n, fps) {
      if (!Number.isInteger(n) || n < 0) {
        throw new RangeError(`frame index must be a non-negative integer, got ${n}`);
      }
      assertPositiveFinite(fps, 'fps');
      return startTime + (n / fps) * currentRate;
    },
    setEndTime(t) {
      assertEnd(t);
      end = t;
      if (time >= end) {
        time = end;
        finish();
      } else {
        finished = false;
      }
      notify();
    },
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
  };

  function finish() {
    finished = true;
    state = 'stopped';
  }

  function notify() {
    for (const fn of [...subscribers]) fn(clock);
  }

  return clock;
}
