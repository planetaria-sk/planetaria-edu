import { describe, it, expect } from 'vitest';
import {
  ARRIVAL_ORDER,
  COMMON_SPEED,
  DURATION_SECONDS,
  FADE,
  LEFT,
  PATHS,
  PHASES,
  RIGHT,
  STEPS,
  VIEW,
  createSceneClock,
  createSession,
  frameState,
  nextStep,
  sceneState,
} from '../../../site/lib/core/refsdal-scene.js';

// An illustration (SIM-006, scientific standard rule 5): nothing here is validated against
// nature. These tests hold the drawing to the contract's scene rules and to amendments A2 to A4.
const IDS = ['a', 'b', 'c', 'd', 'e'];
const FIFTH = 'e';
const byId = (list) => Object.fromEntries((list ?? []).map((item) => [item.id, item]));
const path = (id) => byId(PATHS)[id];
const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const arrivals = () => ARRIVAL_ORDER.map((id) => path(id).arrival);
const inZone = (p) => distance(p, LEFT.zone) < LEFT.zone.radius;
const pulse = (id, progress) => byId(sceneState(progress).paths)[id].pulse;

/** Samples of one pulse over its journey: where it is and how fast it moves there. */
function journey(id, step = 0.002) {
  const out = [];
  for (let p = 0; p + step < path(id).arrival; p += step) {
    const from = pulse(id, p);
    const to = pulse(id, p + step);
    out.push({ from, to, speed: distance(from, to) / step });
  }
  return out;
}

const segmentDistance = (p, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const u = Math.min(Math.max(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy), 0), 1);
  return distance(p, { x: a.x + u * dx, y: a.y + u * dy });
};
const cross = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

describe('refsdal scene, rule 1: arrivals', () => {
  it('has five paths', () => {
    expect(PATHS.map((p) => p.id)).toEqual(IDS);
    expect([...ARRIVAL_ORDER].sort()).toEqual(IDS);
  });

  it('brings four close together, early and in a fixed order', () => {
    expect(ARRIVAL_ORDER).toEqual(['c', 'b', 'a', 'd', FIFTH]);
    const four = arrivals().slice(0, 4);
    expect(four).toEqual([...four].sort((x, y) => x - y));
    expect(four[3] - four[0]).toBeLessThanOrEqual(0.15);
    expect(four[3]).toBeLessThan(0.55);
  });

  it('brings the fifth clearly later, and the fourth apart from the three before it', () => {
    const [first, second, third, fourth, fifth] = arrivals();
    expect(fifth).toBeCloseTo(0.88, 6);
    expect(fifth - fourth).toBeGreaterThan(2 * (fourth - first));
    expect(fourth - third).toBeGreaterThan(Math.max(second - first, third - second));
  });

  it('lets no two arrivals coincide: each image fades in fully before the next one', () => {
    const times = arrivals();
    for (let i = 1; i < times.length; i++) {
      expect(times[i] - times[i - 1]).toBeGreaterThan(FADE.length);
    }
  });
});

describe('refsdal scene, rule 2: an image is visible exactly when its pulse has arrived', () => {
  const probes = () => [0, 1, ...arrivals().flatMap((t) => [t - 1e-9, t, t + 1e-9])];

  it('at the ends and just before, at and after every arrival', () => {
    for (const progress of probes()) {
      const state = sceneState(progress);
      expect(state.paths.map((p) => p.id)).toEqual(IDS);
      expect(state.images.map((i) => i.id)).toEqual(IDS);
      for (const id of IDS) {
        const { arrived, pulse: at } = byId(state.paths)[id];
        expect(arrived, `${id} at ${progress}`).toBe(progress >= path(id).arrival);
        expect(byId(state.images)[id].visible).toBe(arrived);
        expect(at === null).toBe(arrived);
      }
    }
  });

  it('fades an image in from the first value to full', () => {
    const t = path('c').arrival;
    const fade = (progress) => byId(sceneState(progress).images).c.fade;
    expect(fade(t - 1e-9)).toBe(0);
    expect(fade(t)).toBeCloseTo(FADE.from, 9);
    expect(fade(t + FADE.length / 2)).toBeCloseTo((1 + FADE.from) / 2, 6);
    expect(fade(t + FADE.length)).toBeCloseTo(1, 9);
    expect(fade(1)).toBe(1);
  });
});

