/**
 * The face of the Moon and its phases for the page on angles (SIM-014): the places of the main
 * seas, the age of the Moon and the shape of the terminator. Pure. The seas are the page's own
 * schematic drawing; libration and the tilt of the Moon's orbit are neglected.
 */
import { DEGREE } from './angles.js';

/**
 * The synodic month, days: NASA Moon Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html
 * ("Synodic period (days) 29.53", last updated 11 January 2024).
 */
export const SYNODIC_MONTH_DAYS = 29.53;

/**
 * The ten main seas as the page draws them: a schematic set, approved by the owner on the sketch of
 * the page, on the unit disc with north up and the east of the Moon on the right (the view of the
 * northern hemisphere). Each is an ellipse: the centre (x to the right, y downward), and the half
 * axes along x and along y, as shares of the radius. It is a drawing, not a map: the places and
 * sizes are not measured.
 * @type {readonly { name: string, x: number, y: number, rx: number, ry: number }[]}
 */
export const MARIA = Object.freeze([
  { name: 'Imbrium', x: -0.22, y: -0.4, rx: 0.3, ry: 0.24 },
  { name: 'Procellarum', x: -0.56, y: -0.02, rx: 0.24, ry: 0.42 },
  { name: 'Serenitatis', x: 0.22, y: -0.32, rx: 0.17, ry: 0.16 },
  { name: 'Tranquillitatis', x: 0.34, y: -0.06, rx: 0.19, ry: 0.16 },
  { name: 'Crisium', x: 0.62, y: -0.24, rx: 0.1, ry: 0.13 },
  { name: 'Fecunditatis', x: 0.56, y: 0.12, rx: 0.11, ry: 0.16 },
  { name: 'Nectaris', x: 0.36, y: 0.26, rx: 0.08, ry: 0.08 },
  { name: 'Nubium', x: -0.12, y: 0.36, rx: 0.17, ry: 0.13 },
  { name: 'Humorum', x: -0.44, y: 0.38, rx: 0.1, ry: 0.1 },
  { name: 'Frigoris', x: 0, y: -0.72, rx: 0.4, ry: 0.07 },
]);

/** The age of the Moon, days since new Moon, for the angle from the Sun (rad). */
export const moonAgeDays = (/** @type {number} */ fromSun) =>
  (fromSun / (2 * Math.PI)) * SYNODIC_MONTH_DAYS;

/**
 * The index of the name of a phase of the waxing Moon, from 0 (new) to 4 (full).
 * @param {number} fromSun rad
 */
export function phaseNameIndex(fromSun) {
  const index = Math.round(fromSun / (45 * DEGREE));
  if (Math.abs(fromSun - index * 45 * DEGREE) > 1e-9 || index > 4 || index < 0) {
    throw new RangeError(`${fromSun} rad is not a phase of the waxing Moon`);
  }
  return index;
}

/**
 * The half width of the terminator as a share of the radius, positive when it bulges towards the
 * lit side (a crescent), negative when the lit part is more than half (gibbous).
 * @param {number} fromSun rad
 */
export const terminatorWidth = (fromSun) => Math.cos(fromSun);

/**
 * Whether a point of the disc (north up, the east of the Moon to the right, y downward) lies in the
 * lit part of a Moon as drawn: the disc turned by `face` clockwise, the lit side towards the angle
 * `lit` (screen angle, y down) and the terminator an ellipse as wide as cos of the angle from the
 * Sun. The same geometry as the drawing of the Moon.
 * @param {number} px @param {number} py
 * @param {{ fromSun: number, lit: number, face: number }} moon
 */
function pointIsLit(px, py, { fromSun, lit, face }) {
  // The geometry below has y upward; on the screen (y down) it is turned by the face, then into
  // the frame with the lit side to the right.
  const x = px;
  const y = -py;
  const sx = x * Math.cos(face) + y * Math.sin(face);
  const sy = x * Math.sin(face) - y * Math.cos(face);
  const qx = sx * Math.cos(lit) + sy * Math.sin(lit);
  const qy = -sx * Math.sin(lit) + sy * Math.cos(lit);
  return qx > terminatorWidth(fromSun) * Math.sqrt(Math.max(0, 1 - qy * qy));
}

/**
 * Whether any part of a sea lies in the lit part of a Moon as drawn: its centre or a point of its
 * outline (24 points) that is on the disc. A sea near the limb is partly lit by a crescent.
 * @param {{ x: number, y: number, rx: number, ry: number }} sea
 * @param {{ fromSun: number, lit: number, face: number }} moon
 */
export function seaIsLit(sea, moon) {
  const points = [[sea.x, sea.y]];
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * 2 * Math.PI;
    points.push([sea.x + sea.rx * Math.cos(angle), sea.y + sea.ry * Math.sin(angle)]);
  }
  return points.some(([x, y]) => x * x + y * y < 1 && pointIsLit(x, y, moon));
}
