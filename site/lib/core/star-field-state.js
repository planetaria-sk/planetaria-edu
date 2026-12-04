/**
 * The state of the demonstration on transits in a star field (SIM-016). The image is a real
 * observation; everything this module adds to it is an ILLUSTRATION: which stars dim, when, how
 * long and how deeply are made up, and no number of it is a measurement of those stars.
 *
 * One state drives everything: the discs on the image, the cut-outs and the light curves read
 * the same share of a dip, so a star is dimmed exactly while its curve is in a dip.
 *
 * Time is in illustrative days from the start of the run. Positions and sizes are pixels of the
 * image; the objects come from the detection that runs on it.
 */

import { createClock } from './clock.js';
import { createRng } from './rng.js';

/** Length of the run, days. */
export const DURATION = 400;
/** Days of the run per real second. */
const DAYS_PER_SECOND = 20;
/** No dip overlaps this last stretch of the run, days: it ends with every star at normal. */
const QUIET_END = 1;
/** No two first dips begin closer together than this, days. */
const FIRSTS_APART = 12;

/**
 * The shape of a dip, days: straight down, flat, straight up. A real transit lasts hours; at the
 * speed of this run it could not be seen, so the duration is exaggerated, like the depth.
 */
export const DIP = Object.freeze({ fall: 0.4, flat: 1.2, rise: 0.4 });
export const DIP_LENGTH = DIP.fall + DIP.flat + DIP.rise;

/**
 * One class of star for each kind of illustrative planet: the ranges of its period and of its
 * first dip, days; how far apart two periods of the class lie; the drawn depth of each of its
 * stars, as a share of the brightness (also the opacity of the disc), deeper for a larger
 * planet but all close together and far beyond any real transit, so that each is seen on a phone:
 * the classes are told apart by their periods; and, where the class asks for it, the number of its dips in the run. The short periods
 * stand for hot Jupiters; they are no shorter so that, at the speed of the run, no star is dimmed
 * more than a quarter of the time or dips more than twice a second.
 */
export const CLASSES = Object.freeze([
  { kind: 'short', period: [10, 13], apart: 1.5, first: [10, 150], depths: [0.92, 0.9] },
  { kind: 'middle', period: [20, 100], apart: 20, first: [10, 90], depths: [0.86, 0.86] },
  { kind: 'twice', period: [200, 240], apart: 0, first: [20, 50], depths: [0.82], dips: 2 },
  { kind: 'year', period: [350, 380], apart: 0, first: [300, 370], depths: [0.78], dips: 1 },
]);
export const STAR_COUNT = CLASSES.reduce((count, { depths }) => count + depths.length, 0);
/** @type {ReadonlyMap<string, (typeof CLASSES)[number]>} */
const CLASS_OF = new Map(CLASSES.map((rule) => [rule.kind, rule]));

/**
 * What a found star shows after its first, second and third dip: one dip, nothing confirmed; a
 * candidate; the repetition confirmed. The last confirms the regularity, not a planet.
 */
export const STATUSES = Object.freeze(/** @type {const} */ (['one', 'candidate', 'repeated']));

/**
 * The values this picture is searched with, by the shared detection of
 * `core/find-objects.js`. They, the window of the image and the numbers of eligibility below were
 * chosen by looking at the results, not fixed beforehand (epic E2.9, A32).
 */
export const STAR_DETECTION = Object.freeze({ tileSize: 64, threshold: 110, minArea: 8 });

/**
 * Which detected objects may dim: among the first `rank` by brightness; no other object with at
 * least `comparable` times its brightness closer than `clearance` pixels; at least `margin`
 * pixels from the edge; and no side of its box longer than `side` pixels, so that close pairs and
 * groups are left out. Chosen stars lie at least `spacing` pixels apart. An object fainter than
 * the threshold of the detection is not found and so is not seen as a neighbour.
 */
export const ELIGIBILITY = Object.freeze({
  rank: 40,
  comparable: 0.25,
  clearance: 8,
  margin: 45,
  spacing: 75,
  side: 9,
});

/**
 * @typedef {{
 *   x: number, y: number, width: number, height: number, area: number, brightness: number,
 * }} DetectedObject An object of the detection: its centre, the width and height of its box and
 *   its area in pixels, and its summed brightness.
 * @typedef {{ kind: string, depth: number, period: number, first: number }} Times
 * @typedef {DetectedObject & Times & { number: number }} Star
 * @typedef {{ t: number, brightness: number }} CurvePoint
 * @typedef {Star & {
 *   discovered: boolean, status: (typeof STATUSES)[number] | null,
 *   share: number, brightness: number, dimmed: boolean,
 *   curve: CurvePoint[],
 * }} StarState
 * @typedef {{ time: number, discovered: number, selected: number | null, stars: StarState[] }} State
 */