describe('refsdal scene, rule 3: the paths', () => {
  it('starts every path at the supernova and ends it at the Earth', () => {
    for (const p of PATHS) {
      expect(distance(p.points[0], LEFT.source)).toBeLessThan(1e-12);
      expect(distance(p.points.at(-1), LEFT.earth)).toBeLessThan(1e-12);
    }
  });

  it('is straight outside the bend, which lies at the cluster, and smooth at its ends', () => {
    for (const p of PATHS) {
      const { from, control, to } = p.bend;
      expect(from.x).toBeGreaterThanOrEqual(0.4 - 1e-12);
      expect(to.x).toBeLessThanOrEqual(0.6 + 1e-12);
      // The ends of the bend lie on the straight lines to the control point: no kink.
      expect(cross(LEFT.source, from, control)).toBeCloseTo(0, 12);
      expect(cross(control, to, LEFT.earth)).toBeCloseTo(0, 12);
      for (const q of p.points) {
        if (q.x < from.x) expect(segmentDistance(q, LEFT.source, from)).toBeLessThan(1e-12);
        if (q.x > to.x) expect(segmentDistance(q, to, LEFT.earth)).toBeLessThan(1e-12);
      }
    }
  });

  it('bends every path toward the cluster, by an amount that can be seen', () => {
    for (const p of PATHS) {
      const middle = p.points.reduce((a, b) => (Math.abs(b.x - 0.5) < Math.abs(a.x - 0.5) ? b : a));
      // A path passing above the cluster comes down to the Earth after rising from the
      // supernova (y grows downward), a path passing below it the other way round.
      const above = middle.y < LEFT.cluster.y;
      const rise = LEFT.source.y - p.bend.control.y;
      expect(above ? rise : -rise, p.id).toBeGreaterThan(0.04);
    }
  });

  it('crosses neither the centre of the cluster nor the elliptical galaxy', () => {
    for (const p of PATHS) {
      for (const q of p.points) {
        expect(distance(q, LEFT.cluster), p.id).toBeGreaterThan(LEFT.cluster.core);
        expect(distance(q, LEFT.galaxy), p.id).toBeGreaterThan(LEFT.galaxy.radius);
      }
    }
  });

  it('lies inside the view', () => {
    expect(VIEW).toEqual({ width: 1, height: 0.75 });
    for (const q of PATHS.flatMap((p) => p.points)) {
      expect(q.x).toBeGreaterThan(0);
      expect(q.x).toBeLessThan(VIEW.width);
      expect(q.y).toBeGreaterThan(0.03);
      expect(q.y).toBeLessThan(VIEW.height - 0.03);
    }
  });
});

