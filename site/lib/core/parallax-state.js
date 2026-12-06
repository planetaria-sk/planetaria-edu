/**
 * The state of SIM-013, stellar parallax: the star, the instrument, the time of the year and
 * the session of the page. Every value shown comes from the models.
 *
 * Time is counted in months from the moment the Earth stands towards the star as seen from the
 * Sun (orbit angle 0); it is not a calendar date. A year takes `SCREEN_SECONDS` on screen.
 * Distances of the controls are in parsecs; everything handed to the model is in SI units.
 */
import { createClock } from './clock.js';
import { PARSEC } from '../physics/constants.js';
import {
  apparentOffset,
  instrumentLimit,
  isMeasurable,
  orbitAsDrawn,
  parallaxAngle,
  pathShape,
  yearlyPath,
} from '../physics/parallax.js';
import { INSTRUMENTS, STARS } from '../physics/parallax-data.js';

const ARCSECOND = Math.PI / 648000;
const POLE = Math.PI / 2;

export const MONTHS = 12;
/** One year on screen, s. */
export const SCREEN_SECONDS = 12;
/** The page opens a quarter of the year in, the star at its farthest to one side. */
export const START_TIME = 3;
/** Where the stepped mode of reduced motion stops: the quarters of the year. */
export const STEP_TIMES = Object.freeze([0, 3, 6, 9, 12]);

/** @param {number} parallax rad @returns {number} The distance in parsecs, for the controls. */
const parsecsOf = (parallax) => ARCSECOND / parallax;

/** The distance slider, pc: from the nearest star to beyond the largest limit of an instrument. */
export const DISTANCE_RANGE = Object.freeze({ min: parsecsOf(STARS[0].parallax), max: 10000 });

/** Half the width of the telescope view without magnification, rad. */
export const FIELD_HALF_WIDTH = 2 * ARCSECOND;
/** The largest share of 1 arcsec x magnification the parallax may take: 0.45 of the half width. */
const FILL = 0.9;

/** Points of the path of one year. */
const SAMPLES = 96;
/** The radius at which the comparison of scale draws the orbit of the Earth, m. */
export const DRAWN_ORBIT = 0.01;

export const DEFAULTS = Object.freeze({
  preset: 'proxima',
  instrument: 'ground',
  secondParsecs: 10,
});

/** @param {number} time months @returns {number} The orbit angle of the Earth, rad. */
export const orbitAngleAt = (time) => (2 * Math.PI * time) / MONTHS;
/** @param {number} angle rad @returns {number} months, from 0 to 12 */
export const timeOfAngle = (angle) => {
  const turns = angle / (2 * Math.PI);
  return (turns - Math.floor(turns)) * MONTHS;
};

/**
 * The telescope view is magnified in powers of ten, never silently: the page states the factor.
 * @param {number} parallax rad, of the nearest star shown
 */
export function magnificationFor(parallax) {
  let factor = 1;
  while ((parallax / ARCSECOND) * factor * 10 <= FILL * (1 + 1e-9)) factor *= 10;
  return factor;
}

/**
 * @template {{ id: string }} T
 * @param {readonly T[]} list @param {string} id @param {string} what @returns {T}
 */
function byId(list, id, what) {
  const found = list.find((item) => item.id === id);
  if (!found) throw new RangeError(`unknown ${what} "${id}"`);
  return found;
}

/** @param {number} value @param {number} low @param {number} high */
const held = (value, low, high) => Math.min(Math.max(value, low), high);
/** @param {number} parsecs */
const heldDistance = (parsecs) => held(parsecs, DISTANCE_RANGE.min, DISTANCE_RANGE.max);

/**
 * One star at one moment.
 * @param {number} parsecs @param {number} latitude @param {number} time
 */
function starAt(parsecs, latitude, time) {
  const distance = parsecs * PARSEC;
  const parallax = parallaxAngle(distance);
  const at = (/** @type {number} */ t) =>
    apparentOffset({ distance, latitude, orbitAngle: orbitAngleAt(t) });
  const path = yearlyPath({ distance, latitude, samples: SAMPLES });
  const offset = at(time);
  const before = Math.ceil((time / MONTHS) * SAMPLES);
  return {
    parsecs,
    distance,
    parallax,
    shift: 2 * parallax,
    offset,
    path,
    traced: [...path.slice(0, before), offset],
  };
}

/**
 * Parameters of a state. `preset` names a star and gives its distance and latitude; `parsecs`
 * and `latitude` (rad) override them, and a state with either has no preset.
 * @param {{
 *   preset?: string | null, parsecs?: number, latitude?: number, time?: number,
 *   instrument?: string, allLimits?: boolean, marks?: boolean,
 *   second?: { parsecs: number } | null, secondParsecs?: number, reducedMotion?: boolean,
 * }} [parameters]
 */
