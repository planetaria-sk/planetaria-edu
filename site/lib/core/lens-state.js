/**
 * The state of SIM-008, one point-mass lens: its presets, the sweep of the source across the
 * line of sight, and the session of the page. Every value shown comes from the models.
 *
 * Time is the time of the sweep in seconds, and it is the position of the source: it moves at a
 * steady rate from `SWEEP_HALF` Einstein radii on one side to as far on the other. Offsets are
 * counted in the Einstein radius of the preset at its own mass, which the mass control does not
 * change; the source keeps its angle and its size when the mass changes.
 */
import { createClock } from './clock.js';
import { PARSEC, SUN_GM } from '../physics/constants.js';
import { angularDiameterDistance } from '../physics/flat-cosmology.js';
import {
  einsteinRadius,
  imageAngles,
  imageOutlines,
  sourceBrightening,
} from '../physics/point-lens.js';

const KILOPARSEC = 1000 * PARSEC;
const MEGAPARSEC = 1e6 * PARSEC;

/**
 * The flat cosmology in which the sources of the far presets state their distances: H0 =
 * 70 km/s/Mpc, a matter density of 0.3 (arXiv:1605.03938 and arXiv:astro-ph/0612165).
 */
export const COSMOLOGY = Object.freeze({ h0: 70000 / MEGAPARSEC, omegaM: 0.3 });

/** The radius of the source, in Einstein radii of the preset at its own mass. */
export const SOURCE_RADIUS = 0.15;
/** How far to each side of the lens the sweep goes, in the same unit. */
export const SWEEP_HALF = 2;
/** The sweep on screen, s. Not the time of any real event. */
export const SWEEP_DURATION = 20;
/** The mass control, as a factor on the mass of the preset. */
export const MASS_FACTOR_RANGE = Object.freeze({ min: 0.25, max: 4 });
/** Where the stepped mode of reduced motion stops: far, first arcs, ring, and back. */
export const STEP_OFFSETS = Object.freeze([-2, -0.4, 0, 0.4, 2]);

/** @param {number} time s @returns {number} The offset of the source. */
export const offsetAt = (time) => SWEEP_HALF * ((2 * time) / SWEEP_DURATION - 1);
/** @param {number} offset @returns {number} s */
export const timeOfOffset = (offset) => ((offset / SWEEP_HALF + 1) * SWEEP_DURATION) / 2;

/** The page opens with the source one Einstein radius to one side: two images in plain view. */
export const START_TIME = timeOfOffset(-1);

/** @typedef {'star' | 'galaxy' | 'cluster'} Preset */

/**
 * @param {number} mass Solar masses.
 * @param {{ dl: number, ds: number, dls: number }} distances m
 */
const preset = (mass, distances) =>
  Object.freeze({
    mass,
    ...distances,
    einstein: einsteinRadius({ gm: mass * SUN_GM, ...distances }),
  });

/** A lens whose distances follow from two redshifts. */
const farPreset = (
  /** @type {number} */ mass,
  /** @type {number} */ zLens,
  /** @type {number} */ zSource,
) =>
  Object.freeze({
    zLens,
    zSource,
    ...preset(mass, {
      dl: angularDiameterDistance(zLens, COSMOLOGY),
      ds: angularDiameterDistance(zSource, COSMOLOGY),
      dls: angularDiameterDistance(zSource, COSMOLOGY, zLens),
    }),
  });

/** The documented lenses (docs/models/point-lens.md gives each source). */
export const PRESETS = Object.freeze({
  // A typical microlensing event towards the middle of our Galaxy (arXiv:1002.0332).
  star: preset(0.3, { dl: 4 * KILOPARSEC, ds: 8 * KILOPARSEC, dls: 4 * KILOPARSEC }),
  // The galaxy of the ring IAC J010127-334319 (arXiv:1605.03938).
  galaxy: farPreset(1.86e12, 0.581, 1.165),
  // The mass of Abell 1689 inside 45 arcsec (arXiv:astro-ph/0612165), a source at z = 2.
  cluster: farPreset(1.91e14, 0.18, 2),
});

/** @type {readonly Preset[]} */
export const PRESET_IDS = Object.freeze(['star', 'galaxy', 'cluster']);
/** @type {Preset} */
export const DEFAULT_PRESET = 'galaxy';

/** @param {string} id */
function presetOf(id) {
  if (!Object.hasOwn(PRESETS, id)) throw new RangeError(`unknown lens preset "${id}"`);
  return PRESETS[/** @type {Preset} */ (id)];
}

