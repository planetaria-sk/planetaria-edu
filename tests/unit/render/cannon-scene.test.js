// SIM-004, Newton's cannon: the drawing of the stage as a function of state and size.
import { describe, it, expect } from 'vitest';
import {
  LABEL_NAMES,
  MOUNTAIN,
  drawScene,
  drawnPoint,
  drawnRadius,
  sceneLayout,
  stageLabels,
} from '../../../site/lib/render/cannon-scene.js';
import {
  LAUNCH_RADIUS,
  PRESET_IDS,
  computeState,
  runOf,
  shotOf,
} from '../../../site/lib/core/cannon-state.js';
import { launchPath } from '../../../site/lib/physics/horizontal-launch.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { recorder } from '../_helpers/recorder.js';

const R = 6371000;
const GM = 3.98600435507e14;
const SLOW = PRESET_IDS.slice(0, 4);
/** Stages as the page gives them: wide windows, tablet, phones. */
const STAGES = [
  { width: 880, height: 750 },
  { width: 620, height: 610 },
  { width: 736, height: 820 },
  { width: 358, height: 597 },
  { width: 326, height: 543 },
];
/** Every speed alone, each beside a slow and a long one, and all together. */
const SETS = [
  ...PRESET_IDS.map((preset) => ({ preset, fired: [] })),
  ...PRESET_IDS.map((preset) => ({ preset, fired: ['car', 'tenKm'] })),
  ...PRESET_IDS.map((preset) => ({ preset, fired: [...PRESET_IDS] })),
];
const SHARES = [0, 0.3, 0.7, 1];
const stateOf = ({ preset, fired }, share = 1) =>
  computeState({ preset, fired, time: share * runOf(preset).duration });
/** A size for each label, generous for the wording and the font of a page. */
const extents = (names) =>
  Object.fromEntries(
    names.map((name) => {
      let width = 84;
      if (['earth', 'mountain', 'cannon', 'scale'].includes(name)) width = 44;
      if (name === 'closeup') width = 150;
      if (name.startsWith('continues')) width = 140;
      return [name, { width, height: 16 }];
    }),
  );
const inside = (p, box, slack = 0.5) =>
  p.x >= box.x - slack &&
  p.y >= box.y - slack &&
  p.x <= box.x + box.width + slack &&
  p.y <= box.y + box.height + slack;
const label = (set) => JSON.stringify(set);

describe('SIM-004.1 and .2 the mountain and the mapping of heights', () => {
  it('draws the mountain 20 to 25 percent of the drawn radius of the Earth', () => {
    expect(MOUNTAIN).toBeGreaterThanOrEqual(0.2);
    expect(MOUNTAIN).toBeLessThanOrEqual(0.25);
    for (const size of STAGES) {
      const { earth, mountain } = sceneLayout(stateOf(SETS[0], 0), size);
      const top = Math.min(...mountain.map((p) => p.y));
      const height = (earth.y - top) / earth.radius - 1;
      expect(height).toBeGreaterThanOrEqual(0.2);
      expect(height).toBeLessThanOrEqual(0.25);
    }
  });

  it('puts the ground at 1 and the launch point at the top of the mountain', () => {
    expect(drawnRadius(R)).toBeCloseTo(1, 12);
    expect(drawnRadius(LAUNCH_RADIUS)).toBeCloseTo(1 + MOUNTAIN, 12);
    expect(drawnRadius((R + LAUNCH_RADIUS) / 2)).toBeCloseTo(1 + MOUNTAIN / 2, 12);
  });

  // The shape of every orbit is the model's: above the launch point one factor for all heights.
  it('keeps the shape of every path above the launch point', () => {
    const factor = (1 + MOUNTAIN) / LAUNCH_RADIUS;
    for (const radius of [LAUNCH_RADIUS, 2 * R, 4 * R]) {
      expect(drawnRadius(radius)).toBeCloseTo(radius * factor, 12);
    }
    const p = drawnPoint({ angle: Math.PI / 2, radius: 2 * LAUNCH_RADIUS });
    expect(p.x).toBeCloseTo(2 * (1 + MOUNTAIN), 12);
    expect(p.y).toBeCloseTo(0, 12);
  });

  it('starts every path at the muzzle of the cannon', () => {
    for (const set of SETS) {
      for (const size of STAGES) {
        const layout = sceneLayout(stateOf(set), size);
        for (const shot of layout.shots) {
          expect(shot.trail[0].x).toBeCloseTo(layout.cannon.muzzle.x, 6);
          expect(shot.trail[0].y).toBeCloseTo(layout.cannon.muzzle.y, 6);
        }
        expect(layout.cannon.base.x).toBeLessThan(layout.cannon.muzzle.x);
        // Horizontally: the barrel points the way the ball sets off.
        expect(layout.cannon.base.y).toBeCloseTo(layout.cannon.muzzle.y, 6);
      }
    }
  });

  it('puts the ball where the model has it', () => {
    for (const preset of PRESET_IDS) {
      const state = stateOf({ preset, fired: [] }, 0.6);
      const layout = sceneLayout(state, STAGES[0]);
      const at = drawnPoint(state.ball);
      expect(layout.ball.x).toBeCloseTo(layout.earth.x + at.x * layout.earth.radius, 6);
      expect(layout.ball.y).toBeCloseTo(layout.earth.y - at.y * layout.earth.radius, 6);
    }
  });
});

