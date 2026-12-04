import { describe, it, expect } from 'vitest';
import {
  PORT_RANGE,
  PRIMARY_PORTS,
  TEST_ROOT_PORT,
  TEST_SUBPATH_PORT,
  portsFor,
} from '../../browser/ports.js';

// Epic E1.3, preliminary: two implementer sessions run the browser tests at the same time, so the
// two ports follow from the name of the worktree's directory.
const at = (name) => `/somewhere/${name}`;
const WORKTREES = ['planetaria-edu-wt-supernova-refsdal', 'planetaria-edu-wt-kepler-second-law'];
const MANY = Array.from({ length: 500 }, (_, i) => `planetaria-edu-wt-topic-${i}`);

describe('policy: the ports of the browser tests', () => {
  it('stable: the same path gives the same pair', () => {
    for (const name of WORKTREES) {
      expect(portsFor(at(name), {})).toEqual(portsFor(at(name), {}));
      expect(portsFor(`${at(name)}/`, {})).toEqual(portsFor(at(name), {}));
      expect(portsFor(`/another/place/${name}`, {})).toEqual(portsFor(at(name), {}));
    }
    expect(portsFor(at(WORKTREES[0]), {})).toEqual({ root: 4790, subpath: 4791 });
  });

  it('distinct: the two ports differ, and the two planned worktrees differ', () => {
    const [a, b] = WORKTREES.map((name) => portsFor(at(name), {}));
    expect(new Set([a.root, a.subpath, b.root, b.subpath]).size).toBe(4);
  });

  it('range: many names stay inside the safe range, as distinct pairs', () => {
    expect(PORT_RANGE).toEqual({ first: 4400, last: 4999 });
    for (const name of MANY) {
      const { root, subpath } = portsFor(at(name), {});
      expect(root).toBeGreaterThanOrEqual(PORT_RANGE.first);
      expect(subpath).toBeLessThanOrEqual(PORT_RANGE.last);
      expect(subpath).toBe(root + 1);
      expect(root % 2).toBe(0);
    }
    expect(new Set(MANY.map((name) => portsFor(at(name), {}).root)).size).toBeGreaterThan(200);
  });

  it('primary: the primary checkout keeps the ports it always had', () => {
    expect(PRIMARY_PORTS).toEqual({ root: 4373, subpath: 4374 });
    expect(portsFor(at('planetaria-edu'), {})).toEqual(PRIMARY_PORTS);
  });

  it('override: the environment wins, each port on its own', () => {
    const env = { PLANETARIA_TEST_ROOT_PORT: '5301', PLANETARIA_TEST_SUBPATH_PORT: '5302' };
    expect(portsFor(at(WORKTREES[0]), env)).toEqual({ root: 5301, subpath: 5302 });
    expect(portsFor(at('planetaria-edu'), { PLANETARIA_TEST_ROOT_PORT: '5301' })).toEqual({
      root: 5301,
      subpath: 4374,
    });
  });

  it.each(['', 'abc', '80', '70000', '5301.5', ' 5301'])('override: "%s" is refused', (value) => {
    expect(() => portsFor(at('planetaria-edu'), { PLANETARIA_TEST_ROOT_PORT: value })).toThrow(
      /PLANETARIA_TEST_ROOT_PORT/,
    );
  });

  it('override: two equal ports are refused', () => {
    expect(() => portsFor(at('planetaria-edu'), { PLANETARIA_TEST_ROOT_PORT: '4374' })).toThrow(
      /differ/,
    );
  });

  it('the exported ports are those of this checkout', () => {
    const here = new URL('../../../', import.meta.url).pathname;
    expect({ root: TEST_ROOT_PORT, subpath: TEST_SUBPATH_PORT }).toEqual(
      portsFor(here, process.env),
    );
  });
});
