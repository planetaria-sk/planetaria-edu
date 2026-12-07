/**
 * The state of SIM-022, the cosmic distance ladder: the chosen object (or a free place on the
 * axis), the chosen rung, the uncertainty of each rung and what follows from them, and the
 * session of the page. Every value shown comes from the models; the worked examples call the
 * models of the pages that teach each method. Nothing here reads wall-clock time or the page.
 *
 * Distances are in metres, the position on the axis is log10 of the distance in metres, and the
 * uncertainties are in per cent of a distance.
 */
import { LIGHT_YEAR, PARSEC, SECONDS_PER_DAY, SPEED_OF_LIGHT } from '../physics/constants.js';
import {
  absoluteMagnitude,
  apparentMagnitude,
  distanceFromMagnitudes,
} from '../physics/cepheid.js';
import { comovingDistance } from '../physics/flat-cosmology.js';
import { distanceOfParallax } from '../physics/parallax.js';
import { STARS } from '../physics/parallax-data.js';
import {
  AXIS,
  COMA_SUPERNOVAE,
  COSMOLOGY,
  H0_EARLY,
  H0_LADDER,
  OBJECTS,
  PEAK_MAGNITUDE,
  REDSHIFTS,
  RUNG_IDS,
  SLIDER_RANGE,
  UNCERTAINTY,
} from '../physics/ladder-data.js';
import {
  accumulate,
  distanceFromModulus,
  distanceFromRedshift,
  distanceFromRoundTrip,
  rangeOf,
  rateRange,
  recessionSpeed,
  roundTripTime,
  scaleToMatch,
  topRung,
  chainTo,
  rungsReaching,
} from '../physics/ladder.js';
import { presetParameters } from './cepheid-state.js';

/** The page opens as the page on Cepheids does for the Andromeda galaxy. */
export const DEFAULTS = Object.freeze({ object: 'andromeda', rung: 'cepheids', step: 'ladder' });
/** The three steps of the page: what the ladder is, how each rung works, how errors climb. */
export const STEPS = Object.freeze(['ladder', 'rungs', 'errors']);
/** One press of an arrow key moves the marker this far, decades. */
export const KEY_STEP = 0.1;
/** A marker put this close to an object, in decades, is on it. */
export const SNAP = 0.06;
/** The time constant of the glide of the marker, s. */
const GLIDE = 0.12;
/** The glide ends when the marker is this close, decades. */
const ARRIVED = 1e-3;

const STARTS = Object.freeze(
  RUNG_IDS.map(
    (id) => /** @type {Record<string, { percent: number }>} */ (UNCERTAINTY)[id].percent,
  ),
);

/** @param {string} id */
function objectOf(id) {
  const found = OBJECTS.find((one) => one.id === id);
  if (!found) throw new RangeError(`unknown object "${id}"`);
  return found;
}

/** @param {string} rung */
function assertRung(rung) {
  if (!RUNG_IDS.includes(rung)) throw new RangeError(`unknown rung "${rung}"`);
}

/** @param {string} step */
function assertStep(step) {
  if (!STEPS.includes(step)) throw new RangeError(`unknown step "${step}"`);
}

/** @param {number[]} sigmas */
function assertSigmas(sigmas) {
  if (!Array.isArray(sigmas) || sigmas.length !== RUNG_IDS.length) {
    throw new RangeError(`one uncertainty for each of ${RUNG_IDS.length} rungs`);
  }
  for (const percent of sigmas) {
    if (!(percent >= SLIDER_RANGE.min && percent <= SLIDER_RANGE.max)) {
      throw new RangeError(
        `an uncertainty is from ${SLIDER_RANGE.min} to ${SLIDER_RANGE.max} per cent, got ${percent}`,
      );
    }
  }
}

/** @param {number} position */
const held = (position) => Math.min(Math.max(position, AXIS.min), AXIS.max);