describe('SIM-004.6 the camera', () => {
  it('shows the Earth, the mountain and every whole path of the stage in the main view', () => {
    for (const set of SETS) {
      for (const size of STAGES) {
        const layout = sceneLayout(stateOf(set, 0), size);
        const { earth, main } = layout;
        const points = [
          { x: earth.x - earth.radius, y: earth.y },
          { x: earth.x + earth.radius, y: earth.y },
          { x: earth.x, y: earth.y + earth.radius },
          ...layout.mountain,
          ...layout.shots.flatMap((shot) => shot.full),
        ];
        const out = points.filter((p) => !inside(p, main));
        expect(out, `${label(set)} ${size.width}`).toEqual([]);
      }
    }
  });

  it('does not move while time runs', () => {
    for (const set of SETS) {
      const [first, ...rest] = SHARES.map((share) => {
        // The current shot counts as fired from the start, so that the shots stay the same.
        const state = stateOf({ ...set, fired: [...set.fired, set.preset] }, share);
        const { earth, main, shots } = sceneLayout(state, STAGES[0]);
        return { earth, main, full: shots.map((shot) => shot.full) };
      });
      for (const later of rest) expect(later).toEqual(first);
    }
  });

  // Every preset's ellipse whole, at a size at which the Earth and the cannon stay readable.
  it('keeps the Earth and the cannon readable on every stage', () => {
    for (const set of SETS) {
      for (const size of STAGES) {
        const { earth, cannon } = sceneLayout(stateOf(set), size);
        expect(2 * earth.radius, `${label(set)} ${size.width}`).toBeGreaterThanOrEqual(80);
        expect(cannon.muzzle.x - cannon.base.x).toBeGreaterThanOrEqual(12);
      }
    }
  });

  it('gives the Earth most of a wide stage when nothing long is on it', () => {
    const { earth } = sceneLayout(stateOf({ preset: 'circular', fired: [] }), STAGES[0]);
    expect(2 * earth.radius).toBeGreaterThan(0.65 * STAGES[0].height);
  });

  it('shows an open path to the end of its run, and draws it on beyond', () => {
    const layout = sceneLayout(stateOf({ preset: 'escape', fired: [] }), STAGES[0]);
    const [shot] = layout.shots;
    expect(inside(shot.full.at(-1), layout.main)).toBe(true);
    expect(shot.beyond.length).toBeGreaterThan(10);
    expect(layout.continues).toEqual({ escape: shot.full.at(-1) });
    expect(sceneLayout(stateOf({ preset: 'tenKm', fired: [] }), STAGES[0]).continues).toEqual({});
    // Not before the ball has got there.
    expect(sceneLayout(stateOf({ preset: 'escape', fired: [] }, 0.5), STAGES[0]).continues).toEqual(
      {},
    );
  });
});

