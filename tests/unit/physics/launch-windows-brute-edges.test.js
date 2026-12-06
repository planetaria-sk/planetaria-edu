import { describe, it, expect } from 'vitest';
import { LAUNCH_WINDOWS } from '../../../site/lib/physics/launch-window-table.js';
import { DAY } from '../_helpers/orbit.js';
import { LONG, check, cut } from '../_helpers/launch-sweep.js';

// An independent brute-force scan agrees with the table: every day within 15 days of each
// opening and closing. The 23 windows are cut into six parts, each a test of its own.
const PARTS = cut(LAUNCH_WINDOWS, 6);

describe('launch windows: the brute-force scan at the edges', () => {
  it('has the 23 windows, in six parts that hold each of them once', () => {
    expect(LAUNCH_WINDOWS).toHaveLength(23);
    expect(PARTS.flat()).toEqual(LAUNCH_WINDOWS);
  });

  it.each(PARTS.map((part, k) => [k + 1, part]))(
    'every day within 15 days of each opening and closing, part %i of 6',
    LONG,
    (_k, part) => {
      for (const { opens, closes } of part) {
        for (const edge of [opens, closes]) {
          for (let k = -15; k <= 15; k++) check(edge + k * DAY);
        }
      }
    },
  );
});
