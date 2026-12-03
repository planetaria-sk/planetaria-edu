import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, read } from '../_helpers/scan.js';
import { RESERVED_PAGES } from '../../../site/lib/ui/reserved-list.js';

// PL-4.6, amendment A18: the label switch is part of every simulation, present and future. A
// reserved page is not a simulation yet and has no labels on its stage; the epic that builds it
// takes it off the reserved list, and the rule then applies to it (chore c2, A1).
const reserved = new Set(RESERVED_PAGES.map((page) => page.slug));
const simulations = readdirSync(join(ROOT, 'site/simulations'), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !reserved.has(entry.name))
  .map((entry) => entry.name);

describe('policy: every simulation has the shared label switch', () => {
  it('finds the simulations', () => {
    expect(simulations.length).toBeGreaterThanOrEqual(2);
  });

  it.each(simulations)('%s uses it, resets it and takes it as a frame parameter', (slug) => {
    const main = read(join(ROOT, 'site/simulations', slug, 'main.js'));
    expect(main).toMatch(/createLabelsSwitch\(/);
    expect(main).toMatch(/labels\.reset\(\)/);
    expect(main).toMatch(/labels\.set\(parameters\.labels \?\? true\)/);
  });

  it.each(simulations)('%s is covered by the browser tests of the switch', (slug) => {
    expect(read(join(ROOT, 'tests/browser/labels-helpers.js'))).toContain(`slug: '${slug}'`);
  });
});
