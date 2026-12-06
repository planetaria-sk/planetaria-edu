import { describe, it, expect } from 'vitest';
import { LAUNCH_WINDOWS } from '../../../site/lib/physics/launch-window-table.js';
import { LONG, TENTH_DAYS, check, cut } from '../_helpers/launch-sweep.js';

// An independent brute-force scan agrees with the table: every tenth day from 2000 to 2050. The
// days are cut into eight parts, each a test of its own; this file runs the first four, and
// launch-windows-brute-sweep-2.test.js the others.
const PARTS = cut(TENTH_DAYS, 8);
const MINE = PARTS.map((part, k) => [k + 1, part]).slice(0, 4);

describe('launch windows: the brute-force scan every tenth day, part 1 of 2', () => {
  it('has the 23 windows, and eight parts that hold every tenth day once', () => {
    expect(LAUNCH_WINDOWS).toHaveLength(23);
    expect(PARTS.flat()).toEqual(TENTH_DAYS);
    // 2000-01-01 to 2050-01-01 is 18 263 days: dates 0, 10, ... 18 260.
    expect(TENTH_DAYS).toHaveLength(1827);
  });

  it.each(MINE)('every tenth day from 2000 to 2050, part %i of 8', LONG, (_k, part) => {
    for (const d of part) check(d);
  });
});
