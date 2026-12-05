import { describe, it, expect } from 'vitest';
import {
  AXIS_HOURS,
  DEFAULT_SYSTEM,
  DEPTH_AXIS,
  HOURS_PER_SECOND,
  computeState,
  createSession,
  createSimulationClock,
  depthLevel,
  frameState,
  milestones,
} from '../../../site/lib/core/transit-state.js';
import { SYSTEMS, systemById } from '../../../site/lib/physics/transit-systems.js';
import { depthAt } from '../../../site/lib/physics/transit.js';

const HOUR = 3600;
const IDS = SYSTEMS.map((s) => s.id);
const at = (system, progress, extra = {}) => computeState({ system, progress, ...extra });
const speedOf = (state) => state.speed;

describe('the common depth axis (SIM-005.4)', () => {
  it('is logarithmic, from 1 ppm to 10 %, and the same for every depth', () => {
    expect(DEPTH_AXIS).toEqual({ floor: 1e-6, top: 0.1 });
    expect(depthLevel(1e-6)).toBe(0);
    expect(depthLevel(0.1)).toBeCloseTo(1, 15);
    // Each factor of ten takes one fifth.
    for (const d of [1e-5, 1e-4, 1e-3, 1e-2]) {
      expect(depthLevel(10 * d) - depthLevel(d)).toBeCloseTo(0.2, 12);
    }
  });

  it('draws no dip, and any dip below the lowest value, at the level of no dip', () => {
    expect(depthLevel(0)).toBe(0);
    expect(depthLevel(5e-7)).toBe(0);
  });

  it('is monotonic', () => {
    const levels = [0, 2e-6, 24e-6, 84e-6, 1e-3, 1e-2, 0.03].map(depthLevel);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
  });

  // The smallest dip, that of Mars, stands well clear of the level of no dip.
  it('shows the dip of Mars and keeps every dip of the page inside the axis', () => {
    expect(depthLevel(at('mars', 0).maxDepth)).toBeGreaterThan(0.25);
    const largest = Math.max(...IDS.map((id) => at(id, 0).maxDepth));
    expect(depthLevel(largest)).toBeLessThan(0.9);
  });
});

describe('the state of a system', () => {
  it('refuses a place outside the run', () => {
    expect(() => at('jupiter', -0.1)).toThrow(RangeError);
    expect(() => at('jupiter', 1.1)).toThrow(RangeError);
  });

  it('starts with Jupiter, just before the transit', () => {
    expect(DEFAULT_SYSTEM).toBe('jupiter');
    const state = computeState({ progress: 0 });
    expect(state.system).toBe('jupiter');
    expect(state.depth).toBe(0);
    expect(state.brightness).toBe(1);
    expect(state.phase).toBe('ready');
  });

  it.each(IDS)('%s: the numbers are those of the model at the time of the picture', (id) => {
    const state = at(id, 0.5);
    const system = systemById(id);
    expect(state.time).toBeCloseTo((state.run.start + state.run.end) / 2, 6);
    expect(state.depth).toBe(depthAt(system, state.time));
    expect(state.brightness).toBe(1 - state.depth);
    expect(state.scene.discs[0].x).toBeCloseTo(speedOf(state) * state.time, 3);
    expect(state.ratio).toBe(system.planet.radius / system.star.radius);
    expect(state.duration).toBeCloseTo((2 * system.star.radius) / state.speed, 6);
  });

  // Before and after the run no body touches the star, and every body stays near enough to it to
  // stay in the picture.
  it.each(IDS)('%s: the run begins and ends off the star, within the view', (id) => {
    for (const progress of [0, 1]) {
      const state = at(id, progress);
      expect(state.depth).toBe(0);
      for (const disc of state.scene.discs) {
        expect(Math.abs(disc.x) + disc.radius).toBeLessThanOrEqual(2.15 * state.starRadius);
      }
      if (state.scene.ring) {
        const outer = Math.max(...state.scene.ring.bands.map((b) => b.outer));
        expect(Math.abs(state.scene.ring.x) + outer).toBeLessThanOrEqual(2.15 * state.starRadius);
      }
    }
  });

  it('says where in its course the transit is', () => {
    expect(at('jupiter', 0.02).phase).toBe('before');
    expect(at('jupiter', 0.5).phase).toBe('transit');
    expect(at('jupiter', 0.99).phase).toBe('after');
    expect(at('jupiter', 1).phase).toBe('finished');
  });

  // SIM-005.12: one time axis in hours for every option of a group.
  it('gives every option of a group the same time axis, which holds its whole run', () => {
    expect(AXIS_HOURS).toEqual({ solar: 48, real: 30, exo: 3, model: 15 });
    for (const id of IDS) {
      const state = at(id, 0);
      expect(state.axisHours).toBe(AXIS_HOURS[state.group]);
      expect(state.run.start, id).toBeGreaterThanOrEqual(-state.axisHours * HOUR);
      expect(state.run.end, id).toBeLessThanOrEqual(state.axisHours * HOUR);
    }
  });

  it('states one speed of the animation for each group', () => {
    expect(HOURS_PER_SECOND).toEqual({ solar: 4, real: 2, exo: 0.25, model: 2 });
    for (const id of IDS) {
      const state = at(id, 0);
      expect(state.hoursPerSecond).toBe(HOURS_PER_SECOND[state.group]);
    }
  });
});

