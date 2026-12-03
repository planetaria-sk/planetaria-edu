/**
 * Two-body elliptical orbit: Kepler's equation, the position in the orbital plane and the
 * rotation into ecliptic coordinates. See docs/models/kepler-orbits.md.
 */

const TURN = 2 * Math.PI;
const MAX_ITERATIONS = 100;

/**
 * Solves Kepler's equation E - e sin E = M for the eccentric anomaly E.
 *
 * Newton's method inside a bracket: for 0 <= M <= pi the root lies in [M, min(M + e, pi)], and a
 * step that would leave the bracket is replaced by bisection, so it converges for every e < 1.
 *
 * @param {number} meanAnomaly rad, any revolution.
 * @param {number} eccentricity 0 <= e < 1.
 * @returns {number} Eccentric anomaly, rad, in the same revolution as the mean anomaly.
 */
export function solveKepler(meanAnomaly, eccentricity) {
  if (!Number.isFinite(meanAnomaly)) {
    throw new RangeError(`mean anomaly must be finite, got ${meanAnomaly}`);
  }
  if (!(eccentricity >= 0 && eccentricity < 1)) {
    throw new RangeError(`eccentricity must be in [0, 1), got ${eccentricity}`);
  }
  const turns = Math.round(meanAnomaly / TURN);
  const reduced = meanAnomaly - turns * TURN;
  const M = Math.abs(reduced);
  let low = M;
  let high = Math.min(M + eccentricity, Math.PI);
  let E = Math.min(M + eccentricity * Math.sin(M), high);
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const f = E - eccentricity * Math.sin(E) - M;
    if (f === 0) break;
    if (f > 0) high = E;
    else low = E;
    let next = E - f / (1 - eccentricity * Math.cos(E));
    if (!(next > low && next < high)) next = (low + high) / 2;
    const done = Math.abs(next - E) <= 1e-15;
    E = next;
    if (done) break;
  }
  return Math.sign(reduced) * E + turns * TURN;
}

/**
 * Position in the orbital plane, with the focus at the origin and x towards perihelion.
 * @param {{ semiMajorAxis: number, eccentricity: number, meanAnomaly: number }} orbit
 * @returns {{ x: number, y: number }} In the unit of the semi-major axis.
 */
export function orbitalPlanePosition({ semiMajorAxis, eccentricity, meanAnomaly }) {
  const E = solveKepler(meanAnomaly, eccentricity);
  return {
    x: semiMajorAxis * (Math.cos(E) - eccentricity),
    y: semiMajorAxis * Math.sqrt(1 - eccentricity * eccentricity) * Math.sin(E),
  };
}

/**
 * Rotates an orbital-plane position into ecliptic coordinates (JPL, "Approximate Positions of
 * the Planets": Rz(-node) Rx(-inclination) Rz(-argument of perihelion)).
 * @param {{ x: number, y: number }} p
 * @param {{ inclination: number, argumentOfPerihelion: number, node: number }} angles rad
 * @returns {number[]} [x, y, z]
 */
export function toEcliptic({ x, y }, { inclination, argumentOfPerihelion, node }) {
  const cw = Math.cos(argumentOfPerihelion);
  const sw = Math.sin(argumentOfPerihelion);
  const cn = Math.cos(node);
  const sn = Math.sin(node);
  const ci = Math.cos(inclination);
  const si = Math.sin(inclination);
  return [
    (cw * cn - sw * sn * ci) * x + (-sw * cn - cw * sn * ci) * y,
    (cw * sn + sw * cn * ci) * x + (-sw * sn + cw * cn * ci) * y,
    sw * si * x + cw * si * y,
  ];
}
