/**
 * The state of the demonstration on transits in a star field (SIM-016). The image is a real
 * observation; everything this module adds to it is an ILLUSTRATION: which stars dim, when, how
 * long and how deeply are made up, and no number of it is a measurement of those stars.
 *
 * One state drives everything: the discs on the image, the cut-outs and the light curves read
 * the same brightness, so a dip is in a curve exactly while its star is dimmed on the image.
 * Only the recorded curve carries a small scatter in addition; the picture does not.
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
/** No dip overlaps this last stretch of the run, days: every dip is over when it ends. */
const QUIET_END = 1;
/** No two first dips begin closer together than this, days. */
const FIRSTS_APART = 12;
/** Against flicker: the largest share of the time a star is in a dip, and the most dips of a star
 * in a second of the run. */
export const FLICKER = Object.freeze({ share: 0.25, perSecond: 2 });
/**
 * The illustrative scatter of the recorded curves: a new value every `step` days, straight in
 * between, at most `most` of the brightness up or down.
 */
export const SCATTER = Object.freeze({ step: 2, most: 0.03 });

/**
 * The shapes of a dip, as corners in shares of its length and of its depth. Change a shape here
 * and the picture, the curves and the steps follow. The second corner and the third bound the
 * full part of the dip.
 *
 * `plain`: sloping down, flat, sloping up. `moon`: a planet with a large moon - the full dip,
 * then a step at a third of its depth while only the moon is still in front, then the level.
 *
 * A real transit lasts hours; at the speed of this run it could not be seen, so the durations
 * are exaggerated, like the depths.
 */
export const SHAPES = Object.freeze({
  plain: [
    [0, 0],
    [0.27, 1],
    [0.73, 1],
    [1, 0],
  ],
  moon: [
    [0, 0],
    [0.12, 1],
    [0.46, 1],
    [0.58, 1 / 3],
    [0.88, 1 / 3],
    [1, 0],
  ],
});

/**
 * The corners of one dip of a star: days from its start, and the share of its depth.
 * @param {{ kind: string, length: number }} star
 * @returns {{ t: number, level: number }[]}
 */
export const dipShape = ({ kind, length }) =>
  SHAPES[kind === 'moon' ? 'moon' : 'plain'].map(([at, level]) => ({ t: at * length, level }));

/**
 * One class for each kind of illustrative star: the ranges of its period, of its first dip and of
 * the length of its dips, days; how far apart two periods of the class lie; the drawn depth of
 * each of its stars, as a share of the brightness, deeper for a larger planet but all moderate,
 * about half the light, and far beyond any real transit; where the class asks for it, the number
 * of its dips in the run; and for a variable star its own variation: how much of the brightness
 * it takes at most, and from how few to how many whole cycles the run holds, so that it starts
 * and ends at the normal brightness. The ranges of the periods do not overlap. The short periods
 * stand for hot Jupiters; they are this long so that their longer dips can be seen and no star
 * flickers.
 */
