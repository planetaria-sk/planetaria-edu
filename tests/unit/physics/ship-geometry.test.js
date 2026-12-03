import { describe, it, expect } from 'vitest';
import {
  solarElongation,
  longitudeAhead,
  elongationAt,
  isPathBlocked,
} from '../../../site/lib/physics/geometry.js';
import { lightTime, lightTimeBetween } from '../../../site/lib/physics/light-time.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { SPEED_OF_LIGHT } from '../../../site/lib/physics/constants.js';
import { AU, DAY, at, norm, sub } from '../_helpers/orbit.js';

const RAD = Math.PI / 180;
const T = at(2027, 1, 1);

describe('geometry: angle at the observer between the Sun and a target', () => {
  it('is zero behind the Sun, 180 deg away from it, 90 deg at right angles', () => {
    expect(solarElongation([AU, 0, 0], [-AU, 0, 0])).toBeCloseTo(0, 12);
    expect(solarElongation([AU, 0, 0], [2 * AU, 0, 0])).toBeCloseTo(Math.PI, 12);
    expect(solarElongation([AU, 0, 0], [AU, AU, 0])).toBeCloseTo(Math.PI / 2, 12);
  });

  it('agrees with the Sun-Earth-Mars angle of E1.1', () => {
    expect(solarElongation(positionAt('earth', T), positionAt('mars', T))).toBeCloseTo(
      elongationAt(T),
      12,
    );
  });
});

describe('geometry: phase angle, measured at the Sun on the ecliptic', () => {
  const on = (deg, z = 0) => [Math.cos(deg * RAD) * AU, Math.sin(deg * RAD) * AU, z];
  it.each([
    [0, 44, 44],
    [44, 0, -44],
    [170, -170, 20],
    [-170, 170, -20],
    [10, 190, 180],
    [190, 10, 180],
  ])('from %i deg to %i deg is %i deg ahead', (reference, other, ahead) => {
    expect(longitudeAhead(on(reference), on(other, 0.1 * AU)) / RAD).toBeCloseTo(ahead, 9);
  });
});

describe('light time with any two moving ends', () => {
  const planet = (name) => (time) => positionAt(name, time);

  it('lightTime gives exactly the result of lightTimeBetween (A6)', () => {
    for (const time of [T, at(2003, 8, 27), at(2045, 5, 2)]) {
      const general = lightTimeBetween({
        from: planet('earth'),
        to: planet('mars'),
        departure: time,
      });
      expect(general.duration).toBeGreaterThan(100);
      expect(general).toEqual(lightTime({ from: 'earth', to: 'mars', departure: time }));
    }
  });

  it('satisfies its residual below 1 m for a moving ship', () => {
    const ship = (time) => [-1.2 * AU, 25000 * (time - T), 0];
    const r = lightTimeBetween({ from: planet('earth'), to: ship, departure: T });
    const path = norm(sub(ship(r.arrival), positionAt('earth', T)));
    expect(Math.abs(path - SPEED_OF_LIGHT * r.duration)).toBeLessThan(1);
    expect(r.duration).toBeGreaterThan(500);
    expect(r.receivePosition).toEqual(ship(r.arrival));
  });

  it('takes no time between coinciding ends', () => {
    const r = lightTimeBetween({ from: planet('earth'), to: planet('earth'), departure: T });
    expect(r.duration).toBe(0);
  });

  it('constructed geometry: a ship straight behind the Sun is blocked', () => {
    const earth = positionAt('earth', T + 10 * DAY);
    expect(
      isPathBlocked(
        earth,
        earth.map((x) => -1.3 * x),
      ),
    ).toBe(true);
    expect(
      solarElongation(
        earth,
        earth.map((x) => -1.3 * x),
      ),
    ).toBeCloseTo(0, 7);
  });
});
