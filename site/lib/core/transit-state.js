/**
 * State and time progression of SIM-005, planetary transits.
 *
 * `computeState` is a pure function of the chosen system, how far its run has gone and the two
 * switches. The clock runs from 0 to 1 over the run of the chosen system, at the rate that makes
 * the stated number of hours pass in a second. Nothing here reads wall-clock time or touches the
 * page.
 */

import { systemById } from '../physics/transit-systems.js';
import {
  centralDuration,
  depthAt,
  orbitalSpeed,
  reach,
  sceneAt,
  transitSpan,
} from '../physics/transit.js';
import { MEASURE_INTERVAL, PRECISION } from '../physics/photometry.js';
import { createClock } from './clock.js';
import { createRng } from './rng.js';

const HOUR = 3600;

export const DEFAULT_SYSTEM = 'jupiter';
/** Half the common time axis of the light curve, hours: one for all options of a group. */
export const AXIS_HOURS = Object.freeze({ solar: 48, real: 30, exo: 3, model: 15 });
/** Hours between the marks of the common time axis of a group. */
const COMMON_STEP = Object.freeze({ solar: 12, real: 10, exo: 1, model: 5 });
/** The fitted time axis is this many times the whole transit long (owner, 2026-12-05). */
export const FIT = 1.5;
/** The fitted axis has at most this many steps of round hours. */
const MOST_STEPS = 8;
/** Hours of the transit that pass in one second of the animation. */
export const HOURS_PER_SECOND = Object.freeze({ solar: 4, real: 2, exo: 0.25, model: 2 });
/**
 * The one depth axis: the square root of the depth, from 0 to 2 %. The root of the depth is
 * proportional to the ratio of the radii, so equal steps are equal steps in that ratio. (The
 * logarithmic axis it replaces drew every ingress as a vertical drop, owner, 2026-12-06.)
 */
export const DEPTH_AXIS = Object.freeze({ top: 0.02 });
/** The linear depths of the enlarged view of the Earth with the Moon, up to 100 ppm. */
export const ENLARGED_TOP = 100e-6;
/** The system that has the enlarged view. */
const ENLARGEABLE = 'earth-moon';
/** The room before first and after last contact, in radii of the star. */
export const MARGIN = 0.25;
/** Samples of the light curve between first and last contact. */
const SAMPLES = 2400;
/** The least number of moments between two contacts. */
const LEAST_PER_PART = 40;

/**
 * How far down the depth axis a depth lies, 0 at no dip and 1 at the largest depth of the axis.
 * @param {number} depth
 */
export function depthLevel(depth) {
  if (!(depth > 0)) return 0;
  return Math.sqrt(depth / DEPTH_AXIS.top);
}

/** The telescopes of the simulated measurements, the first the one chosen at first. */
export const PRECISIONS = /** @type {readonly ('ground' | 'space')[]} */ (
  Object.freeze(['ground', 'space'])
);
/** The scatter is a normal distribution cut at this many sigmas, so that the room above is known. */
export const CUTOFF = 2.5;
/** The seed of the scatter of every measurement (one fixed number, so every run is the same). */
const SEED = 20261206;