export const CLASSES = Object.freeze([
  {
    kind: 'short',
    period: [30, 36],
    apart: 3,
    first: [10, 150],
    length: [6.5, 7.5],
    depths: [0.6, 0.58],
  },
  { kind: 'moon', period: [76, 100], apart: 0, first: [10, 90], length: [16, 19], depths: [0.54] },
  { kind: 'middle', period: [52, 68], apart: 0, first: [10, 90], length: [9, 12], depths: [0.52] },
  {
    kind: 'variable',
    period: [38, 46],
    apart: 0,
    first: [10, 90],
    length: [8, 9.5],
    depths: [0.5],
    swing: { amplitude: 0.18, cycles: [6, 7] },
  },
  {
    kind: 'twice',
    period: [200, 240],
    apart: 0,
    first: [20, 50],
    length: [13, 15],
    depths: [0.47],
    dips: 2,
  },
  {
    kind: 'year',
    period: [350, 380],
    apart: 0,
    first: [300, 370],
    length: [18, 22],
    depths: [0.44],
    dips: 1,
  },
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
 * @typedef {{ amplitude: number, period: number }} Swing The variation of a variable star: the
 *   most it takes of the brightness, and its period, days.
 * @typedef {{
 *   kind: string, depth: number, period: number, first: number, length: number,
 *   swing: Swing | null,
 * }} Times
 * @typedef {DetectedObject & Times & { number: number, scatter: number[] }} Star
 * @typedef {{ t: number, brightness: number, recorded: number }} CurvePoint The brightness of
 *   the model, as the picture shows it, and as the curve records it, with its scatter.
 * @typedef {Star & {
 *   discovered: boolean, status: (typeof STATUSES)[number] | null,
 *   share: number, variation: number, brightness: number, dimmed: boolean,
 *   curve: CurvePoint[],
 * }} StarState `share` is how far into a dip of its planet a star is, 1 in the full part;
 *   `dimmed` says that it is in a dip; `variation` is what its own variation takes.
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
 * One set of periods, first dips and lengths, class by class. @param {import('./rng.js').Rng} rng
 * @returns {Times[]}
 */
const drawSet = (rng) =>
  CLASSES.flatMap((rule) =>
    rule.depths.map((depth) => ({
      kind: rule.kind,
      depth,
      period: inTenths(rng, rule.period),
      first: inTenths(rng, rule.first),
      length: inTenths(rng, rule.length),
      swing:
        'swing' in rule && rule.swing
          ? {
              amplitude: rule.swing.amplitude,
              period: DURATION / rng.int(rule.swing.cycles[0], rule.swing.cycles[1]),
            }
          : null,
    })),
  );

/** @param {number} a @param {number} b @param {number} least */
const farApart = (a, b, least) => Math.abs(a - b) >= least - 1e-9;

/**
 * Whether the two periods of a variable star are far from a whole multiple of one another, so
 * that its dips fall on ever other moments of its variation. @param {Times} star
 */
function repeatsDifferently({ period, swing }) {
  if (!swing) return true;
  const over = (swing.period / period) % 1;
  return over >= 0.25 && over <= 0.75;
}

/**
 * Whether a set meets every condition: each star dips as often as its class asks and every dip is
 * over before the run ends, no star flickers, first dips and periods of one class keep their
 * distances.
 * @param {readonly Times[]} set
 */
const qualifies = (set) =>
  set.every((star) => {
    const rule = /** @type {(typeof CLASSES)[number]} */ (CLASS_OF.get(star.kind));
    const starts = dipStarts(star);
    return (
      (!('dips' in rule) || starts.length === rule.dips) &&
      starts.every((start) => start + star.length <= DURATION - QUIET_END + 1e-9) &&
      star.length <= FLICKER.share * star.period + 1e-9 &&
      DAYS_PER_SECOND / star.period <= FLICKER.perSecond &&
      repeatsDifferently(star) &&
      set.every(
        (other) =>
          other === star ||
          (farApart(other.first, star.first, FIRSTS_APART) &&
            (other.kind !== star.kind || farApart(other.period, star.period, rule.apart))),
      )
    );
  });

/** A star with an ordinary planet and a steady light of its own. @param {Times} star */
const isPlain = ({ kind }) => kind !== 'moon' && kind !== 'variable';

/**
 * So that the first star a learner meets is a plain one: where the variable star or the one with
 * the moon would dip first, it exchanges its first dip with the earliest of the plain stars.
 * Nothing else changes. @param {Times[]} set
 */
function plainFirst(set) {
  const byFirst = [...set].sort((a, b) => a.first - b.first);
  const [earliest] = byFirst;
  const plain = /** @type {Times} */ (byFirst.find(isPlain));
  if (plain === earliest) return set;
  return set.map((star) => {
    if (star === earliest) return { ...star, first: plain.first };
    return star === plain ? { ...star, first: earliest.first } : star;
  });
}

/**
 * Periods, first dips and lengths, in the order of the first dips. Sets are drawn in turn from
 * the one generator; the first is taken that meets every condition, as drawn and with a plain
 * star dipping first.
 * @param {number} seed
 */
function schedule(seed) {
  const rng = createRng(seed);
  for (;;) {
    const set = drawSet(rng);
    if (!qualifies(set)) continue;
    const arranged = plainFirst(set);
    if (qualifies(arranged)) return [...arranged].sort((a, b) => a.first - b.first);
  }
}

/** The scatter of one curve over the whole run. @param {import('./rng.js').Rng} rng */
const drawScatter = (rng) =>
  Array.from({ length: DURATION / SCATTER.step + 1 }, () => rng.range(-SCATTER.most, SCATTER.most));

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
  // And one of its own for the scatter of the curves.
  const noise = createRng(seed + 2);
  return schedule(seed).map((times, i) => ({
    ...chosen[i],
    ...times,
    number: i + 1,
    scatter: drawScatter(noise),
  }));
}

/** The starts of a star's dips within the run. @param {{ period: number, first: number }} star */
function dipStarts({ first, period }) {
  const starts = [];
  for (let n = 0; first + n * period < DURATION; n++) starts.push(first + n * period);
  return starts;
}

/**
 * How far into a dip of its planet a star is: 0 outside, 1 in the full part.
 * @param {Star} star
 * @param {number} time
 */
function dipShare(star, time) {
  if (time <= star.first) return 0;
  const into = (time - star.first) % star.period;
  const shape = dipShape(star);
  const next = shape.findIndex((corner) => corner.t > into);
  if (next < 1) return 0;
  const [a, b] = [shape[next - 1], shape[next]];
  const share = a.level + ((b.level - a.level) * (into - a.t)) / (b.t - a.t);
  // A corner met within rounding is outside the dip, for the disc and for the curve alike.
  return share > 1e-9 ? share : 0;
}

/** What the own variation of a star takes of its brightness. @param {Star} star @param {number} time */
const variationAt = ({ swing }, time) =>
  swing ? (swing.amplitude * (1 - Math.cos((2 * Math.PI * time) / swing.period))) / 2 : 0;

/** @param {Star} star @param {number} time */
const brightnessAt = (star, time) =>
  1 - variationAt(star, time) - star.depth * dipShare(star, time);

/** @param {Star} star @param {number} time */
function scatterAt({ scatter }, time) {
  const at = time / SCATTER.step;
  const i = Math.min(Math.floor(at), scatter.length - 2);
  return scatter[i] + (scatter[i + 1] - scatter[i]) * (at - i);
}

/**
 * The light curve recorded up to a time: the corners of its dips, a point wherever the scatter
 * takes a new value, and its value now.
 * @param {Star} star
 * @param {number} time
 * @returns {CurvePoint[]}
 */
function curveOf(star, time) {
  if (time <= star.first) return [];
  const corners = dipStarts(star).flatMap((start) => dipShape(star).map((c) => start + c.t));
  const grid = Array.from({ length: star.scatter.length }, (_, i) => i * SCATTER.step);
  const inner = [...grid, ...corners].filter((t) => t > star.first && t < time);
  return [star.first, ...new Set(inner.sort((a, b) => a - b)), time].map((t) => {
    const brightness = brightnessAt(star, t);
    return { t, brightness, recorded: brightness + scatterAt(star, t) };
  });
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
      variation: variationAt(star, time),
      brightness: brightnessAt(star, time),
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

/** The middle of the full part of a dip, days from its start. @param {Star} star */
function fullMiddle(star) {
  const [, from, to] = dipShape(star);
  return (from.t + to.t) / 2;
}

/**
 * The stepped mode: the next change of the state of any star that is not yet shown, in the middle
 * of the full part of the dip that brings it, or the end of the run. Changes that have begun by
 * then are shown with it, so that no step shows nothing new.
 * @param {readonly Star[]} stars
 * @param {number} time
 */
export function nextStep(stars, time) {
  const middles = stars.flatMap((star) =>
    dipStarts(star)
      .slice(0, STATUSES.length)
      .filter((start) => start >= time - 1e-9)
      .map((start) => start + fullMiddle(star)),
  );
  return Math.min(...middles, DURATION);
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
  const getState = () => sceneState(stars, clock.time, selected);
  clock.subscribe(() => {
    // A star that time has left undiscovered is let go, so that no row opens by itself later.
    selected = getState().selected;
    tell();
  });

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
