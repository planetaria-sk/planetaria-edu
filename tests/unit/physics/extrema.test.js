import { describe, it, expect } from 'vitest';
import {
  findExtrema,
  distanceExtrema,
  longestLightTime,
} from '../../../site/lib/physics/extrema.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { lightTime } from '../../../site/lib/physics/light-time.js';
import { DAY, at, norm, sub } from '../_helpers/orbit.js';

const START = at(2000, 1, 1);
const END = at(2050, 1, 1);
const distance = (t) => norm(sub(positionAt('mars', t), positionAt('earth', t)));

/** Independent brute force: half-day scan of the whole window, then one-minute steps. */
function scan(f, better) {
  let best = START;
  for (let t = START; t <= END; t += DAY / 2) if (better(f(t), f(best))) best = t;
  const centre = best;
  for (let t = Math.max(START, centre - DAY); t <= Math.min(END, centre + DAY); t += 60) {
    if (better(f(t), f(best))) best = t;
  }
  return { time: best, value: f(best) };
}

describe('extrema of a function over an interval', () => {
  it('finds the minimum and maximum, including at an end of the interval', () => {
    const { min, max } = findExtrema((x) => Math.cos(x), 0, 4, 0.5);
    expect(max.time).toBeCloseTo(0, 6);
    expect(min.time).toBeCloseTo(Math.PI, 5);
    expect(min.value).toBeCloseTo(-1, 10);
    expect(findExtrema((x) => x, 2, 5, 1).max.time).toBeCloseTo(5, 6);
  });
});

describe('extrema of the Earth-Mars distance in the date window', () => {
  const found = () => distanceExtrema(START, END);

  it('nearest agrees with a brute-force scan', () => {
    const brute = scan(distance, (a, b) => a < b);
    const { nearest } = found();
    expect(Math.abs(nearest.time - brute.time)).toBeLessThan(3600);
    expect(Math.abs(nearest.value - brute.value)).toBeLessThan(1000);
  });

  it('farthest agrees with a brute-force scan', () => {
    const brute = scan(distance, (a, b) => a > b);
    const { farthest } = found();
    expect(Math.abs(farthest.time - brute.time)).toBeLessThan(3600);
    expect(Math.abs(farthest.value - brute.value)).toBeLessThan(1000);
  });

  it('longest one-way light time agrees with a brute-force scan', () => {
    const f = (departure) => lightTime({ from: 'earth', to: 'mars', departure }).duration;
    const brute = scan(f, (a, b) => a > b);
    const longest = longestLightTime(START, END);
    expect(Math.abs(longest.time - brute.time)).toBeLessThan(3600);
    expect(Math.abs(longest.value - brute.value)).toBeLessThan(0.001);
  });
});