export function computeState({
  preset,
  parsecs,
  latitude,
  time = START_TIME,
  instrument = DEFAULTS.instrument,
  allLimits = false,
  marks = false,
  second = null,
  secondParsecs = second?.parsecs ?? DEFAULTS.secondParsecs,
  reducedMotion = false,
} = {}) {
  const own = parsecs !== undefined || latitude !== undefined;
  const id = preset === undefined ? (own ? null : DEFAULTS.preset) : preset;
  const star = byId(STARS, id ?? DEFAULTS.preset, 'star');
  const distance = heldDistance(parsecs ?? parsecsOf(star.parallax));
  const beta = held(latitude ?? star.latitude, -POLE, POLE);
  const months = held(time, 0, MONTHS);
  const chosen = byId(INSTRUMENTS, instrument, 'instrument');
  const primary = starAt(distance, beta, months);
  const other = second && starAt(heldDistance(second.parsecs), beta, months);
  const magnification = magnificationFor(Math.max(primary.parallax, other?.parallax ?? 0));
  return {
    preset: id,
    ...primary,
    latitude: beta,
    shape: pathShape(beta),
    time: months,
    orbitAngle: orbitAngleAt(months),
    instrument: chosen.id,
    sigma: chosen.sigma,
    limit: instrumentLimit(chosen.sigma),
    measurable: isMeasurable(primary.parallax, chosen.sigma),
    allLimits,
    marks,
    second: other,
    /** Where the control of the second star stands, whether that star is shown or not. */
    secondParsecs: heldDistance(secondParsecs),
    magnification,
    fieldHalfWidth: FIELD_HALF_WIDTH / magnification,
    comparison: orbitAsDrawn(primary.distance, DRAWN_ORBIT),
    canStep: reducedMotion && months < MONTHS,
  };
}

/**
 * The state of video frame n: the parameters, with the year moved on from their time.
 * @param {Parameters<typeof computeState>[0]} parameters
 * @param {number} n
 * @param {number} fps
 */
export function frameState(parameters, n, fps) {
  const time = (parameters?.time ?? START_TIME) + ((n / fps) * MONTHS) / SCREEN_SECONDS;
  return computeState({ ...parameters, time });
}

export function createSimulationClock() {
  return createClock({
    initialTime: 0,
    startTime: START_TIME,
    endTime: MONTHS,
    rate: MONTHS / SCREEN_SECONDS,
  });
}

/** @param {number} value @param {string} name */
function assertFinite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite, got ${value}`);
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  const initial = () => ({
    /** @type {string | null} */
    preset: DEFAULTS.preset,
    /** @type {number | undefined} */
    parsecs: undefined,
    /** @type {number | undefined} */
    latitude: undefined,
    /** @type {string} */
    instrument: DEFAULTS.instrument,
    allLimits: false,
    marks: false,
    secondOn: false,
    /** @type {number} */
    secondParsecs: DEFAULTS.secondParsecs,
  });
  let chosen = initial();
  let changing = false;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const emit = () => {
    if (changing) return;
    for (const listener of [...listeners]) listener();
  };
  clock.subscribe(emit);

  /**
   * Runs several operations as one change: subscribers are told once.
   * @param {() => void} operations
   */
  function change(operations) {
    changing = true;
    operations();
    changing = false;
    emit();
  }
  /** @param {Partial<ReturnType<typeof initial>>} values */
  const set = (values) => change(() => Object.assign(chosen, values));

  const getState = () => {
    const { secondOn, secondParsecs, ...rest } = chosen;
    return computeState({
      ...rest,
      time: clock.time,
      second: secondOn ? { parsecs: secondParsecs } : null,
      secondParsecs,
      reducedMotion,
    });
  };

  /** @param {number} time months */
  function setTime(time) {
    assertFinite(time, 'the time');
    change(() => {
      clock.pause();
      clock.seek(time);
    });
  }

  return {
    getState,

    /** A real star: its distance and its place on the sky. @param {string} id */
    choose(id) {
      byId(STARS, id, 'star');
      set({ preset: id, parsecs: undefined, latitude: undefined });
    },

    /** @param {number} parsecs Held within the range of the slider. */
    setDistance(parsecs) {
      assertFinite(parsecs, 'the distance');
      const { latitude } = getState();
      set({ preset: null, parsecs: heldDistance(parsecs), latitude });
    },

    /** @param {number} latitude Ecliptic latitude of the star, rad. */
    setLatitude(latitude) {
      assertFinite(latitude, 'the latitude');
      const { parsecs } = getState();
      set({ preset: null, parsecs, latitude: held(latitude, -POLE, POLE) });
    },

    /** @param {string} id */
    setInstrument(id) {
      byId(INSTRUMENTS, id, 'instrument');
      set({ instrument: id });
    },

    /** Whether the limits of all four instruments are marked. @param {boolean} on */
    setAllLimits: (on) => set({ allLimits: on }),
    /** Whether the two positions six months apart are marked. @param {boolean} on */
    setMarks: (on) => set({ marks: on }),
    /** Whether a second star is shown. @param {boolean} on */
    setSecond: (on) => set({ secondOn: on }),

    /** @param {number} parsecs */
    setSecondDistance(parsecs) {
      assertFinite(parsecs, 'the distance');
      set({ secondParsecs: heldDistance(parsecs) });
    },

    /** The learner places the Earth: the year stops there. */
    setTime,

    /** @param {number} angle rad @returns {void} */
    setOrbitAngle(angle) {
      assertFinite(angle, 'the orbit angle');
      setTime(timeOfAngle(angle));
    },

    /** On to the next quarter of the year (reduced motion). */
    step() {
      if (!getState().canStep) return;
      const next = STEP_TIMES.find((time) => time > clock.time + 1e-9);
      clock.seek(next ?? MONTHS);
    },

    /** Moves the year on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
    },

    reset() {
      change(() => {
        chosen = initial();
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
