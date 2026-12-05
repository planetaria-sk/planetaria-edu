/**
 * Transits of a planet across the uniform disc of its star: the light that the overlap of the
 * projected shapes stops. See docs/models/planetary-transits.md.
 *
 * All lengths are in one unit (the systems give metres), times in seconds. The plane is the sky:
 * the star's centre is the origin and the planet moves along +x through it (a central transit).
 *
 * Discs against the star are computed analytically. Where two discs overlap each other, and for
 * the part of a ring outside the discs, the area is summed over thin strips parallel to x: along
 * each strip the lengths are exact, and only the sum across the strips is numerical.
 */

/**
 * @typedef {{ x: number, y: number, radius: number }} Disc
 * @typedef {{ inner: number, outer: number, opacity: number }} Band
 * @typedef {{ x: number, y: number, tilt: number, bands: readonly Band[] }} Ring A ring system of
 *   flat circles, opened by `tilt` radians from edge on, its long axis along x. The bands must not
 *   overlap each other.
 * @typedef {{ starRadius: number, discs: readonly Disc[], ring?: Ring }} Scene
 * @typedef {[number, number]} Interval
 * @typedef {{
 *   star: { radius: number },
 *   planet: { radius: number },
 *   orbit: { semiMajorAxis: number, period: number },
 *   moon?: { radius: number, offset: number },
 *   ring?: { tilt: number, bands: readonly Band[] },
 * }} System `moon.offset` is where the moon stands along x beside the planet, negative behind it.
 * @typedef {{ rings?: boolean }} Options
 */

/** Strips in each piece between two edges of the shapes. */
const STRIPS = 48;

/**
 * Nodes and weights of Gauss and Legendre quadrature on -1 to 1: the roots of the Legendre
 * polynomial, found by Newton's method.
 * @param {number} n
 */
function gauss(n) {
  return Array.from({ length: n }, (_, i) => {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let slope = 1;
    for (let step = 0; step < 20; step++) {
      let [p, previous] = [x, 1];
      for (let k = 2; k <= n; k++) {
        [p, previous] = [((2 * k - 1) * x * p - (k - 1) * previous) / k, p];
      }
      slope = (n * (x * p - previous)) / (x * x - 1);
      x -= p / slope;
    }
    return { node: x, weight: 2 / ((1 - x * x) * slope * slope) };
  });
}

const RULE = gauss(STRIPS);