describe('the light curve (SIM-005.6)', () => {
  it.each(IDS)('%s: computed from the overlap across the whole axis, flat outside', (id) => {
    const state = at(id, 0);
    const { times, depths } = state.curve;
    expect(times[0]).toBe(-state.axisHours * HOUR);
    expect(times[times.length - 1]).toBe(state.axisHours * HOUR);
    expect(times.length).toBe(depths.length);
    expect(times.length).toBeGreaterThan(400);
    for (let i = 1; i < times.length; i++) expect(times[i]).toBeGreaterThan(times[i - 1]);
    expect(depths[0]).toBe(0);
    expect(depths[depths.length - 1]).toBe(0);
    const system = systemById(id);
    for (let i = 0; i < times.length; i += 53) expect(depths[i]).toBe(depthAt(system, times[i]));
    expect(state.maxDepth).toBe(Math.max(...depths));
  });

  it('the marker lies on the curve at the time of the picture', () => {
    const state = at('jupiter', 0.5);
    expect(state.depth).toBeCloseTo(state.maxDepth, 12);
  });

  // SIM-005.7: a moon adds its own step, a ring adds shoulders before and after.
  it('shows the step of the moon and the shoulders of the ring', () => {
    const moon = at('model-moon', 0);
    const system = systemById('model-moon');
    // Each of the three flat levels: the planet alone, the moon alone, both.
    for (const level of [0.09 ** 2, 0.065 ** 2, 0.09 ** 2 + 0.065 ** 2]) {
      const there = moon.curve.depths.filter((d) => Math.abs(d - level) < 1e-9);
      expect(there.length, `level ${level}`).toBeGreaterThan(10);
    }
    expect(moon.maxDepth).toBeCloseTo(0.09 ** 2 + 0.065 ** 2, 10);
    expect(system.moon.offset).toBeLessThan(0);
    const ring = at('model-ring', 0);
    const before = ring.curve.times.findIndex((t) => t > -ring.duration / 2 - 1.2 * HOUR);
    expect(ring.curve.depths[before]).toBeGreaterThan(0);
    expect(ring.curve.depths[before]).toBeLessThan(ring.maxDepth / 2);
  });

  it('is the same object for the same system, and another without the rings', () => {
    expect(at('saturn', 0).curve).toBe(at('saturn', 0.4).curve);
    const bare = at('saturn', 0, { rings: false });
    expect(bare.maxDepth).toBeCloseTo((58232 / 695700) ** 2, 10);
    expect(bare.maxDepth).toBeLessThan(at('saturn', 0).maxDepth);
  });
});

describe('what can be switched', () => {
  it('rings only where there are rings; the run does not depend on them', () => {
    expect(at('saturn', 0).canRing).toBe(true);
    expect(at('model-ring', 0).canRing).toBe(true);
    expect(at('jupiter', 0).canRing).toBe(false);
    expect(at('jupiter', 0).rings).toBe(false);
    expect(at('saturn', 0, { rings: false }).run).toEqual(at('saturn', 0).run);
    expect(at('saturn', 0, { rings: false }).scene.ring).toBeUndefined();
  });

  it('the enlarged view only for the Earth with the Moon', () => {
    expect(at('earth-moon', 0, { enlarged: true }).enlarged).toBe(true);
    expect(at('earth', 0, { enlarged: true }).enlarged).toBe(false);
    expect(at('earth', 0).canEnlarge).toBe(false);
  });

  it('states the digits of the depths, no finer than the published radii allow', () => {
    expect(at('mars', 0).percentDigits).toBe(4);
    expect(at('hd-209458-b', 0).percentDigits).toBe(2);
    expect(at('toi-1075-b', 0).percentDigits).toBe(3);
    expect(at('model-ring', 0).percentDigits).toBe(4);
  });
});

