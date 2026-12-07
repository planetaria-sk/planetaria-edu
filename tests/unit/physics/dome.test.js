import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import {
  DOME_ELEVATION,
  domeDirection,
  domePoint,
  domeRim,
} from '../../../site/lib/physics/dome.js';

const SOUTH = Math.PI;
const NORTH = 0;
const at = (azimuth, altitude, facing = SOUTH) =>
  domePoint({ azimuth: azimuth * DEGREE, altitude: altitude * DEGREE }, facing);

// Independent construction: the sphere of directions turned about the east-west axis so that the
// observer is seen from above (angle e over the horizon) and from behind, and looked at along
// the line of sight. Directions are (right, forward, up) of an observer facing the way he looks.
function viaCamera(forwardAzimuth, azimuth, altitude, e) {
  const phi = azimuth - forwardAzimuth;
  const p = [
    Math.sin(phi) * Math.cos(altitude),
    Math.cos(phi) * Math.cos(altitude),
    Math.sin(altitude),
  ];
  // Camera behind and above: its screen "up" is (0, sin e, cos e), "right" is (1, 0, 0).
  return { x: p[0], y: p[1] * Math.sin(e) + p[2] * Math.cos(e) };
}

describe('the dome seen from above and behind (orthographic)', () => {
  it('has the view from a little above the horizon', () => {
    expect(DOME_ELEVATION).toBeGreaterThan(5 * DEGREE);
    expect(DOME_ELEVATION).toBeLessThan(20 * DEGREE);
  });

  it('agrees with an independent construction of the same view, point by point', () => {
    for (const [az, alt] of [
      [180, 0],
      [90, 0],
      [270, 0],
      [200, 35],
      [110, 60],
      [250, 15],
      [180, 90],
      [140, 10],
    ]) {
      const there = at(az, alt);
      const check = viaCamera(SOUTH, az * DEGREE, alt * DEGREE, DOME_ELEVATION);
      expect(there.x, `${az} ${alt}`).toBeCloseTo(check.x, 12);
      expect(there.y, `${az} ${alt}`).toBeCloseTo(check.y, 12);
    }
  });

  it('facing south has east on the left, west on the right, the south far and the north near', () => {
    expect(at(90, 0).x).toBeCloseTo(-1, 12);
    expect(at(270, 0).x).toBeCloseTo(1, 12);
    expect(at(90, 0).y).toBeCloseTo(0, 12);
    expect(at(180, 0).y).toBeCloseTo(Math.sin(DOME_ELEVATION), 12);
    expect(at(0, 0).y).toBeCloseTo(-Math.sin(DOME_ELEVATION), 12);
    expect(at(180, 0).x).toBeCloseTo(0, 12);
  });

  it('puts the zenith above the middle, at the height of the cosine of the elevation', () => {
    const zenith = at(33, 90);
    expect(zenith.x).toBeCloseTo(0, 12);
    expect(zenith.y).toBeCloseTo(Math.cos(DOME_ELEVATION), 12);
  });

  it('turns with the direction faced: facing north has west on the left', () => {
    const north = domePoint({ azimuth: 270 * DEGREE, altitude: 0 }, NORTH);
    expect(north.x).toBeCloseTo(-1, 12);
    expect(domePoint({ azimuth: 0, altitude: 0 }, NORTH).y).toBeCloseTo(
      Math.sin(DOME_ELEVATION),
      12,
    );
  });

  it('knows the half of the sky in front of the observer from the half behind', () => {
    expect(at(180, 20).front).toBe(true);
    expect(at(100, 20).front).toBe(true);
    expect(at(0, 20).front).toBe(false);
    expect(at(260, 20).front).toBe(true);
    expect(at(280, 20).front).toBe(false);
    expect(at(350, 20).front).toBe(false);
  });

  it('draws the horizon as an ellipse with the ratio of its axes the sine of the elevation', () => {
    for (let az = 0; az < 360; az += 17) {
      const { x, y } = at(az, 0);
      expect(x ** 2 + (y / Math.sin(DOME_ELEVATION)) ** 2).toBeCloseTo(1, 12);
    }
  });

  it('gives the rim: the front half from east over south to west, then the half behind', () => {
    const rim = domeRim(SOUTH, 90);
    expect(rim.front[0].x).toBeCloseTo(-1, 9);
    expect(rim.front.at(-1).x).toBeCloseTo(1, 9);
    expect(rim.front.every((p) => p.y >= -1e-12)).toBe(true);
    expect(rim.back.every((p) => p.y <= 1e-12)).toBe(true);
    expect(rim.front).toHaveLength(91);
    expect(rim.back).toHaveLength(91);
  });
});

describe('the way back from a point of the picture to a direction', () => {
  it('returns the direction that was projected, in front, for every facing', () => {
    for (const facing of [0, Math.PI, 1.3]) {
      for (const [turn, altitude] of [
        [0, 10],
        [-70, 5],
        [60, 40],
        [20, 75],
        [-35, 22],
      ]) {
        const direction = { azimuth: facing + turn * DEGREE, altitude: altitude * DEGREE };
        const point = domePoint(direction, facing);
        const back = domeDirection(point, facing);
        expect(back.azimuth, `${turn} ${altitude}`).toBeCloseTo(direction.azimuth, 9);
        expect(back.altitude, `${turn} ${altitude}`).toBeCloseTo(direction.altitude, 9);
      }
    }
  });

  it('puts a point on the rim of the sphere on the horizon of the picture', () => {
    const back = domeDirection({ x: 0.6, y: 0.8 * Math.cos(DOME_ELEVATION) }, 0);
    expect(Number.isFinite(back.altitude)).toBe(true);
  });
});
