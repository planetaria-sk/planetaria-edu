/**
 * The day view of SIM-014 (part 1): the observer standing in a landscape, facing south at sunset on the autumn equinox,
 * with the angles of the horizon, the Sun and the Moon. A state is plain data: directions over the
 * horizon computed from the models, and the angles marked on them; the picture is made from it by
 * the renderer through one projection (SIM-014.4).
 */
import { DEGREE } from '../physics/angles.js';
import { moonAgeDays, phaseNameIndex } from '../physics/moon-face.js';
import { eclipticDirection, horizontalAt, sunLongitude } from '../physics/sky-position.js';
import { timeOfDate } from './calendar.js';

/** @typedef {import('../physics/dome.js').Horizontal} Horizontal */

/**
 * The observer: the latitude of the requirement; the longitude, 19.5 degrees east, is this page's
 * choice (the middle of Slovakia).
 */
export const SITE = Object.freeze({ latitude: 48.7 * DEGREE, longitude: 19.5 * DEGREE });

/**
 * Local time of both pictures, seconds ahead of universal time: Central European Summer Time on
 * 23 September 2026 (summer time runs from 29 March to 25 October 2026, last Sundays of those
 * months; Directive 2000/84/EC).
 */
export const LOCAL_OFFSET = 2 * 3600;

/** The direction faced: south. */
export const FACING = Math.PI;

/** The altitude of the Sun's middle over the horizon of the observer, rad. @param {number} time */
const sunAltitude = (time) =>
  horizontalAt(SITE.latitude, SITE.longitude, eclipticDirection(sunLongitude(time), time), time)
    .altitude;

/**
 * The time at which the Sun's middle sets on a day, found by halving the interval between noon and
 * eight in the evening, universal time. Seconds from J2000, to the whole second.
 * @param {number} year @param {number} month @param {number} day
 */
export function sunsetOn(year, month, day) {
  let early = timeOfDate(year, month, day) + 12 * 3600;
  let late = early + 8 * 3600;
  while (late - early > 0.5) {
    const middle = (early + late) / 2;
    if (sunAltitude(middle) > 0) early = middle;
    else late = middle;
  }
  return Math.round((early + late) / 2);
}

/**
 * The evening of the autumn equinox, 23 September 2026, at sunset: the Sun sets due west, the full
 * Moon rises due east and the Moon's path over the sky is low (the owner's choice, 2026-12-06,
 * after 20 March and 21 December were tried). Seconds from J2000.
 */
export const SUNSET = sunsetOn(2026, 9, 23);

export const DAY_STEPS = Object.freeze(['circle', 'half', 'quarter', 'phases']);
/** The angles from the Sun of the five phases of the waxing Moon, degrees. */
const PHASE_DEGREES = Object.freeze([0, 45, 90, 135, 180]);
const TURN = 2 * Math.PI;

/** A point of the ecliptic over the horizon at the evening of the page. @param {number} longitude */
const onEcliptic = (longitude) =>
  horizontalAt(SITE.latitude, SITE.longitude, eclipticDirection(longitude, SUNSET), SUNSET);

/** The Moon an angle east of the Sun along the ecliptic (the tilt of its orbit is neglected). */
const moonAt = (/** @type {number} */ fromSun) => onEcliptic(sunLongitude(SUNSET) + fromSun);

/** Points along the ecliptic from the Sun to an angle east of it. @param {number} fromSun */
const eclipticArc = (fromSun, count = 60) =>
  Array.from({ length: count + 1 }, (_, i) =>
    i === 0 ? onEcliptic(sunLongitude(SUNSET)) : moonAt((fromSun * i) / count),
  );

/** The points of the rim of the horizon from an azimuth, a number of degrees on. */
const rim = (/** @type {number} */ from, /** @type {number} */ degrees) =>
  Array.from({ length: degrees / 3 + 1 }, (_, i) => ({
    azimuth: from + 3 * i * DEGREE,
    altitude: 0,
  }));

const sun = () => ({
  id: 'sun',
  kind: /** @type {const} */ ('sun'),
  direction: onEcliptic(sunLongitude(SUNSET)),
  fromSun: 0,
});
const moon = (/** @type {string} */ id, /** @type {number} */ fromSun) => ({
  id,
  kind: /** @type {const} */ ('moon'),
  direction: moonAt(fromSun),
  fromSun,
  // Where the bright limb points: the Sun, or, for a Moon exactly opposite it, where the lit side
  // lies as the Moon comes to the full, a hundredth of a degree short of it.
  sunwards:
    fromSun < Math.PI - 1e-6 ? onEcliptic(sunLongitude(SUNSET)) : moonAt(Math.PI - 0.01 * DEGREE),
});

/**
 * @param {{ step?: string, phase?: number }} [options] `phase` is the index (0 to 4) of the
 *   phase whose angle the table shows.
 */
export function dayState({ step = 'circle', phase = 2 } = {}) {
  const index = DAY_STEPS.indexOf(step);
  if (index < 0) throw new RangeError(`unknown step "${step}"`);
  if (!Number.isInteger(phase) || phase < 0 || phase > 4) {
    throw new RangeError(`phase must be an integer from 0 to 4, got ${phase}`);
  }
  const row = PHASE_DEGREES.map((degrees) => {
    const fromSun = degrees * DEGREE;
    return {
      fromSun,
      name: phaseNameIndex(fromSun),
      age: Math.round(moonAgeDays(fromSun)),
    };
  });
  /** @type {{ id: string, value: number }[]} */
  let angles;
  /** @type {{ id: string, value: number, points: Horizontal[] }[]} */
  let marks;
  /** @type {(ReturnType<typeof sun> | ReturnType<typeof moon>)[]} */
  let bodies = [];
  /** @type {Horizontal[]} */
  let path = [];
  if (step === 'circle') {
    angles = [{ id: 'rim', value: TURN }];
    marks = [{ id: 'rim', value: TURN, points: rim(0, 360) }];
  } else if (step === 'half') {
    angles = [
      { id: 'front', value: Math.PI },
      { id: 'zenith', value: Math.PI / 2 },
    ];
    marks = [
      { id: 'front', value: Math.PI, points: rim(FACING - Math.PI / 2, 180) },
      {
        id: 'zenith',
        value: Math.PI / 2,
        points: Array.from({ length: 31 }, (_, i) => ({
          azimuth: FACING,
          altitude: 3 * i * DEGREE,
        })),
      },
    ];
  } else if (step === 'quarter') {
    angles = [{ id: 'sunMoon', value: Math.PI / 2 }];
    bodies = [sun(), moon('moon', Math.PI / 2)];
    marks = [{ id: 'sunMoon', value: Math.PI / 2, points: eclipticArc(Math.PI / 2) }];
    path = eclipticArc(Math.PI);
  } else {
    const chosen = row[phase].fromSun;
    angles = [{ id: 'sunMoon', value: chosen }];
    bodies = [
      sun(),
      ...row.slice(1).map((r) => moon(`moon-${PHASE_DEGREES[row.indexOf(r)]}`, r.fromSun)),
    ];
    marks = chosen > 0 ? [{ id: 'sunMoon', value: chosen, points: eclipticArc(chosen) }] : [];
    path = eclipticArc(Math.PI);
  }
  return {
    step,
    number: index + 1,
    phase,
    theme: /** @type {const} */ ('day'),
    facing: FACING,
    time: SUNSET,
    angles,
    marks,
    bodies,
    path,
    row,
    composed: step === 'phases',
  };
}
