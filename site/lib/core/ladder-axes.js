/**
 * The two distance axes of SIM-022, as pure functions of a width: the one distance line of view 2
 * in three parts (SIM-022.7), and the axis of the detail of a rung in view 1, which gives the
 * reach of the rung the full width and squeezes the rest into a short strip at each end
 * (SIM-022.4). Distances in metres, positions in logical pixels from the left of the stage.
 */
import { ASTRONOMICAL_UNIT as AU, LIGHT_YEAR as LY } from '../physics/constants.js';
import { AXIS, EDGE } from '../physics/ladder-data.js';

/** The piece of the line for the Sun is linear from nothing to this: 1 au is its middle. */
export const SUN_PART = Object.freeze({ from: 0, to: 2 * AU });
/** The line ends here: far enough beyond the edge for its bar to fit at the greatest uncertainty. */
export const LINE_END = 1.5 * EDGE.distance;
/** Each squeezed strip of the detail is this share of its width. */
export const SQUEEZE_SHARE = 0.1;

/** Where the parts begin and end, as shares of the width. */
const SUN_START = 0.03;
const SUN_END = 0.075;
const NEAR_START = 0.115;
/** The room the picture of the Sun needs at the left of the line, logical pixels. */
const SUN_ROOM = 30;
/** The shortest piece of the Sun part and the shortest break, logical pixels. */
const SUN_LEAST = 34;
const BREAK_LEAST = 38;
const LINE_RIGHT = 0.98;
/** The room the picture of the farthest object needs at the right of the line, logical pixels. */
const END_ROOM = 30;

/**
 * The ticks of the distance line of view 2 as data: a distance and its position as a share of the
 * line from 1 ly (0) to its end (1). The steps are not equal, and the owner sets them: the empty
 * stretches (from Proxima Centauri to the Large Magellanic Cloud, from the Andromeda galaxy to
 * SN 1994D and on to 3C 273) are short, and the width they free goes to the far end, where the ticks
 * of 20, 30 and 50 Gly spread JADES-GS-z14-0 and the microwave background so that their labels can
 * stand at two heights. The last entry is the end of the line.
 */
const tick = (/** @type {number} */ lightYears, /** @type {number} */ share) =>
  Object.freeze({ distance: LY * lightYears, share });
export const LINE_TICKS = Object.freeze([
  tick(1, 0),
  tick(1e1, 0.042),
  tick(1e2, 0.076),
  tick(1e3, 0.108),
  tick(1e4, 0.158),
  tick(1e5, 0.216),
  tick(1e6, 0.307),
  tick(1e7, 0.453),
  tick(1e8, 0.519),
  tick(1e9, 0.613),
  tick(1e10, 0.663),
  tick(2e10, 0.69),
  tick(3e10, 0.719),
  tick(5e10, 0.965),
  Object.freeze({ distance: LINE_END, share: 1 }),
]);

/**
 * @param {number} metres
 * @returns {{ name: 'km' | 'Mkm' | 'au' | 'ly' | 'kly' | 'Mly' | 'Gly', size: number }} The unit a
 *   distance is written in: kilometres below a tenth of an astronomical unit, astronomical units up
 *   to a light year, then light years and their multiples.
 */
export function distanceUnit(metres) {
  if (metres < 1e9) return { name: 'km', size: 1e3 };
  if (metres < 0.1 * AU) return { name: 'Mkm', size: 1e9 };
  if (metres < LY) return { name: 'au', size: AU };
  if (metres < 1e3 * LY) return { name: 'ly', size: LY };
  if (metres < 1e6 * LY) return { name: 'kly', size: 1e3 * LY };
  if (metres < 1e9 * LY) return { name: 'Mly', size: 1e6 * LY };
  return { name: 'Gly', size: 1e9 * LY };
}

/**
 * A distance at every tenfold step in a range: in astronomical units below a light year, in light
 * years above.
 * @param {number} from m @param {number} to m
 * @returns {number[]}
 */
export function tickDistances(from, to) {
  if (!(from < to)) throw new RangeError(`a range runs from smaller to larger, got ${from}, ${to}`);
  const out = [];
  for (let k = -6; AU * 10 ** k < LY; k++) out.push(AU * 10 ** k);
  for (let k = 0; LY * 10 ** k <= to; k++) out.push(LY * 10 ** k);
  return out.filter((d) => d >= from && d <= to);
}

/**
 * The position, as a share of the axis, of a distance between the two ticks that hold it: by the
 * logarithm of the distance. The ticks are increasing in distance and in share.
 * @param {ReadonlyArray<{ distance: number, share: number }>} anchors
 * @param {number} distance
 */
