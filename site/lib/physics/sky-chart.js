/**
 * A flat chart of a part of the sky about a centre (SIM-014, the night picture): the azimuthal
 * equidistant chart. The distance of a star from the middle of the chart is its true angle from
 * the centre, and its bearing the position angle from the north through the east (Meeus,
 * Astronomical Algorithms, chapter 17), so that shapes near the centre are true. Pure functions;
 * angles in radians.
 */
import { angleBetween, positionAngle } from './directions.js';

const POLE = [0, 0, 1];

/** @param {{ ra: number, dec: number }} s */
const vec = (s) => [
  Math.cos(s.dec) * Math.cos(s.ra),
  Math.cos(s.dec) * Math.sin(s.ra),
  Math.sin(s.dec),
];

/**
 * @param {{ ra: number, dec: number }} centre
 * @param {{ ra: number, dec: number }[]} stars
 * @returns {{ rho: number, pa: number, east: number, north: number }[]}
 */
export function chartOffsets(centre, stars) {
  const c = vec(centre);
  return stars.map((s) => {
    const v = vec(s);
    const rho = angleBetween(c, v);
    const pa = rho < 1e-12 ? 0 : positionAngle(c, v, POLE);
    return { rho, pa, east: rho * Math.sin(pa), north: rho * Math.cos(pa) };
  });
}