/**
 * The worked example of each rung. Each is made by the model of the page that teaches the method
 * (SIM-013 parallax, SIM-007 Cepheids), by the platform's cosmology, or by the arithmetic of the
 * ladder; no number of another page is typed here but the cited ones in ladder-data.js.
 */
function makeExamples() {
  const moon = objectOf('moon').distance;
  const roundTrip = roundTripTime(moon);

  const star = STARS[0];
  const parallaxDistance = distanceOfParallax(star.parallax);

  // The star V1 of the Andromeda galaxy, as the preset of the page on Cepheids has it.
  const v1 = presetParameters('v1');
  const period = v1.periodB * SECONDS_PER_DAY;
  const absolute = absoluteMagnitude(period);
  const cepheidDistance = v1.distanceB * PARSEC;
  const apparent = apparentMagnitude(absolute, cepheidDistance);

  const peak = PEAK_MAGNITUDE.value;
  const z = REDSHIFTS.hubbleFlowFirst;
  const speed = recessionSpeed(z);
  return Object.freeze({
    radar: Object.freeze({
      object: 'moon',
      distance: moon,
      roundTrip,
      found: distanceFromRoundTrip(roundTrip),
    }),
    parallax: Object.freeze({
      star: star.id,
      parallax: star.parallax,
      error: star.error,
      distance: parallaxDistance,
    }),
    cepheids: Object.freeze({
      object: 'andromeda',
      periodDays: v1.periodB,
      absolute,
      apparent,
      modulus: apparent - absolute,
      distance: cepheidDistance,
      found: distanceFromMagnitudes(apparent, absolute),
    }),
    supernovae: Object.freeze({
      object: 'coma',
      apparent: COMA_SUPERNOVAE.magnitude,
      absolute: peak,
      modulus: COMA_SUPERNOVAE.magnitude - peak,
      distance: distanceFromModulus(COMA_SUPERNOVAE.magnitude, peak),
      published: objectOf('coma').distance,
    }),
    redshift: Object.freeze({
      z,
      speed,
      h0: COSMOLOGY.h0,
      distance: distanceFromRedshift(z, COSMOLOGY.h0),
      full: comovingDistance(z, COSMOLOGY),
    }),
  });
}

const EXAMPLES = makeExamples();
/** The worked example of every rung, in SI units. */
export const examples = () => EXAMPLES;

/**
 * Everything the page shows. `object` names an object; otherwise `position` is a place on the
 * axis (within `SNAP` of an object it is that object); otherwise the page opens on its default.
 * `shown` is where the marker is drawn while it glides.
 * @param {{
 *   object?: string, position?: number, rung?: string, step?: string, sigmas?: number[],
 *   shown?: number,
 * }} input
 */
export function computeState({
  object,
  position,
  rung = DEFAULTS.rung,
  step = DEFAULTS.step,
  sigmas = [...STARTS],
  shown,
}) {
  assertRung(rung);
  assertStep(step);
  assertSigmas(sigmas);
  /** @type {{ id: string | null, distance: number, position: number }} */
  let place;
  if (object === undefined && position === undefined) object = DEFAULTS.object;
  if (object !== undefined) {
    const one = objectOf(object);
    place = { id: one.id, distance: one.distance, position: Math.log10(one.distance) };
  } else {
    const at = held(/** @type {number} */ (position));
    const near = OBJECTS.find((one) => Math.abs(Math.log10(one.distance) - at) <= SNAP);
    place = near
      ? { id: near.id, distance: near.distance, position: Math.log10(near.distance) }
      : { id: null, distance: 10 ** at, position: at };
  }

  const accumulated = accumulate(sigmas);
  const top = topRung(place.distance);
  const uncertainty = top ? accumulated[RUN_INDEX(top)] : 0;
  const ladder = accumulated[accumulated.length - 1];
  const rates = rateRange(H0_LADDER.value, ladder);
  const scaleNeeded = scaleToMatch(H0_LADDER.value, H0_EARLY.value);
  const marker = shown ?? place.position;

  return {
    objectId: place.id,
    position: place.position,
    shown: marker,
    animating: marker !== place.position,
    distance: place.distance,
    rung,
    step,
    example: EXAMPLES[/** @type {keyof typeof EXAMPLES} */ (rung)],
    sigmas: [...sigmas],
    starts: [...STARTS],
    accumulated,
    reaching: rungsReaching(place.distance),
    top,
    chain: top ? chainTo(top) : [],
    uncertainty,
    range: rangeOf(place.distance, uncertainty),
    panel: {
      parsecs: place.distance / PARSEC,
      lightYears: place.distance / LIGHT_YEAR,
      kilometres: place.distance / 1000,
      lightSeconds: place.distance / SPEED_OF_LIGHT,
    },
    rate: {
      ladder: H0_LADDER,
      early: H0_EARLY,
      share: ladder / 100,
      low: rates.low,
      high: rates.high,
      scaleNeeded,
      percentNeeded: 100 * (scaleNeeded - 1),
      reachesEarly:
        rates.low <= H0_EARLY.value + H0_EARLY.error &&
        rates.high >= H0_EARLY.value - H0_EARLY.error,
    },
  };
}

