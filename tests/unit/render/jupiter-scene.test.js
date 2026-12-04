import { describe, it, expect } from 'vitest';
import {
  HALF_WIDTH,
  MOON_COLOURS,
  UNNAMED,
  drawNotebookRow,
  drawTelescope,
  drawTopView,
  rowLayout,
  telescopeLayout,
  topLayout,
} from '../../../site/lib/render/jupiter-scene.js';
import { computeState } from '../../../site/lib/core/jupiter-state.js';
import { MOONS } from '../../../site/lib/physics/jupiter-moons.js';
import { recorder } from '../_helpers/recorder.js';

const DAY = 86400;
const STRIPS = [
  { width: 340, height: 100 },
  { width: 700, height: 130 },
];
const TOPS = [
  { width: 340, height: 280 },
  { width: 620, height: 200 },
  { width: 850, height: 330 },
];
const galileo = (days, extra = {}) =>
  computeState({ part: 'galileo', offset: days * DAY, ...extra });
const draw = (drawing, ...args) => {
  const { ctx, log } = recorder();
  drawing(ctx, ...args);
  return log;
};
const filled = (log) => log.filter(([n]) => n === 'set fillStyle').map(([, v]) => v);

describe('SIM-011 telescope view (SIM-011.1, .11)', () => {
  it('shows 28 radii either side, east to the left, offsets and disc to one scale', () => {
    expect(HALF_WIDTH).toBe(28);
    for (const size of STRIPS) {
      const state = galileo(1);
      const l = telescopeLayout(state, size);
      expect(l.scale).toBeCloseTo(size.width / 56, 9);
      expect(l.jupiter).toEqual({ x: size.width / 2, y: size.height / 2, radius: l.scale });
      state.system.moons.forEach((moon, i) => {
        expect(l.moons[i].x).toBeCloseTo(size.width / 2 - moon.east * l.scale, 9);
        expect(l.moons[i].y).toBeCloseTo(size.height / 2 - moon.north * l.scale, 9);
      });
    }
  });

  it('keeps every moon of every night of the record in frame', () => {
    for (let days = 0; days <= 8; days += 0.05) {
      for (const size of STRIPS) {
        for (const moon of telescopeLayout(galileo(days), size).moons) {
          expect(moon.x).toBeGreaterThan(0);
          expect(moon.x).toBeLessThan(size.width);
          expect(moon.y).toBeGreaterThan(0);
          expect(moon.y).toBeLessThan(size.height);
        }
      }
    }
  });

  it('draws no point for a moon in front of Jupiter or behind it (SIM-011.7)', () => {
    // 2012-03-10, Io in transit.
    const state = computeState({
      part: 'modern',
      date: { year: 2012, month: 3, day: 10 },
      offset: 0,
      names: true,
    });
    const l = telescopeLayout(state, STRIPS[1]);
    expect(l.moons.map((m) => m.hidden)).toEqual(['front', null, null, null]);
    expect(l.labels.map((a) => a.name)).toEqual(['jupiter', 'europa', 'ganymede', 'callisto']);
    const colours = filled(draw(drawTelescope, state, STRIPS[1]));
    expect(colours).not.toContain(MOON_COLOURS.io);
    expect(colours).toContain(MOON_COLOURS.europa);
  });

  it('draws the moons alike and unnamed until names are asked for (SIM-011.8)', () => {
    const plain = galileo(0);
    expect(telescopeLayout(plain, STRIPS[1]).labels.map((a) => a.name)).toEqual(['jupiter']);
    expect(filled(draw(drawTelescope, plain, STRIPS[1]))).toContain(UNNAMED);
    for (const moon of MOONS) {
      expect(filled(draw(drawTelescope, plain, STRIPS[1]))).not.toContain(MOON_COLOURS[moon]);
      expect(filled(draw(drawTelescope, galileo(0, { names: true }), STRIPS[1]))).toContain(
        MOON_COLOURS[moon],
      );
    }
    expect(new Set([...Object.values(MOON_COLOURS), UNNAMED]).size).toBe(5);
  });

  it('gives each label one side for the whole run (PL-4.7)', () => {
    const sides = {};
    for (let days = 0; days <= 8; days += 0.1) {
      for (const a of telescopeLayout(galileo(days, { names: true }), STRIPS[1]).labels) {
        (sides[a.name] ??= new Set()).add(`${a.side} ${a.radius.toFixed(3)}`);
      }
    }
    expect(Object.keys(sides).sort()).toEqual(['jupiter', ...MOONS].sort());
    for (const set of Object.values(sides)) expect(set.size).toBe(1);
  });

  it('draws Jupiter with its bands and spot, flattened, and writes no text', () => {
    const log = draw(drawTelescope, galileo(0), STRIPS[1]);
    expect(filled(log)).toContain('#c4472f');
    expect(log.filter(([n]) => n === 'scale')[0]).toEqual(['scale', 1, 66854 / 71492]);
    expect(log.some(([n]) => n === 'fillText' || n === 'strokeText')).toBe(false);
    expect(draw(drawTelescope, galileo(0), STRIPS[1])).toEqual(log);
  });
});

