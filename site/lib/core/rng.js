/**
 * The single seeded pseudorandom generator.
 *
 * Algorithm: mulberry32, a small public-domain 32-bit generator (Tommy Ettinger). The same
 * seed gives the same sequence on every machine, because only 32-bit integer arithmetic is used.
 *
 * Intended use: illustrative fields (star fields, decorative scatter). It is NOT suitable for
 * scientific Monte Carlo work: its state is only 32 bits, so its period is at most 2^32 and
 * its statistical quality is below what simulation-grade generators provide.
 */

/**
 * @typedef {object} Rng
 * @property {() => number} float A float in [0, 1).
 * @property {(a: number, b: number) => number} range A float in [a, b).
 * @property {(a: number, b: number) => number} int An integer in [a, b], both ends included.
 */

/**
 * @param {number} seed An integer. It is reduced to an unsigned 32-bit value.
 * @returns {Rng}
 */
export function createRng(seed) {
  if (!Number.isInteger(seed)) throw new TypeError(`seed must be an integer, got ${seed}`);
  let state = seed >>> 0;

  const float = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /** @param {number} a @param {number} b */
  const checkBounds = (a, b) => {
    if (!Number.isFinite(a) || !Number.isFinite(b) || a > b) {
      throw new RangeError(`bounds must be finite with a <= b, got ${a}, ${b}`);
    }
  };

  return {
    float,
    range(a, b) {
      checkBounds(a, b);
      return a + float() * (b - a);
    },
    int(a, b) {
      if (!Number.isInteger(a) || !Number.isInteger(b)) {
        throw new RangeError(`int bounds must be integers, got ${a}, ${b}`);
      }
      checkBounds(a, b);
      return a + Math.floor(float() * (b - a + 1));
    },
  };
}