describe('stepping (reduced motion)', () => {
  it.each(IDS)('%s: goes through the contacts and the middle to the end', (id) => {
    const steps = milestones(id);
    expect(steps[steps.length - 1]).toBe(1);
    expect(steps.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    const run = at(id, 0).run;
    const middle = -run.start / (run.end - run.start);
    expect(steps.some((p) => Math.abs(p - middle) < 1e-9)).toBe(true);
  });
});

describe('stepping without rings', () => {
  it('goes to no contact of rings that are not there', () => {
    for (const id of ['saturn', 'saturn-rings', 'model-ring']) {
      const bare = milestones(id, { rings: false });
      expect(bare.length, id).toBe(milestones(id).length - 4);
      const clock = createSimulationClock();
      const session = createSession({ clock, reducedMotion: true });
      session.select(id);
      session.setRings(false);
      session.step();
      expect(session.getState().progress).toBeCloseTo(bare[0], 12);
    }
  });
});

describe('the session', () => {
  const make = (reducedMotion = false) => {
    const clock = createSimulationClock();
    return { clock, session: createSession({ clock, reducedMotion }) };
  };
  /** Real seconds the run of a state lasts. */
  const lasts = (state) => (state.run.end - state.run.start) / (state.hoursPerSecond * HOUR);

  it('plays at the stated speed', () => {
    const { clock, session } = make();
    clock.play();
    session.advance(1);
    const state = session.getState();
    expect(state.time - state.run.start).toBeCloseTo(4 * HOUR, 4);
    session.advance(lasts(state));
    expect(session.getState().finished).toBe(true);
  });

  it('choosing a system starts afresh at its own speed', () => {
    const { clock, session } = make();
    session.scrub(0.6);
    session.setEnlarged(true);
    session.select('earth-moon');
    let state = session.getState();
    expect([state.system, state.progress, clock.state]).toEqual(['earth-moon', 0, 'stopped']);
    expect(clock.rate).toBeCloseTo(1 / lasts(state), 12);
    session.setEnlarged(true);
    session.select('saturn');
    state = session.getState();
    expect([state.rings, state.enlarged]).toEqual([true, false]);
    session.setRings(false);
    session.select('model-ring');
    expect(session.getState().rings).toBe(true);
    expect(() => session.select('pluto')).toThrow(RangeError);
    expect(session.getState().system).toBe('model-ring');
  });

  it('keeps the time when the rings go or the view is enlarged', () => {
    const { session } = make();
    session.select('saturn');
    session.scrub(0.4);
    session.setRings(false);
    expect(session.getState()).toMatchObject({ progress: 0.4, rings: false });
  });

  // SIM-005.6: the planet can be dragged.
  it('drags the planet along its path and holds it to the run', () => {
    const { session } = make();
    session.dragTo(0);
    expect(session.getState().scene.discs[0].x).toBeCloseTo(0, 2);
    session.dragTo(-1e12);
    expect(session.getState().progress).toBe(0);
    session.dragTo(1e12);
    expect(session.getState().progress).toBe(1);
  });

  it('reset restores everything', () => {
    const { clock, session } = make();
    const first = session.getState();
    session.select('earth-moon');
    session.setEnlarged(true);
    session.scrub(0.7);
    session.reset();
    expect(session.getState()).toEqual(first);
    expect(clock.rate).toBeCloseTo(1 / lasts(first), 12);
  });

  it('steps only with reduced motion', () => {
    const still = make().session;
    still.step();
    expect(still.getState().progress).toBe(0);
    const { session } = make(true);
    const steps = milestones('jupiter');
    for (const progress of steps.filter((p) => p > 0)) {
      session.step();
      expect(session.getState().progress).toBeCloseTo(progress, 12);
    }
    expect(session.getState().canStep).toBe(false);
    session.step();
    expect(session.getState().finished).toBe(true);
  });

  it('tells its listeners once about each change', () => {
    const { session } = make();
    let told = 0;
    const stop = session.subscribe(() => told++);
    session.select('saturn');
    session.setRings(false);
    session.scrub(0.2);
    session.reset();
    expect(told).toBe(4);
    stop();
    session.scrub(0.2);
    expect(told).toBe(4);
  });
});

describe('video frames (PL-5.2)', () => {
  it('computes frame n directly from the parameters', () => {
    const a = frameState({ system: 'jupiter' }, 120, 60);
    expect(a.time - a.run.start).toBeCloseTo(8 * HOUR, 4);
    expect(frameState({ system: 'jupiter' }, 120, 60)).toEqual(a);
    expect(frameState({ system: 'jupiter', progress: 0.5 }, 0, 60).progress).toBe(0.5);
    expect(frameState({}, 100000, 60).progress).toBe(1);
  });
});
