import { describe, it, expect } from 'vitest';
import { bestTransfer, transferBetween } from '../../../site/lib/physics/launch-windows.js';
import { LAUNCH_WINDOWS } from '../../../site/lib/physics/launch-window-table.js';
import { propagate } from '../../../site/lib/physics/two-body.js';
import { solarElongation } from '../../../site/lib/physics/geometry.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { DAY } from '../_helpers/orbit.js';
import { LONG } from '../_helpers/launch-sweep.js';

const RAD = Math.PI / 180;

// One sweep of 1983 departures, each flown day by day: its smallest distance from the Sun is one
// number for the whole sweep, so it is not cut into parts. It takes about 3.4 s with coverage on
// an idle machine, the limit of the test is 240 s (LONG).
describe('launch windows: every departure inside a window', () => {
  // A3. The page flies a whole number of days. Sampled every day up to and including arrival, no
  // flight of any window departure comes closer to the Sun, seen from the Earth, than 3.03 deg
  // (at arrival, departure 2005-09-13), so none is ever disrupted at the 2 deg threshold. The
  // figure of 3.37 deg given at STOP 1 had left the arrival out.
  it('is below the limit every day, and no flight comes within 3 deg of the Sun', LONG, () => {
    let nearest = Infinity;
    let days = 0;
    for (const { opens, closes } of LAUNCH_WINDOWS) {
      for (let d = opens; d <= closes; d += DAY) {
        const best = bestTransfer(d);
        expect(best.cost).toBeLessThanOrEqual(7700);
        days++;
        const t = transferBetween(d, Math.round(best.duration / DAY) * DAY);
        for (let k = DAY; k <= t.duration; k += DAY) {
          const ship = propagate({ position: t.position, velocity: t.velocity }, k).position;
          nearest = Math.min(nearest, solarElongation(positionAt('earth', d + k), ship));
        }
      }
    }
    expect(days).toBe(1983);
    expect(nearest / RAD).toBeGreaterThan(3.02);
    expect(nearest / RAD).toBeLessThan(3.05);
  });
});