describe('SIM-004.8 the close-up', () => {
  it('is there whenever a slow shot is on the stage, current or kept', () => {
    for (const set of SETS) {
      const slow = [set.preset, ...set.fired].some((preset) => SLOW.includes(preset));
      const layout = sceneLayout(stateOf(set), STAGES[0]);
      expect(layout.closeUp !== null, label(set)).toBe(slow);
      expect(layout.main.height < STAGES[0].height).toBe(slow);
    }
  });

  // The reason for it: at the scale of the Earth the whole fall is too small to see.
  it('is needed: no slow shot gets 10 px along the ground in the main view', () => {
    for (const preset of SLOW) {
      for (const size of STAGES) {
        const [shot] = sceneLayout(stateOf({ preset, fired: [] }), size).shots;
        expect(shot.full.at(-1).x - shot.full[0].x).toBeLessThan(10);
      }
    }
  });

  it('is drawn at one scale both ways: true shape', () => {
    for (const preset of SLOW) {
      const state = stateOf({ preset, fired: [] });
      const { closeUp } = sceneLayout(state, STAGES[0]);
      const [shot] = closeUp.shots;
      const end = state.shots[0].points.at(-1);
      const dx = end.radius * Math.sin(end.angle);
      const dy = end.radius * Math.cos(end.angle) - LAUNCH_RADIUS;
      expect(shot.trail.at(-1).x - shot.trail[0].x).toBeCloseTo(dx * closeUp.pixelsPerMetre, 6);
      expect(shot.trail[0].y - shot.trail.at(-1).y).toBeCloseTo(dy * closeUp.pixelsPerMetre, 6);
    }
  });

  // 24 px: on a phone the fall at Mach 5 is 78 km long and 10 km high, at one scale both ways.
  it('shows the slow shots large enough to read', () => {
    for (const size of STAGES) {
      for (const preset of SLOW) {
        const [shot] = sceneLayout(stateOf({ preset, fired: [] }), size).closeUp.shots;
        expect(shot.trail.at(-1).y - shot.trail[0].y, `${preset} ${size.width}`).toBeGreaterThan(
          24,
        );
        expect(shot.trail.at(-1).x - shot.trail[0].x).toBeGreaterThan(8);
      }
    }
  });

  it('holds every fall, the ground, the cannon and the scale bar inside its box', () => {
    for (const set of SETS) {
      for (const size of STAGES) {
        const { closeUp, main } = sceneLayout(stateOf(set), size);
        if (!closeUp) continue;
        const { box, bar } = closeUp;
        expect(box.y).toBeGreaterThanOrEqual(main.y + main.height - 0.5);
        expect(box.y + box.height).toBeLessThanOrEqual(size.height + 0.5);
        const points = [
          ...closeUp.shots.flatMap((shot) => shot.full),
          closeUp.cannon.base,
          closeUp.cannon.muzzle,
          { x: bar.x, y: bar.y },
          { x: bar.x + bar.length, y: bar.y },
        ];
        expect(points.filter((p) => !inside(p, box))).toEqual([]);
      }
    }
  });

  it('has a scale bar of a round length that is what it says', () => {
    for (const set of SETS) {
      for (const size of STAGES) {
        const { closeUp } = sceneLayout(stateOf(set), size);
        if (!closeUp) continue;
        const { length, km } = closeUp.bar;
        expect([1, 2, 5, 10, 20, 50]).toContain(km);
        expect(length).toBeCloseTo(km * 1000 * closeUp.pixelsPerMetre, 9);
        expect(length).toBeGreaterThan(20);
      }
    }
  });

  it('keeps its scale while time runs', () => {
    for (const preset of SLOW) {
      const scales = SHARES.map(
        (share) =>
          sceneLayout(stateOf({ preset, fired: [] }, share), STAGES[0]).closeUp.pixelsPerMetre,
      );
      expect(new Set(scales).size).toBe(1);
    }
  });

  it('has the ball of a slow shot, and none of a long one', () => {
    expect(
      sceneLayout(stateOf({ preset: 'car', fired: [] }, 0.5), STAGES[0]).closeUp.ball,
    ).not.toBeNull();
    expect(
      sceneLayout(stateOf({ preset: 'tenKm', fired: ['car'] }), STAGES[0]).closeUp.ball,
    ).toBeNull();
  });
});