describe('SIM-011 view from above (SIM-011.2)', () => {
  it('puts the Earth downward, each moon straight under its place in the telescope view', () => {
    for (const size of TOPS) {
      const state = galileo(3);
      const l = topLayout(state, size);
      state.system.moons.forEach((moon, i) => {
        expect((l.moons[i].x - size.width / 2) / l.scale).toBeCloseTo(-moon.east, 9);
        expect((l.moons[i].y - size.height / 2) / l.scale).toBeCloseTo(moon.above.towards, 9);
        expect(l.orbits[i]).toBeCloseTo(moon.orbitRadius * l.scale, 9);
      });
      expect(l.jupiter.radius).toBeCloseTo(l.scale, 9);
    }
  });

  it('keeps the outer orbit in frame, to scale', () => {
    for (const size of TOPS) {
      const l = topLayout(galileo(0), size);
      expect(l.scale).toBeCloseTo(Math.min(size.width, size.height) / 58, 9);
      expect(Math.max(...l.orbits)).toBeLessThan(Math.min(size.width, size.height) / 2 - 4);
    }
  });

  it('marks a moon that is hidden, with or without names (SIM-011.7)', () => {
    const state = computeState({
      part: 'modern',
      date: { year: 2026, month: 1, day: 10 },
      offset: 0,
    });
    const l = topLayout(state, TOPS[2]);
    expect(l.moons[2].hidden).toBe('behind');
    // Behind: on the far side, away from the Earth.
    expect(l.moons[2].y).toBeLessThan(TOPS[2].height / 2);
    expect(l.labels.map((a) => a.name)).toEqual(['jupiter', 'earth', 'ganymede']);
    const named = topLayout({ ...state, names: true }, TOPS[2]);
    expect(named.labels.map((a) => a.name)).toEqual(['jupiter', 'earth', ...MOONS]);
    const rings = draw(drawTopView, state, TOPS[2]).filter(([n]) => n === 'stroke');
    const plain = draw(drawTopView, galileo(0), TOPS[2]).filter(([n]) => n === 'stroke');
    expect(rings.length).toBe(plain.length + 1);
  });

  it('names Jupiter on its left, out of the way of the label of a moon in front of it', () => {
    const [jupiter] = topLayout(galileo(0), TOPS[2]).labels;
    expect(jupiter).toMatchObject({ name: 'jupiter', side: 'left' });
  });

  it('keeps the name of a moon at one offset, hidden or not (PL-4.7)', () => {
    const offsets = new Set();
    for (let days = 0; days <= 8; days += 0.05) {
      for (const a of topLayout(galileo(days, { names: true }), TOPS[2]).labels) {
        if (MOONS.includes(a.name)) offsets.add(`${a.side} ${a.radius}`);
      }
    }
    const hidden = computeState({
      part: 'modern',
      date: { year: 2026, month: 1, day: 10 },
      offset: 0,
    });
    const ganymede = topLayout(hidden, TOPS[2]).labels.find((a) => a.name === 'ganymede');
    offsets.add(`${ganymede?.side} ${ganymede?.radius}`);
    expect(offsets.size).toBe(1);
  });

  it('draws four orbits, Jupiter and every moon, and writes no text', () => {
    const log = draw(drawTopView, galileo(0, { names: true }), TOPS[2]);
    expect(log.filter(([n]) => n === 'arc').length).toBeGreaterThanOrEqual(9);
    for (const moon of MOONS) expect(filled(log)).toContain(MOON_COLOURS[moon]);
    expect(log.some(([n]) => n === 'fillText' || n === 'strokeText')).toBe(false);
  });
});

describe('SIM-011 a row of the notebook (SIM-011.5)', () => {
  const size = { width: 520, height: 20 };

  it('shows the moons of its night, to one scale that keeps them in the row', () => {
    const [row] = galileo(0).notebook;
    const l = rowLayout(row, size);
    expect(l.scale).toBeCloseTo(Math.min(520 / 56, 20 / 3), 9);
    row.moons.forEach((moon, i) => {
      expect(l.moons[i].x).toBeCloseTo(260 - moon.east * l.scale, 9);
      expect(l.moons[i].y).toBeCloseTo(10 - moon.north * l.scale, 9);
      expect(l.moons[i].y).toBeGreaterThan(0);
      expect(l.moons[i].y).toBeLessThan(20);
    });
    expect(rowLayout(row, { width: 224, height: 20 }).scale).toBeCloseTo(4, 9);
  });

  it('keeps every moon of every night inside its row, also on a narrow window', () => {
    const strays = [];
    const states = [galileo(8)];
    for (const year of [2000, 2012, 2031, 2050]) {
      for (const month of [1, 5, 9, 12]) {
        const date = { year, month, day: 1 };
        for (const days of [8, 17, 29]) {
          states.push(computeState({ part: 'modern', date, offset: days * DAY }));
        }
      }
    }
    for (const state of states) {
      for (const row of state.notebook) {
        if (!row) continue;
        for (const width of [220, 700]) {
          for (const m of rowLayout(row, { width, height: 16 }).moons) {
            if (m.x <= 0 || m.x >= width || m.y <= 0 || m.y >= 16) strays.push(m.name);
          }
        }
      }
    }
    expect(strays).toEqual([]);
  });

  it('leaves out the moons that are hidden, and clears an empty row', () => {
    const state = computeState({
      part: 'modern',
      date: { year: 2012, month: 3, day: 10 },
      offset: 0,
      names: true,
    });
    const colours = filled(draw(drawNotebookRow, state.notebook[0], true, size));
    expect(colours).not.toContain(MOON_COLOURS.io);
    expect(colours).toContain(MOON_COLOURS.callisto);
    expect(draw(drawNotebookRow, null, true, size).map(([n]) => n)).toEqual(['clearRect']);
  });
});
