import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import {
  alongArc,
  angleBetween,
  positionAngle,
  vectorOf,
} from '../../../site/lib/physics/directions.js';

const direction = (azimuth, altitude) =>
  vectorOf({ azimuth: azimuth * DEGREE, altitude: altitude * DEGREE });

describe('directions over the horizon', () => {
  it('are east, north and up', () => {
    expect(direction(0, 0)[1]).toBeCloseTo(1, 12);
    expect(direction(90, 0)[0]).toBeCloseTo(1, 12);
    expect(direction(123, 90)[2]).toBeCloseTo(1, 12);
    expect(angleBetween(direction(180, 0), direction(0, 90))).toBeCloseTo(Math.PI / 2, 12);
  });
});

describe('the position angle of one direction as seen from another', () => {
  // Equatorial vectors: x to the vernal equinox, z to the pole; right ascension grows eastward.
  const at = (ra, dec) => [
    Math.cos(dec * DEGREE) * Math.cos(ra * DEGREE),
    Math.cos(dec * DEGREE) * Math.sin(ra * DEGREE),
    Math.sin(dec * DEGREE),
  ];
  const pole = [0, 0, 1];
  const deg = (x) => (x / DEGREE + 360) % 360;

  it('is 0 to the north, 90 to the east, 180 to the south and 270 to the west', () => {
    expect(deg(positionAngle(at(10, 0), at(10, 5), pole))).toBeCloseTo(0, 6);
    expect(deg(positionAngle(at(10, 0), at(15, 0), pole))).toBeCloseTo(90, 6);
    expect(deg(positionAngle(at(10, 0), at(10, -5), pole))).toBeCloseTo(180, 6);
    expect(deg(positionAngle(at(10, 0), at(5, 0), pole))).toBeCloseTo(270, 6);
  });

  it('agrees with the formula of Meeus (Astronomical Algorithms, chapter 48) for the Sun seen from the Moon', () => {
    // Sun at 0 h, 0 degrees; Moon at 45 degrees, +17 degrees. Meeus: tan chi = cos d0 sin(a0 - a) /
    // (sin d0 cos d - cos d0 sin d cos(a0 - a)); here a southwest direction, 253.7 degrees.
    const a0 = 0;
    const d0 = 0;
    const a = 45 * DEGREE;
    const d = 17 * DEGREE;
    const chi = Math.atan2(
      Math.cos(d0) * Math.sin(a0 - a),
      Math.sin(d0) * Math.cos(d) - Math.cos(d0) * Math.sin(d) * Math.cos(a0 - a),
    );
    expect(deg(chi)).toBeCloseTo(253.7, 1);
    expect(deg(positionAngle(at(45, 17), at(0, 0), pole))).toBeCloseTo(deg(chi), 9);
  });
});

describe('a point along the great circle from one direction through another', () => {
  it('lies the asked angle from the start, on the way to the second direction and beyond it', () => {
    const a = direction(10, 20);
    const b = direction(30, 40);
    const whole = angleBetween(a, b);
    const half = alongArc(a, b, whole / 2);
    expect(angleBetween(a, half)).toBeCloseTo(whole / 2, 12);
    expect(angleBetween(half, b)).toBeCloseTo(whole / 2, 12);
    const beyond = alongArc(a, b, 2 * whole);
    expect(angleBetween(a, beyond)).toBeCloseTo(2 * whole, 12);
    expect(angleBetween(b, beyond)).toBeCloseTo(whole, 12);
  });
});
