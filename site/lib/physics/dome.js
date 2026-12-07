/**
 * The picture of the dome of the sky of the page on angles (SIM-014): the observer stands in the
 * middle of a round horizon, seen from behind and a little above, so that the horizon is an
 * ellipse and the dome rises over it. An orthographic view of the sphere of directions: every
 * body, grid line and star of the page goes through `domePoint` (SIM-014.4). Pure.
 *
 * The unit of the picture is the radius of the sphere: x to the right, y up. The sphere
 * outlines as a circle of radius 1; the horizon is an ellipse of half widths 1 and sin(elevation).
 */
import { DEGREE } from './angles.js';

/** How far above the horizon the viewer looks from: the angle of the view over the ground. */
export const DOME_ELEVATION = 10 * DEGREE;

/**
 * @typedef {{ azimuth: number, altitude: number }} Horizontal Azimuth from the north through the
 *   east, altitude over the horizon, rad.
 * @typedef {{ x: number, y: number, front: boolean }} DomePoint `front` is true on the half of the
 *   sky in front of the observer, where the dome is drawn.
 */

/**
 * @param {Horizontal} direction
 * @param {number} facing The azimuth the observer faces, rad.
 * @param {number} [elevation]
 * @returns {DomePoint}
 */
export function domePoint({ azimuth, altitude }, facing, elevation = DOME_ELEVATION) {
  const turn = azimuth - facing;
  const across = Math.cos(altitude);
  const forward = across * Math.cos(turn);
  return {
    x: across * Math.sin(turn),
    y: Math.sin(altitude) * Math.cos(elevation) + forward * Math.sin(elevation),
    front: forward >= -1e-12,
  };
}

/**
 * The rim of the horizon: the half in front, from the left over the far side to the right, and
 * the half behind, from the right over the near side back to the left.
 * @param {number} facing @param {number} segments Of each half.
 * @param {number} [elevation]
 */
export function domeRim(facing, segments, elevation = DOME_ELEVATION) {
  const half = (/** @type {number} */ from) =>
    Array.from({ length: segments + 1 }, (_, i) =>
      domePoint({ azimuth: from + (Math.PI * i) / segments, altitude: 0 }, facing, elevation),
    );
  return { front: half(facing - Math.PI / 2), back: half(facing + Math.PI / 2) };
}

/**
 * The direction of the half of the sky in front that a point of the picture shows: the inverse of
 * `domePoint` for the points in front. For a point outside the sphere the nearest on its outline.
 * @param {{ x: number, y: number }} point
 * @param {number} facing @param {number} [elevation]
 * @returns {Horizontal}
 */
export function domeDirection({ x, y }, facing, elevation = DOME_ELEVATION) {
  const across = Math.min(1, Math.abs(x)) * Math.sign(x);
  const reach = Math.sqrt(Math.max(0, 1 - across * across));
  // sin(altitude) = s, forward = sqrt(1 - s^2 - x^2): y rises with s over the range that matters.
  const height = (/** @type {number} */ s) =>
    s * Math.cos(elevation) + Math.sqrt(Math.max(0, reach * reach - s * s)) * Math.sin(elevation);
  // The curve of y against s rises, then falls at the very top of the sphere: search below it.
  let low = -reach;
  let high = reach * Math.cos(elevation);
  for (let i = 0; i < 80; i++) {
    const middle = (low + high) / 2;
    if (height(middle) < y) low = middle;
    else high = middle;
  }
  const s = (low + high) / 2;
  const forward = Math.sqrt(Math.max(0, reach * reach - s * s));
  return { azimuth: facing + Math.atan2(across, forward), altitude: Math.asin(s) };
}
