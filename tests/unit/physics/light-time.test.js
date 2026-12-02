import { describe, it, expect } from 'vitest';
import { analyticDelay, lightTime, roundTrip } from '../../../site/lib/physics/light-time.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { AU, at, norm, sub } from '../_helpers/orbit.js';

const C = 299792458;
const DATES = [at(2000, 1, 1), at(2003, 8, 27), at(2019, 9, 2), at(2027, 1, 1), at(2049, 12, 31)];

describe('light time: analytic values (distance / c)', () => {
  // Exact from c and the au definition.
  it('1 au takes 499.004 784 s (within 1e-6 s)', () => {
    expect(Math.abs(analyticDelay(AU) - 499.004784)).toBeLessThan(1e-6);
  });

  it('55 million km takes 183.5 s and 400 million km 1334.3 s (within 0.1 s)', () => {
    expect(Math.abs(analyticDelay(55e9) - 183.5)).toBeLessThan(0.1);
    expect(Math.abs(analyticDelay(400e9) - 1334.3)).toBeLessThan(0.1);
  });
});

describe('light time: solved by iteration', () => {
  for (const [from, to] of [
    ['earth', 'mars'],
    ['mars', 'earth'],
  ]) {
    it(`${from} to ${to}: the residual is below 1 m`, () => {
      for (const departure of DATES) {
        const s = lightTime({ from, to, departure });
        const path = norm(sub(positionAt(to, departure + s.duration), positionAt(from, departure)));
        expect(Math.abs(path - C * s.duration)).toBeLessThan(1);
      }
    });
  }

  it('aims at where the receiver will be at arrival, from where the sender was', () => {
    const departure = at(2027, 1, 1);
    const s = lightTime({ from: 'earth', to: 'mars', departure });
    expect(s.departure).toBe(departure);
    expect(s.arrival).toBe(departure + s.duration);
    expect(s.sendPosition).toEqual(positionAt('earth', departure));
    expect(s.receivePosition).toEqual(positionAt('mars', s.arrival));
    // Mars moves by thousands of km in the minutes the signal needs.
    expect(norm(sub(s.receivePosition, positionAt('mars', departure)))).toBeGreaterThan(1e6);
  });
});

describe('light time: round trip', () => {
  it('is the outbound time plus a reply sent at the moment of arrival', () => {
    const departure = at(2027, 1, 1);
    const trip = roundTrip(departure);
    const outbound = lightTime({ from: 'earth', to: 'mars', departure });
    const reply = lightTime({ from: 'mars', to: 'earth', departure: outbound.arrival });
    expect(trip.outbound).toEqual(outbound);
    expect(trip.reply).toEqual(reply);
    expect(trip.total).toBe(outbound.duration + reply.duration);
  });
});