/**
 * @param {{
 *   preset?: string, time?: number, massFactor?: number, undeflected?: boolean,
 *   reducedMotion?: boolean,
 * }} [parameters]
 */
export function computeState({
  preset: id = DEFAULT_PRESET,
  time = START_TIME,
  massFactor = 1,
  undeflected = true,
  reducedMotion = false,
} = {}) {
  const lens = presetOf(id);
  const { min, max } = MASS_FACTOR_RANGE;
  if (!(massFactor >= min && massFactor <= max)) {
    throw new RangeError(`the mass factor lies between ${min} and ${max}, got ${massFactor}`);
  }
  const at = Math.min(Math.max(time, 0), SWEEP_DURATION);
  const offset = offsetAt(at);
  const mass = lens.mass * massFactor;
  const thetaE = einsteinRadius({ gm: mass * SUN_GM, dl: lens.dl, ds: lens.ds, dls: lens.dls });
  const thetaRatio = thetaE / lens.einstein;
  const beta = offset * lens.einstein;
  // In Einstein radii of the preset, in which the pictures are drawn.
  const source = { beta: offset, radius: SOURCE_RADIUS, thetaE: thetaRatio };
  return {
    preset: /** @type {Preset} */ (id),
    time: at,
    offset,
    massFactor,
    mass,
    distances: { dl: lens.dl, ds: lens.ds, dls: lens.dls },
    thetaE,
    thetaE0: lens.einstein,
    thetaRatio,
    beta,
    u: beta / thetaE,
    images: imageAngles(beta, thetaE),
    outlines: imageOutlines(source),
    brightening: sourceBrightening(source),
    undeflected,
    canStep: reducedMotion && at < SWEEP_DURATION,
  };
}

/**
 * The state of video frame n: the parameters, with the sweep moved on from their time.
 * @param {Parameters<typeof computeState>[0]} parameters
 * @param {number} n
 * @param {number} fps
 */
export function frameState(parameters, n, fps) {
  return computeState({ ...parameters, time: (parameters?.time ?? START_TIME) + n / fps });
}

export function createSimulationClock() {
  return createClock({ initialTime: 0, startTime: START_TIME, endTime: SWEEP_DURATION });
}

/**
 * @param {{ clock: import('./clock.js').Clock, reducedMotion?: boolean }} options
 */
export function createSession({ clock, reducedMotion = false }) {
  /** @type {string} */
  let chosen = DEFAULT_PRESET;
  let massFactor = 1;
  let undeflected = true;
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

  const getState = () =>
    computeState({ preset: chosen, time: clock.time, massFactor, undeflected, reducedMotion });

  return {
    getState,

    /** Another lens, at its own mass; the source stays. @param {string} next */
    choose(next) {
      presetOf(next);
      if (next === chosen) return;
      change(() => {
        chosen = next;
        massFactor = 1;
      });
    },

    /** @param {number} factor On the mass of the preset; held within the range. */
    setMass(factor) {
      if (!(factor > 0)) throw new RangeError(`the mass factor must be positive, got ${factor}`);
      change(() => {
        massFactor = Math.min(Math.max(factor, MASS_FACTOR_RANGE.min), MASS_FACTOR_RANGE.max);
      });
    },

    /** The learner places the source: the sweep stops there. @param {number} offset */
    setOffset(offset) {
      if (!Number.isFinite(offset))
        throw new RangeError(`the offset must be finite, got ${offset}`);
      change(() => {
        clock.pause();
        clock.seek(timeOfOffset(offset));
      });
    },

    /** Whether the source is also shown where it would be without the lens. @param {boolean} on */
    setUndeflected(on) {
      change(() => {
        undeflected = on;
      });
    },

    /** On to the next stop of the stepped mode (reduced motion). */
    step() {
      const state = getState();
      if (!state.canStep) return;
      const next = STEP_OFFSETS.find((offset) => offset > state.offset + 1e-9);
      clock.seek(next === undefined ? SWEEP_DURATION : timeOfOffset(next));
    },

    /** Moves the sweep on by dt real seconds; the frame driver feeds the page through this. */
    advance(/** @type {number} */ dt) {
      clock.advance(dt);
    },

    reset() {
      change(() => {
        chosen = DEFAULT_PRESET;
        massFactor = 1;
        undeflected = true;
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
