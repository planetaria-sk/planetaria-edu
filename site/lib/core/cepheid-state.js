/**
 * State and time progression of SIM-007, Cepheids and distance.
 *
 * `computeState` is a pure function of simulation time and the parameters of the two model stars.
 * A session holds the parameters and drives the injected clock. Nothing here reads wall-clock time
 * or touches the page.
 *
 * Both stars run on one clock and are at maximum light at the start. Periods are chosen in days
 * and distances in parsecs; everything computed from them goes to the model in SI units.
 */

import { PARSEC, SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import {
  PL_CALIBRATION,
  absoluteMagnitude,
  apparentMagnitude,
  distanceRatioFromBrightness,
  fluxRatio,
  lightCurveExtent,
  luminosityRatio,
  magnitudeOffset,
} from '../physics/cepheid.js';
import { PLACES, placeOf } from '../physics/places.js';
import { createClock } from './clock.js';

/** Periods, days. */
export const PERIOD_RANGE = Object.freeze({ min: 2, max: 60, step: 0.1 });
/** Distances of each star, parsecs: A stays in the Milky Way, B may be as far as Andromeda. */
export const DISTANCE_LIMITS = Object.freeze({
  a: Object.freeze({ min: 500, max: 20000 }),
  b: Object.freeze({ min: 500, max: 1e6 }),
});
/** The whole range of distances, parsecs. */
export const DISTANCE_RANGE = Object.freeze({ min: 500, max: 1e6 });
/** The positions of the logarithmic distance slider: a thousand times log10 of the parsecs. */
export const DISTANCE_POSITIONS = Object.freeze({ min: 2699, max: 6000 });
export const DISTANCE_POSITIONS_OF = Object.freeze({
  a: Object.freeze({ min: 2699, max: 4301 }),
  b: DISTANCE_POSITIONS,
});

/** The length of a run, s: two of the longest periods. */
export const RUN = 120 * DAY;
/** The time scales the learner can choose, simulated days per real second. */
export const SPEEDS = Object.freeze([1, 2, 5, 10]);
export const DEFAULT_SPEED = 2;
/** With reduced motion time goes in steps of this length, s, at this many days a second. */
export const STEP = DAY / 2;
export const STEPPED_SPEED = 1;

/** The apparent magnitudes the chart shows as long as both curves lie between them. */
export const DEFAULT_AXIS = Object.freeze({ bright: 4, faint: 12 });
/**
 * When the mean magnitudes of the two stars differ by more than this, the chart is broken into two
 * bands, one for each star (owner, 2026-12-06): one scale would leave both curves nearly flat.
 */
export const BREAK_DIFFERENCE = 3;
/** The span of each band, magnitudes: whole, and enough for a whole curve (under 0.8 mag). */
export const BAND_SPAN = 2;

/**
 * The one mapping from flux to drawn brightness (SIM-007.10), for both stars and every setting,
 * as amended by the owner on 2026-12-05. It is the opacity of the fixed shape of a star on the
 * stage, in two parts of the same form for both stars:
 *
 * - the mean of a star: `floor + span * x / (1 + x)`, with x the root of the mean flux relative to
 *   that of a star of magnitude `half`. Strictly monotonic in the flux, between `floor` and
 *   `floor + span`, so that the faintest settings of the page stay in view;
 * - the swing about that mean: `gain` of the scale for each magnitude the star is brighter than
 *   its own mean, so that the pulsation of a distant star is as plain as that of a near one.
 *
 * The swing on the screen is therefore exaggerated against the true range of the flux, which the
 * table gives. The result is held between 0 and 1.
 */
export const BRIGHTNESS = Object.freeze({
  half: 7,
  exponent: 0.5,
  floor: 0.5,
  span: 0.3,
  gain: 0.6,
});

/**
 * @param {number} magnitude Apparent magnitude of the star now.
 * @param {number} [mean] Its mean apparent magnitude; without it the star is at its mean.
 * @returns {number} Between 0 and 1.
 */
export function drawnBrightness(magnitude, mean = magnitude) {
  const x = fluxRatio(mean, BRIGHTNESS.half) ** BRIGHTNESS.exponent;
  const level =
    BRIGHTNESS.floor + (BRIGHTNESS.span * x) / (1 + x) - BRIGHTNESS.gain * (magnitude - mean);
  return Math.min(Math.max(level, 0), 1);
}

/**
 * @typedef {{ periodA: number, periodB: number, distanceA: number, distanceB: number }} Stars
 * @typedef {'equal' | 'double' | 'tenfold' | 'periods' | 'flux' | 'smc' | 'andromeda' | 'v1'} Preset
 * @typedef {'a' | 'b'} Name
 */

/** The distance of B at which both stars of the last preset have one mean brightness, pc. */
const EQUAL_FLUX_DISTANCE =
  1000 * 10 ** ((absoluteMagnitude(5 * DAY) - absoluteMagnitude(30 * DAY)) / 5);

/** @type {Readonly<Record<Preset, Readonly<Stars>>>} */
const PRESET_STARS = Object.freeze({
  equal: Object.freeze({ periodA: 10, periodB: 10, distanceA: 1000, distanceB: 1000 }),
  double: Object.freeze({ periodA: 10, periodB: 10, distanceA: 1000, distanceB: 2000 }),
  tenfold: Object.freeze({ periodA: 10, periodB: 10, distanceA: 1000, distanceB: 10000 }),
  periods: Object.freeze({ periodA: 5, periodB: 30, distanceA: 1000, distanceB: 1000 }),
  flux: Object.freeze({
    periodA: 5,
    periodB: 30,
    distanceA: 1000,
    distanceB: EQUAL_FLUX_DISTANCE,
  }),
  // Leavitt's situation: stars at one distance, here that of the Magellanic Clouds.
  smc: Object.freeze({
    periodA: 10,
    periodB: 10,
    distanceA: 1000,
    distanceB: PLACES.smc.distance,
  }),
  andromeda: Object.freeze({
    periodA: 10,
    periodB: 10,
    distanceA: 1000,
    distanceB: PLACES.andromeda.distance,
  }),
  // Hubble's star V1 in Andromeda, with its published period of 31.4 days.
  v1: Object.freeze({
    periodA: 10,
    periodB: 31.4,
    distanceA: 1000,
    distanceB: PLACES.andromeda.distance,
  }),
});

export const PRESETS = /** @type {readonly Preset[]} */ (Object.freeze(Object.keys(PRESET_STARS)));
export const DEFAULT_PRESET = /** @type {Preset} */ ('flux');

/** @param {string} key @returns {Stars} */
export function presetParameters(key) {
  if (!Object.hasOwn(PRESET_STARS, key)) throw new RangeError(`unknown preset "${key}"`);
  return { ...PRESET_STARS[/** @type {Preset} */ (key)] };
}

/** The distance at a position of the slider, pc, to three figures. @param {number} position */
export function distanceOfPosition(position) {
  const distance = Number((10 ** (position / 1000)).toPrecision(3));
  return Math.min(Math.max(distance, DISTANCE_RANGE.min), DISTANCE_RANGE.max);
}

/** The position of a distance on the slider. @param {number} distance pc */
export function positionOfDistance(distance) {
  return 1000 * Math.log10(distance);
}

/** @param {Stars & { daysPerSecond: number }} parameters */
function assertParameters(parameters) {
  const within = (
    /** @type {keyof typeof parameters} */ name,
    /** @type {{ min: number, max: number }} */ { min, max },
  ) => {
    const v = parameters[name];
    if (!(v >= min && v <= max)) throw new RangeError(`${name} out of range: ${v}`);
  };
  within('periodA', PERIOD_RANGE);
  within('periodB', PERIOD_RANGE);
  within('distanceA', DISTANCE_LIMITS.a);
  within('distanceB', DISTANCE_LIMITS.b);
  if (!SPEEDS.includes(parameters.daysPerSecond)) {
    throw new RangeError(`time scale must be one of ${SPEEDS.join(', ')}`);
  }
}

/**
 * The apparent magnitude of a star at a time.
 * @param {{ period: number, apparentMean: number }} star
 * @param {number} time s
 */
export function magnitudeAt({ period, apparentMean }, time) {
  return apparentMean + magnitudeOffset(time / period);
}

/**
 * @param {number} periodDays
 * @param {number} distance pc
 * @param {number} time s
 */
function starAt(periodDays, distance, time) {
  const period = periodDays * DAY;
  const absoluteMean = absoluteMagnitude(period);
  const apparentMean = apparentMagnitude(absoluteMean, distance * PARSEC);
  const phase = time / period - Math.floor(time / period);
  const offset = magnitudeOffset(phase);
  const { min, max } = PL_CALIBRATION.samplePeriods;
  return {
    periodDays,
    period,
    distance,
    phase,
    absoluteMean,
    absoluteNow: absoluteMean + offset,
    apparentMean,
    apparentNow: apparentMean + offset,
    modulus: apparentMean - absoluteMean,
    level: drawnBrightness(apparentMean + offset, apparentMean),
    /** The period lies outside those of the stars the relation was found from. */
    extrapolated: period < min || period > max,
  };
}

/**
 * The magnitudes the chart shows: the default ones, widened to whole magnitudes only where a
 * whole curve would not fit between them. It follows the settings and never the time.
 * @param {{ apparentMean: number }[]} stars
 */
function axisOf(stars) {
  const { brightest, faintest } = lightCurveExtent();
  const means = stars.map((star) => star.apparentMean);
  const difference = Math.abs(means[0] - means[1]);
  if (difference > BREAK_DIFFERENCE) {
    // Each band starts at the whole magnitude under the brightest the star gets, and the same
    // span holds the whole curve, so the scale in magnitudes per px is one in both bands.
    const bands = stars
      .map((star, i) => ({
        name: /** @type {'a' | 'b'} */ (i === 0 ? 'a' : 'b'),
        from: Math.floor(star.apparentMean + brightest),
        to: Math.floor(star.apparentMean + brightest) + BAND_SPAN,
      }))
      .sort((p, q) => p.from - q.from);
    return {
      ...DEFAULT_AXIS,
      widened: false,
      broken: true,
      difference,
      bands,
    };
  }
  const bright = Math.min(DEFAULT_AXIS.bright, Math.floor(Math.min(...means) + brightest));
  const faint = Math.max(DEFAULT_AXIS.faint, Math.ceil(Math.max(...means) + faintest));
  return {
    bright,
    faint,
    widened: bright < DEFAULT_AXIS.bright || faint > DEFAULT_AXIS.faint,
    broken: false,
    difference,
    /** @type {{ name: 'a' | 'b', from: number, to: number }[]} */
    bands: [],
  };
}

/** @param {Stars} parameters @returns {Preset | null} */
function presetOf(parameters) {
  const names = /** @type {const} */ (['periodA', 'periodB', 'distanceA', 'distanceB']);
  return PRESETS.find((key) => names.every((n) => PRESET_STARS[key][n] === parameters[n])) ?? null;
}

/**
 * Everything the page shows, from the time and the parameters. With reduced motion the time shown
 * goes in whole steps.
 * @param {Partial<Stars> & { time?: number, daysPerSecond?: number, reducedMotion?: boolean }} input
 */
export function computeState({
  time = 0,
  reducedMotion = false,
  daysPerSecond = reducedMotion ? STEPPED_SPEED : DEFAULT_SPEED,
  periodA = PRESET_STARS[DEFAULT_PRESET].periodA,
  periodB = PRESET_STARS[DEFAULT_PRESET].periodB,
  distanceA = PRESET_STARS[DEFAULT_PRESET].distanceA,
  distanceB = PRESET_STARS[DEFAULT_PRESET].distanceB,
}) {
  const parameters = { periodA, periodB, distanceA, distanceB };
  assertParameters({ ...parameters, daysPerSecond });
  const clamped = Math.min(Math.max(time, 0), RUN);
  const shown = reducedMotion && clamped < RUN ? Math.floor(clamped / STEP + 1e-9) * STEP : clamped;
  const a = starAt(parameters.periodA, parameters.distanceA, shown);
  const b = starAt(parameters.periodB, parameters.distanceB, shown);
  const finished = shown >= RUN;
  return {
    time: shown,
    days: shown / DAY,
    ...parameters,
    preset: presetOf(parameters),
    places: { a: placeOf(parameters.distanceA), b: placeOf(parameters.distanceB) },
    daysPerSecond,
    reducedMotion,
    stars: { a, b },
    /** Of B to A, except the last: the ratio of the distances that brightness alone would give. */
    ratios: {
      luminosity: luminosityRatio(a.absoluteMean, b.absoluteMean),
      fluxMean: fluxRatio(b.apparentMean, a.apparentMean),
      fluxNow: fluxRatio(b.apparentNow, a.apparentNow),
      distance: b.distance / a.distance,
      distanceFromBrightness: distanceRatioFromBrightness(a.apparentMean, b.apparentMean),
      /** How many times fainter B is than A, by the mean flux. */
      fainterBy: 1 / fluxRatio(b.apparentMean, a.apparentMean),
      samePeriod: a.periodDays === b.periodDays,
    },
    axis: axisOf([a, b]),
    finished,
    canStep: reducedMotion && !finished,
  };
}

/**
 * The state at video frame `n`, computed directly from the parameters (PL-5.2), playing from
 * `time`.
 * @param {Parameters<typeof computeState>[0] & { preset?: string }} parameters
 * @param {number} n Frame index.
 * @param {number} fps
 */
export function frameState({ preset, time = 0, ...parameters }, n, fps) {
  const speed = parameters.daysPerSecond ?? DEFAULT_SPEED;
  return computeState({
    ...(preset ? presetParameters(preset) : {}),
    ...parameters,
    time: time + (n / fps) * speed * DAY,
  });
}

/** The clock of this page: one run from its start, at the default time scale. */
export function createSimulationClock() {
  return createClock({ initialTime: 0, endTime: RUN, rate: DEFAULT_SPEED * DAY });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  const defaultSpeed = reducedMotion ? STEPPED_SPEED : DEFAULT_SPEED;
  const defaults = () => ({
    ...presetParameters(DEFAULT_PRESET),
    daysPerSecond: defaultSpeed,
  });
  let parameters = defaults();
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const emit = () => {
    for (const listener of [...listeners]) listener();
  };

  clock.setRate(defaultSpeed * DAY);
  clock.subscribe(() => {
    if (!changing) emit();
  });

  const getState = () => computeState({ ...parameters, time: clock.time, reducedMotion });

  /**
   * Takes new parameters, refusing bad ones before anything changes; subscribers are told once.
   * @param {Partial<ReturnType<typeof defaults>>} changed
   * @param {() => void} [operations]
   */
  function take(changed, operations = () => {}) {
    const next = { ...parameters, ...changed };
    assertParameters(next);
    changing = true;
    parameters = next;
    operations();
    changing = false;
    emit();
  }

  /** @param {string} name @returns {'A' | 'B'} */
  const letter = (name) => {
    if (name !== 'a' && name !== 'b') throw new RangeError(`no star "${name}"`);
    return name === 'a' ? 'A' : 'B';
  };

  return {
    getState,
    /** @param {string} key */
    setPreset(key) {
      take(presetParameters(key));
    },
    /** @param {Name} star @param {number} days */
    setPeriod(star, days) {
      take({ [`period${letter(star)}`]: days });
    },
    /** @param {Name} star @param {number} distance pc */
    setDistance(star, distance) {
      take({ [`distance${letter(star)}`]: distance });
    },
    /**
     * Puts star B in a place: the Magellanic Clouds and Andromeda at their published distances;
     * the Milky Way at the distance of A, unless B is in it already.
     * @param {Name} star @param {string} place
     */
    setPlace(star, place) {
      if (letter(star) !== 'B') throw new RangeError('star A stays in the Milky Way');
      if (place === 'milkyWay') {
        const { distanceA, distanceB } = parameters;
        take(placeOf(distanceB) === 'milkyWay' ? {} : { distanceB: distanceA });
      } else if (place === 'smc' || place === 'andromeda') {
        take({ distanceB: PLACES[place].distance });
      } else {
        throw new RangeError(`no place "${place}"`);
      }
    },
    /** @param {number} days Simulated days per real second, one of `SPEEDS`. */
    setSpeed(days) {
      take({ daysPerSecond: days }, () => clock.setRate(days * DAY));
    },
    /** The learner drags through time. @param {number} time s */
    scrub(time) {
      clock.seek(time);
    },
    /** Moves on by one step (reduced motion). */
    step() {
      const state = getState();
      if (state.canStep) clock.seek(Math.min(state.time + STEP, RUN));
    },
    /** Moves time on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
    },
    reset() {
      take(defaults(), () => {
        clock.setRate(defaultSpeed * DAY);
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