/** @param {string} text A 32-bit hash of the text. */
function hashOf(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/**
 * The scatter of measurement number `k` of a system, in sigmas: a normal value, drawn again where
 * it falls beyond the cut. It depends on the system and the number alone, so that frame N does
 * not depend on the frames before it, and on neither the telescope nor the axis.
 * @param {string} id @param {number} k
 */
export function noiseOf(id, k) {
  const rng = createRng((SEED ^ hashOf(id) ^ Math.imul(k, 0x9e3779b1)) | 0);
  for (;;) {
    const z = Math.sqrt(-2 * Math.log(1 - rng.float())) * Math.cos(2 * Math.PI * rng.float());
    if (Math.abs(z) <= CUTOFF) return z;
  }
}

/** @type {Map<string, readonly { time: number, truth: number, noise: number, value: number }[]>} */
const measured = new Map();

/**
 * Every measurement on the axis of a system, one each interval, from the model plus the scatter.
 * @param {string} id @param {boolean} rings
 * @param {{ from: number, to: number }} axis @param {'ground' | 'space'} precision
 */
function measurementsOf(id, rings, axis, precision) {
  const key = `${id} ${rings} ${axis.from} ${axis.to} ${precision}`;
  let dots = measured.get(key);
  if (!dots) {
    const system = systemById(id);
    const { sigma } = PRECISION[precision];
    // Where the run goes, and no further than the axis: a dot comes when the playback reaches it.
    const { start, end } = runOf(id);
    const first = Math.ceil(Math.max(axis.from * HOUR, start) / MEASURE_INTERVAL - 1e-9);
    const last = Math.floor(Math.min(axis.to * HOUR, end) / MEASURE_INTERVAL + 1e-9);
    dots = Object.freeze(
      Array.from({ length: last - first + 1 }, (_, i) => {
        const k = first + i;
        const time = k * MEASURE_INTERVAL;
        const truth = depthAt(system, time, { rings });
        const noise = noiseOf(id, k);
        return Object.freeze({ time, truth, noise, value: truth + sigma * noise });
      }),
    );
    measured.set(key, dots);
  }
  return dots;
}

/** The measurements of one hour: the mean of an hour is of this many. */
const PER_HOUR = HOUR / MEASURE_INTERVAL;
/** The depth axis with the measurements has at most this many steps each side of the level. */
const FIT_STEPS = 4;
/** From this half range of the axis on the marks are written in percent, below it in ppm. */
const PERCENT_FROM = 0.001;

/**
 * The linear depth axis fitted to an option and a telescope, symmetric about the level of no dip:
 * its half is the largest depth of the option plus the cut of the scatter, rounded up to a
 * multiple of the first of 1, 2 and 5 times a power of ten that leaves at most four steps.
 * @param {number} maxDepth @param {number} sigma
 */
function fittedAxis(maxDepth, sigma) {
  const needed = maxDepth + CUTOFF * sigma;
  let step = 0;
  search: for (let power = -7; ; power++) {
    for (const base of [1, 2, 5]) {
      step = base * 10 ** power;
      if (Math.ceil(needed / step - 1e-9) <= FIT_STEPS) break search;
    }
  }
  const count = Math.ceil(needed / step - 1e-9);
  const ticks = Array.from({ length: 2 * count + 1 }, (_, i) =>
    Number(((i - count) * step).toPrecision(12)),
  );
  return Object.freeze({
    half: Number((count * step).toPrecision(12)),
    step,
    ticks: Object.freeze(ticks),
    unit: /** @type {'percent' | 'ppm'} */ (count * step >= PERCENT_FROM ? 'percent' : 'ppm'),
  });
}

/**
 * The mean of each whole hour of the measurements: the hours of the clock, with all their
 * measurements. A mark of the kind drawn from the model carries the mean of the model's own depths
 * too, and whether the hour lies wholly in the transit or wholly outside it.
 * @param {readonly { time: number, truth: number, value: number }[]} dots
 */
function hourlyMeans(dots) {
  /** @type {Map<number, typeof dots[number][]>} */
  const hours = new Map();
  for (const dot of dots) {
    const hour = Math.floor(dot.time / HOUR);
    hours.set(hour, [...(hours.get(hour) ?? []), dot]);
  }
  return [...hours]
    .filter(([, own]) => own.length === PER_HOUR)
    .map(([hour, own]) =>
      Object.freeze({
        from: hour * HOUR,
        to: (hour + 1) * HOUR,
        value: own.reduce((sum, d) => sum + d.value, 0) / PER_HOUR,
        inside: own.every((d) => d.truth > 0),
        outside: own.every((d) => d.truth === 0),
      }),
    );
}

/** @param {string} id */
function speedOf(id) {
  const { semiMajorAxis, period } = systemById(id).orbit;
  return orbitalSpeed(semiMajorAxis, period);
}

/**
 * The run shown: from a little before first contact to a little after last contact, rings counted,
 * so that taking them away moves nothing.
 * @param {string} id
 */
function runOf(id) {
  const system = systemById(id);
  const { ahead, behind } = reach(system);
  const margin = (1 + MARGIN) * system.star.radius;
  const speed = speedOf(id);
  return { start: -(margin + ahead) / speed, end: (margin + behind) / speed };
}

/** @param {string} id Clock units, parts of the run, per real second. */
function rateOf(id) {
  const { start, end } = runOf(id);
  return (HOURS_PER_SECOND[group(id)] * HOUR) / (end - start);
}

/** @param {string} id @returns {keyof typeof AXIS_HOURS} */
const group = (id) => /** @type {keyof typeof AXIS_HOURS} */ (systemById(id).group);

/**
 * The contacts of what crosses the star, as marks of the curve: for the planet, the moon and the
 * rings if they are there, the first and the last moment at which each touches the star's edge.
 * A body of radius r whose centre lies `offset` ahead of the planet's touches the edge when its
 * centre is at the star's radius plus r from the middle.
 * @param {string} id
 * @param {boolean} rings
 */
function contactsOf(id, rings) {
  const system = systemById(id);
  const speed = speedOf(id);
  const star = system.star.radius;
  /** @type {{ kind: 'ring' | 'planet' | 'moon', offset: number, radius: number }[]} */
  const bodies = [];
  if (system.ring && rings) {
    bodies.push({
      kind: 'ring',
      offset: 0,
      radius: Math.max(...system.ring.bands.map((band) => band.outer)),
    });
  }
  bodies.push({ kind: 'planet', offset: 0, radius: system.planet.radius });
  if (system.moon) bodies.push({ kind: 'moon', ...system.moon });
  return bodies.flatMap(({ kind, offset, radius }) =>
    /** @type {const} */ (['first', 'last']).map((edge) => ({
      kind,
      edge,
      time: ((edge === 'first' ? -(star + radius) : star + radius) - offset) / speed,
    })),
  );
}

/**
 * The first number of 1, 2 and 5 times a power of ten that leaves at most `MOST_STEPS` steps in
 * `range`.
 * @param {number} range
 */
function roundStep(range) {
  for (let power = -2; ; power++) {
    for (const base of [1, 2, 5]) {
      const step = base * 10 ** power;
      if (range / step <= MOST_STEPS) return Number(step.toPrecision(1));
    }
  }
}

/**
 * The time axis, hours from the moment the planet's centre is at the star's: from, to, the round
 * values marked and the digits they are written with.
 * @param {number} from
 * @param {number} to
 * @param {number} step
 * @param {'fitted' | 'common'} mode
 */
function axisFrom(from, to, step, mode) {
  const ticks = [];
  for (let i = Math.ceil(from / step - 1e-9); i <= Math.floor(to / step + 1e-9); i++) {
    ticks.push(Number((i * step).toPrecision(12)) + 0);
  }
  return Object.freeze({
    mode,
    from,
    to,
    step,
    digits: step < 1 ? 1 : 0,
    ticks: Object.freeze(ticks),
  });
}

/**
 * The axis of a system. Fitted: 1.5 times the whole transit, rings and moon counted whether they
 * are shown or not, centred on it, so that nothing moves while the playback goes or the rings are
 * taken off. Common: one for every option of the group.
 * @param {string} id
 * @param {boolean} common
 */
function axisOf(id, common) {
  if (common) {
    const half = AXIS_HOURS[group(id)];
    return axisFrom(-half, half, COMMON_STEP[group(id)], 'common');
  }
  const { first, last } = transitSpan(systemById(id));
  const centre = (first + last) / 2;
  const half = (FIT * (last - first)) / 2;
  const from = (centre - half) / HOUR;
  const to = (centre + half) / HOUR;
  return axisFrom(from, to, roundStep(to - from), 'fitted');
}

/** @type {Map<string, { times: readonly number[], depths: readonly number[], max: number }>} */
const curves = new Map();

/**
 * The light curve across the whole axis: the contacts, the middle, and many moments between the
 * first and the last contact. Each is computed from the overlap; kept, since every frame asks.
 * @param {string} id
 * @param {boolean} rings
 * @param {{ from: number, to: number }} axis
 */
function curveOf(id, rings, axis) {
  const key = `${id} ${rings} ${axis.from} ${axis.to}`;
  let curve = curves.get(key);
  if (!curve) {
    const system = systemById(id);
    const { first, last } = transitSpan(system, { rings });
    const middle = system.moon ? -system.moon.offset / speedOf(id) / 2 : 0;
    // The moments are closer together at every contact, where the depth begins to grow fastest for
    // a given time, so that the drawn curve has no large step there. Between two contacts they
    // follow a cosine, closest at both ends. Each is still computed from the overlap of the discs.
    const contacts = contactsOf(id, rings).map((mark) => mark.time);
    const knots = [...new Set([first, ...contacts, last])].sort((a, b) => a - b);
    const between = [
      ...knots.slice(0, -1).flatMap((from, k) => {
        const to = knots[k + 1];
        const n = Math.max(LEAST_PER_PART, Math.round((SAMPLES * (to - from)) / (last - first)));
        return Array.from(
          { length: n },
          (_, i) => from + ((to - from) * (1 - Math.cos((Math.PI * i) / n))) / 2,
        );
      }),
      last,
    ];
    const times = [
      ...new Set([axis.from * HOUR, ...between, ...contacts, 0, middle, axis.to * HOUR]),
    ].sort((a, b) => a - b);
    const depths = times.map((time) => depthAt(system, time, { rings }));
    curve = Object.freeze({
      times: Object.freeze(times),
      depths: Object.freeze(depths),
      max: Math.max(...depths),
    });
    curves.set(key, curve);
  }
  return curve;
}

/** Digits after the point of a depth in percent: three significant figures for other stars. */
const PERCENT_DIGITS = Object.freeze({ 'hd-209458-b': 2, 'gj-1214-b': 2, 'toi-1075-b': 3 });

/**
 * @typedef {object} Input
 * @property {string} [system]
 * @property {number} [progress] How far the run has gone, 0 to 1.
 * @property {boolean} [rings] Whether the rings are there, where the system has them.
 * @property {boolean} [enlarged] Whether the enlarged view of the curve is asked for.
 * @property {boolean} [commonAxis] Whether the time axis of the group is asked for, not the fitted one.
 * @property {boolean} [measurements] Whether the simulated measurements are asked for.
 * @property {'ground' | 'space'} [precision] The telescope of the simulated measurements.
 * @property {boolean} [reducedMotion]
 */

/** Everything the page shows. @param {Input} input */
export function computeState({
  system: id = DEFAULT_SYSTEM,
  progress = 0,
  rings = true,
  enlarged = false,
  commonAxis = false,
  measurements = false,
  precision = 'ground',
  reducedMotion = false,
}) {
  if (!PRECISIONS.includes(precision)) throw new RangeError(`no telescope "${precision}"`);
  const system = systemById(id);
  if (!(progress >= 0 && progress <= 1)) {
    throw new RangeError(`progress must lie in 0 to 1, got ${progress}`);
  }
  const canRing = Boolean(system.ring);
  const withRings = canRing && rings;
  const canEnlarge = id === ENLARGEABLE;
  const run = runOf(id);
  const time = run.start + progress * (run.end - run.start);
  const depth = depthAt(system, time, { rings: withRings });
  const axis = axisOf(id, commonAxis);
  const curve = curveOf(id, withRings, axis);
  const speed = speedOf(id);
  const span = transitSpan(system, { rings: withRings });
  const finished = progress >= 1;
  // With the measurements on, the depth axis is linear and fitted to the option and the telescope,
  // whatever else is asked: the enlarged view is that kind of axis already.
  const measuring = measurements;
  const everyDot = measuring ? measurementsOf(id, withRings, axis, precision) : [];
  const dots = everyDot.filter((dot) => dot.time <= time);
  const { sigma } = PRECISION[precision];
  const fitted = measuring ? fittedAxis(curve.max, sigma) : null;
  const means = hourlyMeans(everyDot).filter((mean) => mean.to <= time);

  /** @type {'ready' | 'before' | 'transit' | 'after' | 'finished'} */
  let phase = 'transit';
  if (finished) phase = 'finished';
  else if (progress === 0) phase = 'ready';
  else if (time < span.first) phase = 'before';
  else if (time > span.last) phase = 'after';

  return {
    system: id,
    group: group(id),
    illustrative: Boolean(system.illustrative),
    progress,
    time,
    run,
    /** Half the common time axis of the group, hours. */
    axisHours: AXIS_HOURS[group(id)],
    axis,
    /** The contacts with the star's edge, each a point of the curve. */
    marks: contactsOf(id, withRings).map((mark) => ({
      ...mark,
      depth: depthAt(system, mark.time, { rings: withRings }),
    })),
    hoursPerSecond: HOURS_PER_SECOND[group(id)],
    canRing,
    rings: withRings,
    canEnlarge,
    enlarged: canEnlarge && enlarged,
    starRadius: system.star.radius,
    planetRadius: system.planet.radius,
    ratio: system.planet.radius / system.star.radius,
    speed,
    duration: centralDuration(system.star.radius, speed),
    scene: sceneAt(system, time, { rings: withRings }),
    depth,
    brightness: 1 - depth,
    maxDepth: curve.max,
    curve,
    measuring,
    /** The linear depth axis fitted to the option and the telescope; null with the dots off. */
    fitted,
    /** The mean of each whole hour of measurements, once the hour is over. */
    means,
    /** The dimming by the Moon alone, where there is one (the ratio of the areas). */
    moonStep: system.moon ? (system.moon.radius / system.star.radius) ** 2 : null,
    measurement: {
      /** Whether the switch is on; the dots are drawn only while `measuring`. */
      asked: measurements,
      precision,
      sigma,
      /** The scatter of the mean of one hour, if the measurements are independent. */
      hourSigma: sigma / Math.sqrt(PER_HOUR),
      perHour: PER_HOUR,
      interval: MEASURE_INTERVAL,
      cutoff: CUTOFF,
    },
    /** The measurements reached so far: model value, scatter in sigmas, and the sum. */
    dots,
    percentDigits: PERCENT_DIGITS[/** @type {keyof typeof PERCENT_DIGITS} */ (id)] ?? 4,
    phase,
    finished,
    canStep: reducedMotion && !finished,
  };
}

/**
 * The places a step goes to, as parts of the run: where the planet and the moon touch the edge of
 * the star from outside and from inside, where the outer ring does if the rings are there, where
 * the planet passes the middle, and the end.
 * @param {string} id
 * @param {{ rings?: boolean }} [options]
 */
export function milestones(id, { rings = true } = {}) {
  const system = systemById(id);
  const run = runOf(id);
  const speed = speedOf(id);
  const star = system.star.radius;
  const bodies = [{ offset: 0, radius: system.planet.radius }];
  if (system.moon) bodies.push(system.moon);
  if (system.ring && rings) {
    bodies.push({ offset: 0, radius: Math.max(...system.ring.bands.map((b) => b.outer)) });
  }
  const times = [
    0,
    ...bodies.flatMap(({ offset, radius }) =>
      [-star - radius, -star + radius, star - radius, star + radius].map(
        (x) => (x - offset) / speed,
      ),
    ),
  ];
  const parts = times.map((time) => (time - run.start) / (run.end - run.start));
  return [...new Set([...parts, 1])].sort((a, b) => a - b);
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2).
 * @param {Input} parameters
 * @param {number} n
 * @param {number} fps
 */
export function frameState({ system = DEFAULT_SYSTEM, progress = 0, ...rest }, n, fps) {
  const moved = Math.min(progress + (n / fps) * rateOf(system), 1);
  return computeState({ ...rest, system, progress: moved });
}

/** The clock of this page: one run, from its start, at the speed of the default system. */
export function createSimulationClock() {
  return createClock({ endTime: 1, rate: rateOf(DEFAULT_SYSTEM) });
}

/** @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options */
export function createSession({ clock, reducedMotion = false }) {
  const defaults = () => ({
    system: DEFAULT_SYSTEM,
    rings: true,
    enlarged: false,
    commonAxis: false,
    measurements: false,
    precision: /** @type {'ground' | 'space'} */ ('ground'),
  });
  let parameters = defaults();
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    for (const listener of [...listeners]) listener();
  };
  clock.subscribe(() => {
    if (!changing) emit();
  });

  /**
   * Takes new parameters and runs the operations on the clock as one change.
   * @param {Partial<ReturnType<typeof defaults>>} changed
   * @param {() => void} [operations]
   */
  function take(changed, operations = () => {}) {
    parameters = { ...parameters, ...changed };
    changing = true;
    operations();
    changing = false;
    emit();
  }

  const getState = () => computeState({ ...parameters, progress: clock.time, reducedMotion });

  /** @param {string} id */
  const restart = (id) => () => {
    clock.setRate(rateOf(id));
    clock.reset();
  };

  /** @param {number} progress */
  const scrub = (progress) => clock.seek(progress);

  return {
    getState,

    /**
     * Another system: its run starts afresh, with its rings and without the enlarged view. The
     * time axis stays as chosen, so that the durations of several systems can be compared.
     */
    select(/** @type {string} */ id) {
      systemById(id);
      take({ system: id, rings: true, enlarged: false }, restart(id));
    },

    setCommonAxis(/** @type {boolean} */ commonAxis) {
      take({ commonAxis });
    },

    setMeasurements(/** @type {boolean} */ measurements) {
      take({ measurements });
    },

    setPrecision(/** @type {'ground' | 'space'} */ precision) {
      if (!PRECISIONS.includes(precision)) throw new RangeError(`no telescope "${precision}"`);
      take({ precision });
    },

    setRings(/** @type {boolean} */ rings) {
      take({ rings });
    },

    setEnlarged(/** @type {boolean} */ enlarged) {
      take({ enlarged });
    },

    scrub,

    /** The learner drags the planet to `x`, metres from the middle of the star. */
    dragTo(/** @type {number} */ x) {
      const { run, speed } = getState();
      scrub(Math.min(Math.max((x / speed - run.start) / (run.end - run.start), 0), 1));
    },

    /** Moves on to the next milestone (reduced motion). */
    step() {
      if (!getState().canStep) return;
      const next = milestones(parameters.system, parameters).find((p) => p > clock.time + 1e-9);
      clock.seek(next ?? 1);
    },

    /** Moves time on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
    },

    reset() {
      take(defaults(), restart(DEFAULT_SYSTEM));
    },

    /** @param {() => void} listener @returns {() => void} Unsubscribe. */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
