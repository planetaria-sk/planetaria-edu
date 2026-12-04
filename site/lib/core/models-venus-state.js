/**
 * The state of the Venus scene of SIM-009: what Venus looks like from the Earth in the model
 * with the Sun in the middle and in Ptolemy's arrangement, over one synodic period from a
 * superior conjunction to the next. A pure function of the parameters.
 */

import { separationAt } from '../physics/circular-models.js';
import { synodicPeriod } from '../physics/circular-retrograde.js';
import { SECONDS_PER_DAY as DAY } from '../physics/constants.js';
import {
  VENUS_PAIR,
  greatestElongation,
  heliocentricInner,
  ptolemaicInner,
  seenFrom,
} from '../physics/venus-phase.js';

/** The window of the scene, s. */
export const VENUS_WINDOW = synodicPeriod(VENUS_PAIR.earth, VENUS_PAIR.planet);
/** The positions of the time scrub: steps of nearly a day, one of them the middle. */
export const VENUS_SCRUB_STEPS = 584;
export const VENUS_DEFAULT_SPEED = 20;
/** The strip of phases: discs at equal steps of the cycle, both ends included. */
const STRIP_DISCS = 9;

const greatest = greatestElongation(VENUS_PAIR);
/** The instants a step of the reduced-motion mode visits, s. */
export const VENUS_STOPS = Object.freeze([
  greatest.first,
  VENUS_WINDOW / 2,
  greatest.second,
  VENUS_WINDOW,
]);

/** @typedef {'ready' | 'cycle' | 'finished'} Phase */
/** @typedef {{ lit: number, size: number, east: boolean }} Appearance */

/** @param {number} time */
const helioSeen = (time) => {
  const { earth, planet } = heliocentricInner(VENUS_PAIR, time);
  return seenFrom({ observer: earth, sun: [0, 0], planet });
};
/** @param {number} time */
const geoSeen = (time) => {
  const { sun, planet } = ptolemaicInner(VENUS_PAIR, time);
  return seenFrom({ observer: [0, 0], sun, planet });
};
const SEEN = { helio: helioSeen, geo: geoSeen };
/** The distance at the inferior conjunction, where each model has Venus nearest. */
const NEAREST = {
  helio: helioSeen(VENUS_WINDOW / 2).distance,
  geo: geoSeen(VENUS_WINDOW / 2).distance,
};

/**
 * What one model has the Earth see at one instant.
 * @param {'helio' | 'geo'} model
 * @param {number} time
 * @returns {Appearance} The lit fraction, the apparent size as a share of the largest in that
 *   model, and whether Venus stands east of the Sun.
 */
function appearance(model, time) {
  const { lit, distance, elongation } = SEEN[model](time);
  return { lit, size: NEAREST[model] / distance, east: elongation >= 0 };
}

/** @param {'helio' | 'geo'} model */
const stripOf = (model) =>
  Array.from({ length: STRIP_DISCS }, (_, i) => {
    const offset = (i / (STRIP_DISCS - 1)) * VENUS_WINDOW;
    return { offset, days: offset / DAY, ...appearance(model, offset) };
  });

/** @type {{ helio: ReturnType<typeof stripOf>, geo: ReturnType<typeof stripOf> } | undefined} */
let strips;

/**
 * @param {{ offset: number, speedDays?: number, reducedMotion?: boolean }} input `offset` is
 *   the time from the superior conjunction at the start, s.
 */
export function computeVenusState({
  offset,
  speedDays = VENUS_DEFAULT_SPEED,
  reducedMotion = false,
}) {
  const within = Math.min(VENUS_WINDOW, Math.max(0, offset));
  const helio = heliocentricInner(VENUS_PAIR, within);
  strips ??= { helio: stripOf('helio'), geo: stripOf('geo') };
  /** @type {Phase} */
  let phase = 'cycle';
  if (within === 0) phase = 'ready';
  if (within === VENUS_WINDOW) phase = 'finished';
  return {
    scene: /** @type {const} */ ('venus'),
    offset: within,
    days: within / DAY,
    phase,
    helio,
    geo: ptolemaicInner(VENUS_PAIR, within),
    /** The angle between the Sun and Venus seen from the Earth, the same in both models. */
    separation: separationAt(helio.earth, [0, 0], helio.planet),
    models: { helio: appearance('helio', within), geo: appearance('geo', within) },
    strip: strips,
    nearest: Math.round((within / VENUS_WINDOW) * (STRIP_DISCS - 1)),
    speedDays,
    canStep: reducedMotion && within < VENUS_WINDOW,
  };
}