describe('refsdal scene, amendments A2 to A4: one speed, slowed near the cluster', () => {
  it('shades a zone around the cluster that holds neither the supernova nor the Earth', () => {
    expect({ x: LEFT.zone.x, y: LEFT.zone.y }).toEqual({ x: LEFT.cluster.x, y: LEFT.cluster.y });
    expect(inZone(LEFT.source)).toBe(false);
    expect(inZone(LEFT.earth)).toBe(false);
    expect(LEFT.zone.y + LEFT.zone.radius).toBeLessThanOrEqual(VIEW.height + 1e-9);
  });

  it('gives the zone clear room from the frame, above all below it (A14)', () => {
    // Room for the name of the zone between its edge and the frame.
    expect(VIEW.height - (LEFT.zone.y + LEFT.zone.radius)).toBeGreaterThanOrEqual(0.08);
    for (const q of PATHS.flatMap((p) => p.points)) expect(q.y).toBeGreaterThanOrEqual(0.05);
  });

  it('sends all five pulses off together from the supernova', () => {
    for (const id of IDS) expect(distance(pulse(id, 0), LEFT.source)).toBeLessThan(1e-12);
  });

  it('keeps every pulse on its path', () => {
    for (const id of IDS) {
      const { points } = path(id);
      for (const { from } of journey(id, 0.02)) {
        const off = Math.min(...points.slice(1).map((q, i) => segmentDistance(from, points[i], q)));
        expect(off, id).toBeLessThan(1e-9);
      }
    }
  });

  it('outside the zone moves every pulse at the common speed (scene rule 6)', () => {
    let checked = 0;
    for (const id of IDS) {
      const { from: bendStart, to: bendEnd } = path(id).bend;
      for (const { from, to, speed } of journey(id)) {
        // On the straight parts, where the distance between two places is the way between them.
        const straight = to.x < bendStart.x || from.x > bendEnd.x;
        if (!straight || inZone(from) || inZone(to)) continue;
        expect(speed, `${id} at x ${from.x}`).toBeCloseTo(COMMON_SPEED, 6);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(500);
  });

  it('keeps the common speed outside the zone on the bends too (scene rule 6)', () => {
    let checked = 0;
    for (const id of IDS) {
      const { from: bendStart, to: bendEnd } = path(id).bend;
      for (const { from, to, speed } of journey(id, 0.0005)) {
        if (from.x < bendStart.x || to.x > bendEnd.x || inZone(from) || inZone(to)) continue;
        expect(speed / COMMON_SPEED, `${id} at x ${from.x}`).toBeCloseTo(1, 4);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('keeps the two outermost paths, and only those, outside the zone (A11)', () => {
    const outside = PATHS.filter((p) => p.closest > LEFT.zone.radius).map((p) => p.id);
    expect(outside).toEqual(['a', 'b']);
  });

  it('never moves a pulse faster than the common speed', () => {
    for (const id of IDS) {
      for (const { speed } of journey(id, 0.0007)) {
        expect(speed).toBeLessThanOrEqual(COMMON_SPEED * (1 + 1e-9));
      }
    }
  });

  it('slows a pulse inside the zone, more the deeper its path passes', () => {
    const passes = IDS.map((id) => {
      // Short steps: on a bend the straight distance between two places is shorter than the way.
      const samples = journey(id, 0.0005);
      return {
        id,
        closest: path(id).closest,
        slowest: Math.min(...samples.map((s) => s.speed)) / COMMON_SPEED,
      };
    }).sort((p, q) => p.closest - q.closest);
    expect(passes[0].id).toBe(FIFTH);
    for (const { closest, slowest } of passes) {
      if (closest < LEFT.zone.radius) expect(slowest).toBeLessThan(1 - 1e-4);
      else expect(slowest).toBeGreaterThan(1 - 1e-4);
    }
    const slowed = passes.filter((p) => p.closest < LEFT.zone.radius);
    expect(slowed.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < slowed.length; i++) {
      expect(slowed[i].slowest).toBeGreaterThan(slowed[i - 1].slowest);
    }
  });

  it('makes an arrival from the length of a path and the slowing on it, nothing else', () => {
    for (const p of PATHS) {
      const unslowed = p.length / COMMON_SPEED;
      if (p.closest > LEFT.zone.radius) expect(p.arrival).toBeCloseTo(unslowed, 9);
      else expect(p.arrival).toBeGreaterThan(unslowed);
    }
  });
});

describe('refsdal scene, rule 4: the telescope view', () => {
  const image = (id) => byId(RIGHT.images)[id];
  const host = (id) => byId(RIGHT.hosts)[id];
  const FOUR = ['a', 'b', 'c', 'd'];

  it('puts the four early images around the elliptical galaxy', () => {
    expect(RIGHT.images.map((i) => i.id)).toEqual(IDS);
    const around = FOUR.map((id) => image(id));
    for (const q of around) {
      expect(distance(q, RIGHT.lens)).toBeGreaterThan(RIGHT.lens.radius);
      expect(distance(q, RIGHT.lens)).toBeLessThan(0.11);
      expect(q.host).toBe('cross');
    }
    // One in each quarter: above, below, left and right of the galaxy.
    const sides = around.map((q) => {
      const dx = q.x - RIGHT.lens.x;
      const dy = q.y - RIGHT.lens.y;
      if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
      return dy > 0 ? 'below' : 'above';
    });
    expect(sides.sort()).toEqual(['above', 'below', 'left', 'right']);
  });

  it('puts the fifth in another image of the host galaxy, away from the cross', () => {
    expect(RIGHT.hosts.map((h) => h.id)).toEqual(['cross', 'second', 'third']);
    expect(image(FIFTH).host).toBe('second');
    expect(distance(image(FIFTH), RIGHT.lens)).toBeGreaterThan(0.25);
    expect(distance(image(FIFTH), host('second'))).toBeLessThan(host('second').radius);
  });

  it('leaves the third image of the host galaxy without a supernova', () => {
    expect(RIGHT.images.filter((i) => i.host === 'third')).toEqual([]);
  });

  it('keeps everything inside the view', () => {
    for (const q of [...RIGHT.images, ...RIGHT.hosts, ...RIGHT.galaxies, RIGHT.lens]) {
      expect(q.x).toBeGreaterThan(0.03);
      expect(q.x).toBeLessThan(VIEW.width - 0.03);
      expect(q.y).toBeGreaterThan(0.03);
      expect(q.y).toBeLessThan(VIEW.height - 0.03);
    }
    expect(RIGHT.galaxies.length).toBeGreaterThanOrEqual(4);
  });
});

describe('refsdal scene, rule 5: time', () => {
  it('begins with the initial state exactly, and reset returns to it', () => {
    const clock = createSceneClock();
    const session = createSession({ clock });
    const initial = session.getState();
    expect(initial).toEqual(sceneState(0));
    expect(initial.phase).toBe('ready');
    clock.play();
    clock.advance(7);
    expect(session.getState()).not.toEqual(initial);
    session.reset();
    expect(session.getState()).toEqual(initial);
    expect(clock.state).toBe('stopped');
  });

  it('plays the whole line in its duration and finishes', () => {
    const clock = createSceneClock();
    clock.play();
    clock.advance(DURATION_SECONDS / 2);
    expect(clock.time).toBeCloseTo(0.5, 12);
    clock.advance(DURATION_SECONDS);
    expect(clock.time).toBe(1);
    expect(clock.finished).toBe(true);
  });

  it('tells the subscribers of a session', () => {
    const clock = createSceneClock();
    const session = createSession({ clock });
    const seen = [];
    const stop = session.subscribe(() => seen.push(session.getState().progress));
    clock.seek(0.25);
    stop();
    clock.seek(0.5);
    expect(seen).toEqual([0.25]);
  });

  it.each([30, 60])('reproduces frame n at %i frames per second', (fps) => {
    for (const n of [0, 1, 7 * fps, 12 * fps + 1, 100 * fps]) {
      const expected = sceneState(Math.min(n / fps / DURATION_SECONDS, 1));
      const frame = frameState({}, n, fps);
      expect(frame).toEqual(frameState({}, n, fps));
      expect(frame.progress).toBeCloseTo(expected.progress, 12);
      expect(frame.phase).toBe(expected.phase);
    }
    expect(frameState({}, 17 * fps, fps).progress).toBeCloseTo(
      frameState({}, 34 * fps, 2 * fps).progress,
      12,
    );
  });

  it('starts a frame sequence at a chosen progress', () => {
    expect(frameState({ progress: 0.5 }, 0, 30)).toEqual(sceneState(0.5));
    expect(frameState({ progress: 0.5 }, 60, 30).progress).toBeCloseTo(0.6, 12);
  });

  it('names the phase of every moment', () => {
    const [first, second, third, fourth, fifth] = arrivals();
    expect(PHASES).toEqual([
      'ready',
      'travelling',
      'first',
      'second',
      'third',
      'fourth',
      'waiting',
      'fifth',
      'finished',
    ]);
    const cases = [
      [0, 'ready'],
      [1e-6, 'travelling'],
      [first, 'first'],
      [second, 'second'],
      [third, 'third'],
      [fourth, 'fourth'],
      [fourth + 0.039, 'fourth'],
      [fourth + 0.041, 'waiting'],
      [fifth - 1e-9, 'waiting'],
      [fifth, 'fifth'],
      [1 - 1e-9, 'fifth'],
      [1, 'finished'],
    ];
    for (const [progress, phase] of cases) expect(sceneState(progress).phase).toBe(phase);
  });

  it('steps from the start through one arrival at a time to the end', () => {
    expect(STEPS).toHaveLength(7);
    expect(STEPS[0]).toBe(0);
    expect(STEPS.at(-1)).toBe(1);
    const seen = STEPS.map((p) => sceneState(p).images.filter((i) => i.visible).length);
    expect(seen).toEqual([0, 1, 2, 3, 4, 5, 5]);
    for (const p of STEPS.slice(1)) {
      for (const image of sceneState(p).images) {
        if (image.visible) expect(image.fade).toBeCloseTo(1, 9);
      }
    }
    expect(nextStep(0)).toBe(STEPS[1]);
    expect(nextStep(STEPS[1])).toBe(STEPS[2]);
    expect(nextStep(STEPS[2] - 0.001)).toBe(STEPS[2]);
    expect(nextStep(1)).toBe(1);
  });

  it('steps a session', () => {
    const clock = createSceneClock();
    const session = createSession({ clock });
    for (const p of STEPS.slice(1)) {
      session.step();
      expect(clock.time).toBe(p);
    }
    expect(clock.finished).toBe(true);
  });

  it.each([-0.1, 1.1, Number.NaN, Infinity])('refuses the progress %s', (progress) => {
    expect(() => sceneState(progress)).toThrow(RangeError);
  });
});