/**
 * The objects of the detection, which gives the box of each: a star stands in its middle.
 * @param {readonly import('./find-objects.js').FoundObject[]} found In order of rank.
 * @returns {DetectedObject[]}
 */
export const starObjects = (found) =>
  found.map((object) => ({
    ...object,
    x: object.x + object.width / 2,
    y: object.y + object.height / 2,
  }));

/** @param {DetectedObject} a @param {DetectedObject} b */
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * @param {readonly DetectedObject[]} objects In order of rank, the brightest first.
 * @param {{ width: number, height: number }} image
 * @returns {DetectedObject[]}
 */
export function eligibleObjects(objects, { width, height }) {
  const { rank, comparable, clearance, margin, side } = ELIGIBILITY;
  return objects
    .slice(0, rank)
    .filter(
      (object) =>
        Math.max(object.width, object.height) <= side &&
        Math.min(object.x, object.y, width - object.x, height - object.y) >= margin &&
        objects.every(
          (other) =>
            other === object ||
            other.brightness < comparable * object.brightness ||
            distance(other, object) >= clearance,
        ),
    );
}

/**
 * A value in tenths of a day. @param {import('./rng.js').Rng} rng
 * @param {readonly number[]} range From and to, days.
 */
const inTenths = (rng, [from, to]) => rng.int(from * 10, to * 10) / 10;

/**
 * One set of periods and first dips, class by class. @param {import('./rng.js').Rng} rng
 * @returns {Times[]}
 */
const drawSet = (rng) =>
  CLASSES.flatMap(({ kind, period, first, depths }) =>
    depths.map((depth) => ({
      kind,
      depth,
      period: inTenths(rng, period),
      first: inTenths(rng, first),
    })),
  );

/** @param {number} a @param {number} b @param {number} least */
const farApart = (a, b, least) => Math.abs(a - b) >= least - 1e-9;

/**
 * Whether a set meets every condition: each star dips as often as its class asks and ends the run
 * at normal brightness, first dips and periods of one class keep their distances.
 * @param {readonly Times[]} set
 */
const qualifies = (set) =>
  set.every((star) => {
    const rule = /** @type {(typeof CLASSES)[number]} */ (CLASS_OF.get(star.kind));
    const starts = dipStarts(star);
    return (
      (!('dips' in rule) || starts.length === rule.dips) &&
      starts.every((start) => start + DIP_LENGTH <= DURATION - QUIET_END + 1e-9) &&
      set.every(
        (other) =>
          other === star ||
          (farApart(other.first, star.first, FIRSTS_APART) &&
            (other.kind !== star.kind || farApart(other.period, star.period, rule.apart))),
      )
    );
  });

/**
 * Periods and first dips, in the order of the first dips. Sets are drawn in turn from the one
 * generator, and the first that qualifies is taken.
 * @param {number} seed
 */
function schedule(seed) {
  const rng = createRng(seed);
  for (;;) {
    const set = drawSet(rng);
    if (qualifies(set)) return set.sort((a, b) => a.first - b.first);
  }
}

/**
 * The stars of the demonstration: chosen by the seeded generator among the eligible objects, and
 * numbered in the order in which they dim first.
 * @param {readonly DetectedObject[]} objects In order of rank.
 * @param {{ width: number, height: number, seed: number }} options
 * @returns {Star[]}
 */
export function createStars(objects, { width, height, seed }) {
  const pool = eligibleObjects(objects, { width, height });
  // A generator of its own, so that the schedule does not depend on how many objects there are.
  const rng = createRng(seed + 1);
  /** @type {DetectedObject[]} */
  const chosen = [];
  while (chosen.length < STAR_COUNT && pool.length) {
    const [candidate] = pool.splice(rng.int(0, pool.length - 1), 1);
    if (chosen.every((star) => distance(star, candidate) >= ELIGIBILITY.spacing)) {
      chosen.push(candidate);
    }
  }
  if (chosen.length < STAR_COUNT) {
    throw new RangeError(`only ${chosen.length} of ${STAR_COUNT} isolated stars can be chosen`);
  }
  return schedule(seed).map((times, i) => ({ ...chosen[i], ...times, number: i + 1 }));
}

/** The starts of a star's dips within the run. @param {{ period: number, first: number }} star */
function dipStarts({ first, period }) {
  const starts = [];
  for (let n = 0; first + n * period < DURATION; n++) starts.push(first + n * period);
  return starts;
}

