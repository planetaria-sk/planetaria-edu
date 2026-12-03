import { describe, it, expect } from 'vitest';
import {
  createProjection,
  sceneLayout,
  pathCrossesGlow,
  drawScene,
} from '../../../site/lib/render/earth-mars-scene.js';
import { computeState, frameState } from '../../../site/lib/core/earth-mars-state.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { AU, at } from '../_helpers/orbit.js';

const CLEAR = at(2027, 1, 1);
const SUN_R = 695700000;
const SIZES = [300, 358, 600, 900];

/** A canvas context that records every call and every property written to it. */
function recorder() {
  const log = [];
  const ctx = new Proxy(
    {},
    {
      get: (_target, name) =>
        name === 'createRadialGradient'
          ? (...args) => {
              log.push([name, ...args]);
              return { addColorStop: (...a) => log.push(['addColorStop', ...a]) };
            }
          : (...args) => log.push([name, ...args]),
      set: (_target, name, value) => {
        log.push([`set ${String(name)}`, typeof value === 'object' ? 'gradient' : value]);
        return true;
      },
    },
  );
  return { ctx, log };
}

const draw = (state, size = 600) => {
  const { ctx, log } = recorder();
  const stars = generateStars({ seed: 1, width: size, height: size, count: 20 });
  drawScene(ctx, state, { width: size, height: size }, stars);
  return log;
};

describe('scene: projection (top view from the north ecliptic pole)', () => {
  const p = createProjection({ width: 600, height: 600 });

  it('puts the Sun in the centre, x to the right and y up, half the stage at 1.8 au', () => {
    expect(p.toScreen([0, 0, 0])).toEqual({ x: 300, y: 300 });
    expect(p.toScreen([1.8 * AU, 0, 0]).x).toBeCloseTo(600, 9);
    expect(p.toScreen([0, 1.8 * AU, 0]).y).toBeCloseTo(0, 9);
  });

  it('ignores the height above the ecliptic', () => {
    expect(p.toScreen([AU, AU, AU])).toEqual(p.toScreen([AU, AU, 0]));
  });
});

describe('scene: layout', () => {
  it('keeps both whole orbits and both planets inside every stage size, across the window', () => {
    for (const size of SIZES) {
      for (const time of [at(2000, 1, 1), CLEAR, at(2049, 12, 31)]) {
        const l = sceneLayout(computeState({ time, sunEffects: true }), {
          width: size,
          height: size,
        });
        const all = [...l.orbits.earth, ...l.orbits.mars, l.earth, l.mars];
        expect(all.length).toBeGreaterThan(300);
        for (const q of all) {
          expect(Math.min(q.x, q.y)).toBeGreaterThan(5);
          expect(Math.max(q.x, q.y)).toBeLessThan(size - 5);
        }
      }
    }
  });

  it('draws the Sun core at its true size and the glow and planets at the stated sizes', () => {
    const l = sceneLayout(computeState({ time: CLEAR, sunEffects: true }), {
      width: 600,
      height: 600,
    });
    expect(l.sun.coreRadius).toBeCloseTo((SUN_R * 300) / (1.8 * AU), 12);
    expect(l.sun.glowRadius).toBeCloseTo(0.045 * 300, 12);
    expect(l.earth.radius).toBeCloseTo(0.02 * 300, 12);
    expect(l.mars.radius).toBeCloseTo(0.017 * 300, 12);
    const small = sceneLayout(computeState({ time: CLEAR, sunEffects: true }), {
      width: 300,
      height: 300,
    });
    expect(small.earth.radius).toBe(4);
    expect(small.mars.radius).toBe(4);
  });

  it('places the signal between the ends of its leg, as the state says', () => {
    const state = frameState({ time: CLEAR, sunEffects: true, send: true }, 30, 60);
    const l = sceneLayout(state, { width: 600, height: 600 });
    const f = state.signal.progress;
    expect(l.signal.x).toBeCloseTo(l.leg.from.x + f * (l.leg.to.x - l.leg.from.x), 6);
    expect(l.signal.y).toBeCloseTo(l.leg.from.y + f * (l.leg.to.y - l.leg.from.y), 6);
  });

  it('has no signal and no leg when none is travelling', () => {
    const l = sceneLayout(computeState({ time: CLEAR, sunEffects: true }), {
      width: 600,
      height: 600,
    });
    expect(l.signal).toBe(null);
    expect(l.leg).toBe(null);
  });
});

describe('scene: path across the Sun glow (amendment A1)', () => {
  it('is true when the top view of the segment passes within the glow radius (0.081 au)', () => {
    expect(pathCrossesGlow([-AU, 0.08 * AU, 0], [AU, 0.08 * AU, 0])).toBe(true);
    expect(pathCrossesGlow([-AU, 0.082 * AU, 0], [AU, 0.082 * AU, 0])).toBe(false);
  });

  it('is false when the Sun is on the line but beyond an end of the segment', () => {
    expect(pathCrossesGlow([AU, 0, 0], [2 * AU, 0, 0])).toBe(false);
  });

  it('is true on a disrupted date and false on the default date', () => {
    const on = (time) => {
      const { path } = computeState({ time, sunEffects: true });
      return pathCrossesGlow(path.from, path.to);
    };
    expect(on(at(2019, 9, 2))).toBe(true);
    expect(on(CLEAR)).toBe(false);
  });
});

describe('scene: drawing', () => {
  it('same state, same calls', () => {
    const state = computeState({ time: CLEAR, sunEffects: true });
    const log = draw(state);
    expect(log.length).toBeGreaterThan(100);
    expect(draw(state)).toEqual(log);
  });

  it('never writes text', () => {
    const log = draw(frameState({ time: CLEAR, sunEffects: true, send: true }, 30, 60));
    expect(log.length).toBeGreaterThan(100);
    expect(log.filter(([name]) => /Text|font/.test(name))).toEqual([]);
  });

  it('draws the signal after the Sun glow, and only while one travels', () => {
    const idle = draw(computeState({ time: CLEAR, sunEffects: true }));
    const travelling = draw(frameState({ time: CLEAR, sunEffects: true, send: true }, 30, 60));
    const colour = '#8ff0c8';
    expect(idle.some(([n, v]) => n === 'set fillStyle' && v === colour)).toBe(false);
    const signalAt = travelling.findLastIndex(([n, v]) => n === 'set fillStyle' && v === colour);
    const glowAt = travelling.findIndex(([n]) => n === 'createRadialGradient');
    expect(glowAt).toBeGreaterThanOrEqual(0);
    expect(signalAt).toBeGreaterThan(glowAt);
  });
});