/** @param {number} value @param {string} name */
function assertLength(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive finite number, got ${value}`);
  }
}

/** @param {number} value */
const clamp1 = (value) => Math.min(Math.max(value, -1), 1);

/**
 * The area two discs have in common.
 * @param {number} r1
 * @param {number} r2
 * @param {number} distance Between their centres.
 */
export function discOverlapArea(r1, r2, distance) {
  assertLength(r1, 'radius');
  assertLength(r2, 'radius');
  if (!Number.isFinite(distance) || distance < 0) {
    throw new RangeError(`distance must be a non-negative finite number, got ${distance}`);
  }
  if (distance >= r1 + r2) return 0;
  if (distance <= Math.abs(r1 - r2)) return Math.PI * Math.min(r1, r2) ** 2;
  // Two circular segments: each sector less the triangle on the common chord.
  const a1 = Math.acos(clamp1((distance ** 2 + r1 ** 2 - r2 ** 2) / (2 * distance * r1)));
  const a2 = Math.acos(clamp1((distance ** 2 + r2 ** 2 - r1 ** 2) / (2 * distance * r2)));
  return r1 ** 2 * (a1 - Math.sin(2 * a1) / 2) + r2 ** 2 * (a2 - Math.sin(2 * a2) / 2);
}

/**
 * Where a strip at height `y` crosses an ellipse with half axes `a` along x and `b` along y.
 * @param {number} y
 * @param {number} cx
 * @param {number} cy
 * @param {number} a
 * @param {number} b
 * @returns {Interval | null}
 */
function chord(y, cx, cy, a, b) {
  const u = (y - cy) / b;
  if (!(Math.abs(u) < 1)) return null;
  const half = a * Math.sqrt(1 - u * u);
  return [cx - half, cx + half];
}

/** @param {Interval | null} interval @param {Interval} within */
function clip(interval, [low, high]) {
  if (!interval) return null;
  const from = Math.max(interval[0], low);
  const to = Math.min(interval[1], high);
  return to > from ? /** @type {Interval} */ ([from, to]) : null;
}

/** @param {Interval[]} intervals @returns {Interval[]} Their union, as separate intervals. */
function union(intervals) {
  /** @type {Interval[]} */
  const out = [];
  for (const [from, to] of [...intervals].sort((p, q) => p[0] - q[0])) {
    const last = out[out.length - 1];
    if (last && from <= last[1]) last[1] = Math.max(last[1], to);
    else out.push([from, to]);
  }
  return out;
}

/** @param {Interval} interval @param {Interval[]} covered The length of what is not covered. */
function uncovered([from, to], covered) {
  let length = to - from;
  for (const [a, b] of covered) length -= Math.max(0, Math.min(to, b) - Math.max(from, a));
  return length;
}

/**
 * Sums `lengthAt(y)` across the star. The range is cut at the top and bottom of every shape,
 * where the length of a strip behaves like a square root. In each piece y = a + (b - a)
 * (1 - cos θ)/2 takes the square roots away, and θ is summed by Gauss and Legendre.
 * @param {number[]} edges
 * @param {number} radius Of the star.
 * @param {(y: number) => number} lengthAt
 */
function acrossStrips(edges, radius, lengthAt) {
  const cuts = [...new Set([-radius, radius, ...edges])]
    .filter((y) => y >= -radius && y <= radius)
    .sort((a, b) => a - b);
  let area = 0;
  for (let k = 1; k < cuts.length; k++) {
    const [low, high] = [cuts[k - 1], cuts[k]];
    const half = (high - low) / 2;
    for (const { node, weight } of RULE) {
      const angle = ((node + 1) * Math.PI) / 2;
      const y = low + half * (1 - Math.cos(angle));
      area += lengthAt(y) * half * Math.sin(angle) * weight * (Math.PI / 2);
    }
  }
  return area;
}

/** @param {number} y @param {number} radius @returns {Interval | null} */
const starChord = (y, radius) => chord(y, 0, 0, radius, radius);

/** @param {number} y @param {readonly Disc[]} discs @param {Interval} star */
function opaqueAt(y, discs, star) {
  const parts = [];
  for (const d of discs) {
    const part = clip(chord(y, d.x, d.y, d.radius, d.radius), star);
    if (part) parts.push(part);
  }
  return union(parts);
}

/** @param {readonly Disc[]} discs */
const discEdges = (discs) => discs.flatMap((d) => [d.y - d.radius, d.y + d.radius]);

/** The area of the star behind the opaque discs. @param {number} radius @param {readonly Disc[]} discs */
function discArea(radius, discs) {
  const on = discs.filter((d) => Math.hypot(d.x, d.y) < radius + d.radius);
  const apart = on.every((d, i) =>
    on.slice(i + 1).every((e) => Math.hypot(d.x - e.x, d.y - e.y) >= d.radius + e.radius),
  );
  if (apart) {
    return on.reduce((sum, d) => sum + discOverlapArea(radius, d.radius, Math.hypot(d.x, d.y)), 0);
  }
  return acrossStrips(discEdges(on), radius, (y) => {
    const star = starChord(y, radius);
    if (!star) return 0;
    return opaqueAt(y, on, star).reduce((sum, [a, b]) => sum + b - a, 0);
  });
}

/** What the ring stops outside the opaque discs. @param {number} radius @param {readonly Disc[]} discs @param {Ring} ring */
function ringArea(radius, discs, ring) {
  const squeeze = Math.sin(ring.tilt);
  if (!(squeeze > 0)) return 0;
  const outer = Math.max(...ring.bands.map((band) => band.outer));
  if (Math.hypot(ring.x, ring.y) >= radius + outer) return 0;
  const edges = [
    ...discEdges(discs),
    ...ring.bands.flatMap((band) =>
      [band.inner, band.outer].flatMap((r) => [ring.y - r * squeeze, ring.y + r * squeeze]),
    ),
  ];
  return acrossStrips(edges, radius, (y) => {
    const star = starChord(y, radius);
    if (!star) return 0;
    const covered = opaqueAt(y, discs, star);
    let length = 0;
    for (const band of ring.bands) {
      const whole = chord(y, ring.x, ring.y, band.outer, band.outer * squeeze);
      if (!whole) continue;
      const hole = chord(y, ring.x, ring.y, band.inner, band.inner * squeeze);
      /** @type {Interval[]} */
      const pieces = hole
        ? [
            [whole[0], hole[0]],
            [hole[1], whole[1]],
          ]
        : [whole];
      for (const piece of pieces) {
        const part = clip(piece, star);
        if (part) length += band.opacity * uncovered(part, covered);
      }
    }
    return length;
  });
}

/**
 * The area of the star's disc whose light is stopped; a ring counts by its opacity.
 * @param {Scene} scene
 */
export function blockedArea({ starRadius, discs, ring }) {
  assertLength(starRadius, 'radius of the star');
  return discArea(starRadius, discs) + (ring ? ringArea(starRadius, discs, ring) : 0);
}

/** The share of the star's light that is stopped. @param {Scene} scene */
export function blockedFraction(scene) {
  return blockedArea(scene) / (Math.PI * scene.starRadius ** 2);
}

/** The speed on a circle. @param {number} semiMajorAxis @param {number} period */
export function orbitalSpeed(semiMajorAxis, period) {
  assertLength(semiMajorAxis, 'distance');
  assertLength(period, 'period');
  return (2 * Math.PI * semiMajorAxis) / period;
}

/**
 * The time the centre of a planet takes to cross the diameter of its star.
 * @param {number} starRadius
 * @param {number} speed
 */
export function centralDuration(starRadius, speed) {
  assertLength(starRadius, 'radius of the star');
  assertLength(speed, 'speed');
  return (2 * starRadius) / speed;
}

/** The depth of a central transit of a uniform disc. @param {number} planet @param {number} star */
export function depthOfRadii(planet, star) {
  assertLength(planet, 'radius of the planet');
  assertLength(star, 'radius of the star');
  return (planet / star) ** 2;
}

/** @param {System} system */
const speedOf = (system) => orbitalSpeed(system.orbit.semiMajorAxis, system.orbit.period);

/**
 * What lies in front of the star `time` seconds after the planet's centre passes the star's.
 * The moon keeps its place beside the planet for the whole transit.
 * @param {System} system
 * @param {number} time
 * @param {Options} [options]
 * @returns {Scene}
 */
export function sceneAt(system, time, { rings = true } = {}) {
  const x = speedOf(system) * time;
  const discs = [{ x, y: 0, radius: system.planet.radius }];
  if (system.moon) discs.push({ x: x + system.moon.offset, y: 0, radius: system.moon.radius });
  const scene = { starRadius: system.star.radius, discs };
  if (!system.ring || !rings) return scene;
  return { ...scene, ring: { x, y: 0, ...system.ring } };
}

/** @param {System} system @param {number} time @param {Options} [options] */
export function depthAt(system, time, options) {
  return blockedFraction(sceneAt(system, time, options));
}

/**
 * How far each body reaches ahead of the planet's centre and behind it.
 * @param {System} system
 * @param {Options} [options]
 */
export function reach(system, { rings = true } = {}) {
  const planet = Math.max(
    system.planet.radius,
    ...(system.ring && rings ? system.ring.bands.map((band) => band.outer) : []),
  );
  const moon = system.moon
    ? {
        ahead: system.moon.offset + system.moon.radius,
        behind: system.moon.radius - system.moon.offset,
      }
    : { ahead: planet, behind: planet };
  return { ahead: Math.max(planet, moon.ahead), behind: Math.max(planet, moon.behind) };
}

/**
 * The first and the last moment at which any body touches the star's disc.
 * @param {System} system
 * @param {Options} [options]
 */
export function transitSpan(system, options) {
  const { ahead, behind } = reach(system, options);
  const speed = speedOf(system);
  return {
    first: -(system.star.radius + ahead) / speed,
    last: (system.star.radius + behind) / speed,
  };
}