/**
 * How far into a dip a star is: 0 outside, 1 on the flat bottom.
 * @param {Star} star
 * @param {number} time
 */
function dipShare({ first, period }, time) {
  if (time <= first) return 0;
  const into = (time - first) % period;
  if (into >= DIP_LENGTH) return 0;
  const share = Math.min(into / DIP.fall, 1, (DIP_LENGTH - into) / DIP.rise);
  // A corner met within rounding is outside the dip, for the disc and for the curve alike.
  return share > 1e-9 ? share : 0;
}

/** @param {Star} star @param {number} share */
const brightnessOf = ({ depth }, share) => 1 - depth * share;

/**
 * The light curve recorded up to a time: its corners, and its value now.
 * @param {Star} star
 * @param {number} time
 * @returns {CurvePoint[]}
 */
function curveOf(star, time) {
  if (time <= star.first) return [];
  const corners = dipStarts(star).flatMap((start) => [
    { t: start, brightness: 1 },
    { t: start + DIP.fall, brightness: brightnessOf(star, 1) },
    { t: start + DIP.fall + DIP.flat, brightness: brightnessOf(star, 1) },
    { t: start + DIP_LENGTH, brightness: 1 },
  ]);
  return [
    ...corners.filter((corner) => corner.t < time),
    { t: time, brightness: brightnessOf(star, dipShare(star, time)) },
  ];
}

/**
 * The state of a star: it changes at the start of its first, second and third dip.
 * @param {Star} star
 * @param {number} time
 */
function statusOf(star, time) {
  const begun = dipStarts(star).filter((start) => time > start).length;
  return begun ? STATUSES[Math.min(begun, STATUSES.length) - 1] : null;
}

/**
 * Everything the page shows at a moment of the run. A pure function.
 * @param {readonly Star[]} stars
 * @param {number} time Days since the start.
 * @param {number | null} [selected] Number of the chosen star; only a discovered one counts.
 * @returns {State}
 */
export function sceneState(stars, time, selected = null) {
  if (!(time >= 0 && time <= DURATION)) {
    throw new RangeError(`time must lie from 0 to ${DURATION}, got ${time}`);
  }
  const states = stars.map((star) => {
    const share = dipShare(star, time);
    return {
      ...star,
      discovered: time > star.first,
      status: statusOf(star, time),
      share,
      brightness: brightnessOf(star, share),
      dimmed: share > 0,
      curve: curveOf(star, time),
    };
  });
  return {
    time,
    discovered: states.filter((star) => star.discovered).length,
    selected: states.some((star) => star.number === selected && star.discovered) ? selected : null,
    stars: states,
  };
}

/**
 * The stepped mode: the next change of the state of any star that is not yet shown, in the middle
 * of the dip that brings it, or the end of the run. Changes that have begun by then are shown with
 * it, so that no step shows nothing new.
 * @param {readonly Star[]} stars
 * @param {number} time
 */
export function nextStep(stars, time) {
  const changes = stars
    .flatMap((star) => dipStarts(star).slice(0, STATUSES.length))
    .filter((start) => start >= time - 1e-9);
  return Math.min(...changes.map((start) => start + DIP.fall + DIP.flat / 2), DURATION);
}

export const createSceneClock = () => createClock({ endTime: DURATION, rate: DAYS_PER_SECOND });

/**
 * The live page: the clock and the chosen star.
 * @param {{ stars: readonly Star[], clock: import('./clock.js').Clock }} options
 */
export function createSession({ stars, clock }) {
  /** @type {number | null} */
  let selected = null;
  /** @type {Set<() => void>} */
  const listeners = new Set();
  const tell = () => listeners.forEach((listener) => listener());
  clock.subscribe(tell);
  const getState = () => sceneState(stars, clock.time, selected);

  return {
    getState,
    /** @param {() => void} listener */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Chooses a discovered star; choosing the chosen one again lets it go. @param {number} number */
    select(number) {
      const next = getState().selected === number ? null : number;
      selected = sceneState(stars, clock.time, next).selected;
      tell();
    },
    step: () => clock.seek(nextStep(stars, clock.time)),
    reset() {
      selected = null;
      clock.reset();
    },
  };
}

/**
 * The state of video frame n, independently of any live clock.
 * @param {readonly Star[]} stars
 * @param {{ time?: number }} parameters Where the sequence starts.
 * @param {number} n
 * @param {number} fps
 */
export function frameState(stars, { time = 0 }, n, fps) {
  const clock = createSceneClock();
  return sceneState(stars, Math.min(time + clock.timeOfFrame(n, fps), DURATION));
}