/** @param {string} id */
const RUN_INDEX = (id) => RUNG_IDS.indexOf(id);

/**
 * The state of a frame, for video and for the tests: a pure function of the parameters, since
 * nothing on this page moves by itself and no frame differs from another.
 * @param {Parameters<typeof computeState>[0]} parameters
 */
export const frameState = (parameters) => computeState(parameters);

/**
 * @param {{ reducedMotion?: boolean }} [options] With reduced motion the marker goes at once.
 */
export function createSession({ reducedMotion = false } = {}) {
  /** @type {{ object: string | undefined, position: number, rung: string, step: string, sigmas: number[] }} */
  let set;
  let shown = 0;
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const state = () => computeState({ ...set, shown });
  const arrive = () => {
    shown = set.position;
  };

  /** @param {Partial<typeof set>} change @param {boolean} [moved] */
  function apply(change, moved = false) {
    const next = { ...set, ...change };
    const checked = computeState(next);
    set = {
      object: checked.objectId ?? undefined,
      position: checked.position,
      rung: next.rung,
      step: next.step,
      sigmas: next.sigmas,
    };
    if (moved && reducedMotion) arrive();
    for (const listener of listeners) listener();
  }

  function reset() {
    const start = computeState({});
    set = {
      object: start.objectId ?? undefined,
      position: start.position,
      rung: start.rung,
      step: start.step,
      sigmas: [...STARTS],
    };
    arrive();
    for (const listener of listeners) listener();
  }
  reset();

  return {
    getState: state,
    /** @param {() => void} listener @returns {() => void} */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** @param {string} id */
    chooseObject: (id) =>
      apply({ object: id, position: objectOf(id) && Math.log10(objectOf(id).distance) }, true),
    /** @param {string} rung */
    chooseRung: (rung) => apply({ rung }),
    /** @param {string} step */
    chooseStep: (step) => apply({ step }),
    /** @param {string} rung @param {number} percent */
    setUncertainty(rung, percent) {
      assertRung(rung);
      const sigmas = [...set.sigmas];
      sigmas[RUN_INDEX(rung)] = percent;
      apply({ sigmas });
    },
    /** Puts the marker on the axis; near an object it is that object. @param {number} position */
    setPosition: (position) => apply({ object: undefined, position: held(position) }, true),
    /** @param {number} decades */
    moveBy: (decades) => apply({ object: undefined, position: held(set.position + decades) }, true),
    /** Lets the marker glide. Nothing else changes with time. @param {number} dt s */
    advance(dt) {
      if (shown === set.position) return;
      shown += (set.position - shown) * (1 - Math.exp(-dt / GLIDE));
      if (Math.abs(set.position - shown) < ARRIVED) arrive();
      for (const listener of listeners) listener();
    },
    reset,
  };
}