describe('SIM-004.11 and PL-4.7 the labels', () => {
  const shown = (layout) => {
    const names = Object.keys(layout.anchors);
    return stageLabels(layout, extents(names));
  };

  it('names every shot on the stage once it has been drawn that far', () => {
    const all = sceneLayout(stateOf({ preset: 'escape', fired: [...PRESET_IDS] }), STAGES[0]);
    for (const preset of PRESET_IDS) expect(all.anchors[`shot-${preset}`], preset).toBeDefined();
    // Nothing is named before it is there.
    for (const preset of PRESET_IDS) {
      const start = sceneLayout(stateOf({ preset, fired: [] }, 0), STAGES[0]);
      expect(Object.keys(start.anchors).filter((n) => n.startsWith('shot-'))).toEqual([]);
      const done = sceneLayout(stateOf({ preset, fired: [] }, 1), STAGES[0]);
      expect(done.anchors[`shot-${preset}`], preset).toBeDefined();
    }
  });

  it('knows no other label than those of its list', () => {
    for (const set of SETS) {
      for (const name of Object.keys(sceneLayout(stateOf(set), STAGES[0]).anchors)) {
        expect(LABEL_NAMES).toContain(name);
      }
    }
    // Five fixed names, one for each speed, one note for each of the two open paths.
    expect(LABEL_NAMES).toHaveLength(7 + PRESET_IDS.length);
  });

  it('keeps every label at one offset from the thing it names, through every state', () => {
    const offsets = new Map();
    for (const size of STAGES) {
      for (const set of SETS) {
        for (const share of SHARES) {
          const layout = sceneLayout(stateOf(set, share), size);
          for (const [name, box] of Object.entries(shown(layout))) {
            const offset = `${(box.x - layout.anchors[name].x).toFixed(6)},${(box.y - layout.anchors[name].y).toFixed(6)}`;
            offsets.set(name, (offsets.get(name) ?? new Set()).add(offset));
          }
        }
      }
    }
    expect(offsets.size).toBe(LABEL_NAMES.length);
    for (const [name, found] of offsets) expect([...found], name).toHaveLength(1);
  });

  it('keeps every label in the stage', () => {
    for (const size of STAGES) {
      for (const set of SETS) {
        for (const share of SHARES) {
          const boxes = shown(sceneLayout(stateOf(set, share), size));
          const frame = { x: 0, y: 0, ...size };
          for (const [name, box] of Object.entries(boxes)) {
            const corners = [box, { x: box.x + box.width, y: box.y + box.height }];
            expect(
              corners.every((c) => inside(c, frame)),
              `${name} ${label(set)} ${share} ${size.width}x${size.height}`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('sets the speeds of the slow shots in rows of their own under their impacts', () => {
    const layout = sceneLayout(stateOf({ preset: 'mach5', fired: [...SLOW] }), STAGES[3]);
    const boxes = shown(layout);
    const rows = SLOW.map((preset) => boxes[`shot-${preset}`]);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].y).toBeGreaterThanOrEqual(rows[i - 1].y + rows[i - 1].height - 0.5);
    }
  });
});

// SIM-004.6: a path that goes on is seen going on, not only said to.
describe('SIM-004.6 the continuation of an escape path', () => {
  const OPEN = ['escape', 'thirteenKm'];

  /** The length of the dotted line that lies inside the part of the stage with the paths. */
  const seen = (points, main) =>
    points
      .slice(1)
      .reduce(
        (sum, p, i) =>
          inside(p, main) && inside(points[i], main)
            ? sum + Math.hypot(p.x - points[i].x, p.y - points[i].y)
            : sum,
        0,
      );

  it('has a good length of itself inside the stage', () => {
    for (const preset of OPEN) {
      for (const size of STAGES) {
        for (const fired of [[], [...PRESET_IDS]]) {
          const layout = sceneLayout(stateOf({ preset, fired }), size);
          const shot = layout.shots.find((s) => s.preset === preset);
          expect(seen(shot.beyond, layout.main), `${preset} ${size.width}`).toBeGreaterThan(40);
        }
      }
    }
  });

  // PL-4.7: two paths go on, so each has its own note; neither note moves to the other.
  it('says so at the end of each open path, where it stays', () => {
    for (const [current, kept] of [OPEN, [...OPEN].reverse()]) {
      const before = sceneLayout(stateOf({ preset: current, fired: [kept] }, 0.5), STAGES[0]);
      expect(Object.keys(before.continues)).toEqual([kept]);
      const after = sceneLayout(stateOf({ preset: current, fired: [kept] }, 1), STAGES[0]);
      expect(after.anchors[`continues-${kept}`]).toEqual(before.anchors[`continues-${kept}`]);
      for (const preset of OPEN) {
        const shot = after.shots.find((s) => s.preset === preset);
        expect(after.anchors[`continues-${preset}`]).toEqual(shot.full.at(-1));
      }
    }
  });

  it('does not run the hyperbola through its own speed', () => {
    for (const size of STAGES) {
      for (const fired of [[], [...PRESET_IDS]]) {
        const layout = sceneLayout(stateOf({ preset: 'thirteenKm', fired }), size);
        const box = stageLabels(layout, extents(Object.keys(layout.anchors)))['shot-thirteenKm'];
        const shot = layout.shots.find((s) => s.preset === 'thirteenKm');
        expect(
          shot.full.filter((p) => inside(p, box, -1)),
          `${size.width}`,
        ).toEqual([]);
      }
    }
  });

  it('keeps the names and notes of the two open paths clear of one another', () => {
    const names = OPEN.flatMap((preset) => [`shot-${preset}`, `continues-${preset}`]);
    const cross = (a, b) =>
      a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    for (const size of STAGES) {
      for (const fired of [OPEN, [...PRESET_IDS]]) {
        const layout = sceneLayout(stateOf({ preset: 'thirteenKm', fired }), size);
        const boxes = stageLabels(layout, extents(Object.keys(layout.anchors)));
        const others = Object.keys(boxes).filter((n) => /^shot-(circular|tenKm)$/.test(n));
        for (const name of names) {
          expect(boxes[name], name).toBeDefined();
          for (const other of [...names, ...others].filter((n) => n !== name)) {
            expect(cross(boxes[name], boxes[other]), `${name} ${other} ${size.width}`).toBe(false);
          }
        }
      }
    }
  });
});

// PL-4.6: what points from a speed to its impact belongs to the label, and hides with it.
describe('SIM-004 the leaders of the speeds', () => {
  it('are not drawn on the canvas', () => {
    const state = stateOf({ preset: 'mach5', fired: [...SLOW] });
    const size = STAGES[0];
    const { ctx, log } = recorder();
    drawScene(ctx, state, size, []);
    const calls = JSON.stringify(log);
    sceneLayout(state, size).closeUp.shots.forEach((shot, row) => {
      const end = shot.full.at(-1);
      expect(calls).not.toContain(JSON.stringify(['lineTo', end.x, end.y + 4 + row * 16]));
    });
  });
});

describe('SIM-004 drawing', () => {
  const size = STAGES[0];
  const stars = generateStars({ seed: 1, count: 20, ...size });
  const draw = (state) => {
    const { ctx, log } = recorder();
    drawScene(ctx, state, size, stars);
    return log;
  };

  it('is a pure function of state and size, and writes no text', () => {
    for (const set of SETS.slice(-7)) {
      const log = draw(stateOf(set, 0.7));
      expect(draw(stateOf(set, 0.7))).toEqual(log);
      expect(log.filter(([name]) => /Text/.test(name))).toEqual([]);
      expect(log.length).toBeGreaterThan(100);
    }
  });

  it('draws kept shots dashed and the current one unbroken', () => {
    const dashes = (state) =>
      draw(state).filter(([name, value]) => name === 'setLineDash' && value.length > 0).length;
    const alone = dashes(stateOf({ preset: 'tenKm', fired: [] }));
    expect(dashes(stateOf({ preset: 'tenKm', fired: ['circular', 'car'] }))).toBeGreaterThan(alone);
  });

  it('draws something else after the ball has moved', () => {
    expect(draw(stateOf({ preset: 'car', fired: [] }, 0.2))).not.toEqual(
      draw(stateOf({ preset: 'car', fired: [] }, 0.8)),
    );
  });

  it('draws a hyperbola of another speed than the preset', () => {
    const shot = shotOf(
      launchPath({ radius: LAUNCH_RADIUS, speed: 12000, mu: GM, surfaceRadius: R }),
    );
    const base = computeState({ preset: 'escape', time: shot.duration });
    const state = {
      ...base,
      shots: [{ ...shot, preset: 'escape', speed: 12000, current: true, trail: shot.points }],
    };
    const layout = sceneLayout(state, size);
    expect(layout.shots[0].full.every((p) => inside(p, layout.main))).toBe(true);
    expect(draw(state).length).toBeGreaterThan(100);
  });
});