export function shareBetween(anchors, distance) {
  let i = 0;
  while (i < anchors.length - 2 && distance > anchors[i + 1].distance) i++;
  const [a, b] = [anchors[i], anchors[i + 1]];
  const along =
    (Math.log(distance) - Math.log(a.distance)) / (Math.log(b.distance) - Math.log(a.distance));
  return a.share + along * (b.share - a.share);
}

/**
 * The one distance line of view 2.
 * @param {number} width
 */
export function lineScale(width) {
  const lineRight = Math.min(LINE_RIGHT * width, width - END_ROOM);
  const sunX0 = Math.max(SUN_START * width, SUN_ROOM);
  const sunX1 = Math.max(SUN_END * width, sunX0 + SUN_LEAST);
  const nearX0 = Math.max(NEAR_START * width, sunX1 + BREAK_LEAST);
  const sun = { id: 'sun', x0: sunX0, x1: sunX1 };
  const extent = lineRight - nearX0;
  const shareOf = (/** @type {number} */ distance) =>
    /** @type {{ share: number }} */ (LINE_TICKS.find((tick) => tick.distance === distance)).share;
  const near = { id: 'near', x0: nearX0, x1: nearX0 + shareOf(1e6 * LY) * extent };
  const far = { id: 'far', x0: near.x1, x1: lineRight };
  const end = far.x1;

  /** @param {number} distance m */
  function x(distance) {
    if (!(distance >= 0)) throw new RangeError(`a distance is from 0, got ${distance}`);
    if (distance <= SUN_PART.to) return sun.x0 + (distance / SUN_PART.to) * (sun.x1 - sun.x0);
    if (distance < LY || distance > LINE_END) {
      throw new RangeError(`${distance} m is where the line is broken or has ended`);
    }
    return nearX0 + shareBetween(LINE_TICKS, distance) * extent;
  }

  const majors = [AU, LY, 1e3 * LY, 1e6 * LY, 1e9 * LY];
  const ticks = majors.map((distance, index) => ({
    distance,
    x: x(distance),
    // The ticks of the data between this one and the next, in the parts that have them.
    minor:
      distance < LY
        ? []
        : LINE_TICKS.filter(
            (t) =>
              t.distance > distance &&
              t.distance < (majors[index + 1] ?? Infinity) &&
              t.distance < LINE_END,
          ).map((t) => ({ distance: t.distance, x: x(t.distance) })),
  }));
  return { parts: [sun, near, far], break: { x0: sun.x1, x1: near.x0 }, end, x, ticks };
}

/**
 * The axis of the detail of a rung: its reach over the full width between two short strips, the
 * nearer and the farther objects squeezed in them in the order of their distances. With `ticks`
 * (a distance and a share of the width each) the steps need not be equal: an object stands between
 * its two neighbouring ticks, the reach ends included, by the logarithm of its distance. `end` is
 * where the axis ends if not at `to`; then nothing is squeezed beyond.
 * @param {{ from: number, to: number, ticks?: ReadonlyArray<{ distance: number, share: number }>, end?: number }} reach m
 * @param {number} width
 */
export function detailScale({ from, to, ticks: given, end }, width) {
  if (!(from < to)) throw new RangeError(`a reach runs from smaller to larger, got ${from}, ${to}`);
  const strip = SQUEEZE_SHARE * width;
  const left = { x0: 0, x1: strip };
  const core = { x0: strip, x1: width - strip };
  const right = { x0: width - strip, x1: width };
  const nearest = 10 ** AXIS.min;
  const last = end ?? to;
  const lowLog = Math.log10(from);
  const highLog = Math.log10(last);
  const anchors = given
    ? [{ distance: from, share: 0 }, ...given, { distance: last, share: 1 }]
    : null;

  /** @param {number} distance m */
  function x(distance) {
    if (!(distance >= nearest) || distance > EDGE.distance) {
      throw new RangeError(`${distance} m is off the axis`);
    }
    const at = Math.log10(distance);
    if (distance < from) return left.x0 + ((at - AXIS.min) / (lowLog - AXIS.min)) * strip;
    if (distance <= last) {
      const share = anchors ? shareBetween(anchors, distance) : (at - lowLog) / (highLog - lowLog);
      return core.x0 + share * (core.x1 - core.x0);
    }
    return right.x0 + ((at - highLog) / (Math.log10(EDGE.distance) - highLog)) * strip;
  }

  const ticks = (
    given ?? tickDistances(from, last).map((distance) => ({ distance, share: 0 }))
  ).map((tick) => ({ distance: tick.distance, x: x(tick.distance) }));
  return { left, core, right, x, ticks };
}
