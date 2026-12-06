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
import { once } from '../_helpers/memo.js';

const HOUR = 3600;
const IDS = SYSTEMS.map((s) => s.id);
// The states are only read, and a curve is the dearest part of one: each is built once.
const at = once((system, progress, extra = {}) => computeState({ system, progress, ...extra }));
const speedOf = (state) => state.speed;

// Owner, 2026-12-06 (chore c10): the common depth axis is the square root of the depth, which is
// proportional to the ratio of the radii. The logarithmic axis made every ingress a vertical drop.
describe('the common depth axis (SIM-005.4, amended)', () => {
  it('is the square root of the depth, from 0 to 2 %, and the same for every depth', () => {
    expect(DEPTH_AXIS).toEqual({ top: 0.02 });
    expect(depthLevel(0)).toBe(0);
    expect(depthLevel(0.02)).toBeCloseTo(1, 15);
    // Equal steps are equal steps in the ratio of the radii: four times the depth, twice the level.
    for (const d of [1e-6, 2.4e-5, 1e-4, 1e-3, 4e-3]) {
      expect(depthLevel(4 * d) / depthLevel(d)).toBeCloseTo(2, 12);
    }
    expect(depthLevel(0.005)).toBeCloseTo(0.5, 12);
  });

  it('draws no dip at the level of no dip', () => {
    expect(depthLevel(0)).toBe(0);
    expect(depthLevel(-1e-9)).toBe(0);
  });

  it('is monotonic', () => {
    const levels = [0, 2e-6, 24e-6, 84e-6, 1e-3, 1e-2, 0.02].map(depthLevel);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(new Set(levels).size).toBe(levels.length);
  });

  // The small dips are small on this axis; they stand clear of the level of no dip all the same.
  it('shows the dips of Mars and of the Earth', () => {
    expect(depthLevel(at('mars', 0).maxDepth)).toBeGreaterThan(0.03);
    expect(depthLevel(at('earth', 0).maxDepth)).toBeGreaterThan(0.06);
  });

  // The largest dip of the page is inside the axis when each dip of the page is.
  it.each(IDS)('%s: its dip is inside the axis', (id) => {
    expect(depthLevel(at(id, 0).maxDepth)).toBeLessThan(0.97);
  });

  // The ingress is not a wall: the points of the curve lie closer together at the contacts, where
  // the depth grows fastest for a given time, so that no step of the drawn curve is large.
  it.each(['jupiter', 'saturn', 'mars', 'earth', 'model-ring'])(
    '%s: the first step of the curve after the first contact is under 0.5 % of its depth',
    (id) => {
      const { curve, maxDepth } = at(id, 0);
      const first = curve.depths.findIndex((d) => d > 0);
      expect(first).toBeGreaterThan(0);
      expect(depthLevel(curve.depths[first]) / depthLevel(maxDepth)).toBeLessThan(0.005);
    },
  );

  it.each(IDS)('%s: no step between neighbouring points is over 4 % of the depth drawn', (id) => {
    const { curve, maxDepth } = at(id, 0);
    const top = depthLevel(maxDepth);
    // The largest step of the whole curve, and where it is.
    let [worst, where] = [0, 0];
    for (let i = 1; i < curve.depths.length; i++) {
      const step = Math.abs(depthLevel(curve.depths[i]) - depthLevel(curve.depths[i - 1]));
      if (step > worst) [worst, where] = [step, i];
    }
    expect(worst / top, `${id} ${where}`).toBeLessThan(0.04);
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

  // SIM-005.12 as amended 2026-12-05: the common axis of a group is the one behind the switch.
  it('has the common time axes of the four groups', () => {
    expect(AXIS_HOURS).toEqual({ solar: 48, real: 30, exo: 3, model: 15 });
  });

  it.each(IDS)('%s: has the time axis of its group when the common axis is asked for', (id) => {
    const state = at(id, 0, { commonAxis: true });
    expect(state.axisHours).toBe(AXIS_HOURS[state.group]);
    expect(state.axis).toMatchObject({
      mode: 'common',
      from: -AXIS_HOURS[state.group],
      to: AXIS_HOURS[state.group],
    });
    expect(state.run.start, id).toBeGreaterThanOrEqual(-state.axisHours * HOUR);
    expect(state.run.end, id).toBeLessThanOrEqual(state.axisHours * HOUR);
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
    expect(times[0]).toBe(state.axis.from * HOUR);
    expect(times[times.length - 1]).toBe(state.axis.to * HOUR);
    expect(times.length).toBe(depths.length);
    expect(times.length).toBeGreaterThan(400);
    expect(times.findIndex((time, i) => i > 0 && !(time > times[i - 1]))).toBe(-1);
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

// ---- Owner review 2026-12-05 (chore c10): the time axis fits the chosen transit. ----

/** The first and the last moment any body touches the star, from the radii and the orbit alone. */
function contactsOf(id, { rings = true } = {}) {
  const system = systemById(id);
  const speed = (2 * Math.PI * system.orbit.semiMajorAxis) / system.orbit.period;
  const star = system.star.radius;
  const bodies = [{ kind: 'planet', offset: 0, radius: system.planet.radius }];
  if (system.moon) bodies.push({ kind: 'moon', ...system.moon });
  if (system.ring && rings) {
    bodies.push({
      kind: 'ring',
      offset: 0,
      radius: Math.max(...system.ring.bands.map((band) => band.outer)),
    });
  }
  return bodies.map(({ kind, offset, radius }) => ({
    kind,
    first: (-(star + radius) - offset) / speed,
    last: (star + radius - offset) / speed,
  }));
}
const spanOf = (id) => {
  const all = contactsOf(id);
  return { first: Math.min(...all.map((c) => c.first)), last: Math.max(...all.map((c) => c.last)) };
};
const NICE = [1, 2, 5].flatMap((m) => [0.1, 1, 10].map((e) => m * e));

describe('the time axis fits the chosen transit (SIM-005.12, amended)', () => {
  it.each(IDS)('%s: is 1.5 times the whole transit, rings and moon counted, and centred', (id) => {
    const state = at(id, 0);
    const { first, last } = spanOf(id);
    expect(state.axis.mode).toBe('fitted');
    expect((state.axis.to - state.axis.from) * HOUR).toBeCloseTo(1.5 * (last - first), 6);
    expect(((state.axis.from + state.axis.to) / 2) * HOUR).toBeCloseTo((first + last) / 2, 6);
    // The whole of the transit and of the run lie on the axis.
    expect(state.axis.from * HOUR).toBeLessThan(first);
    expect(state.axis.to * HOUR).toBeGreaterThan(last);
    expect(state.run.start).toBeGreaterThanOrEqual(state.axis.from * HOUR);
    expect(state.run.end).toBeLessThanOrEqual(state.axis.to * HOUR);
  });

  it.each(IDS)('%s: has round tick values, three to nine of them, on the axis', (id) => {
    const { axis } = at(id, 0);
    expect(NICE.some((n) => Math.abs(n - axis.step) < 1e-12)).toBe(true);
    const range = axis.to - axis.from;
    expect(range / axis.step).toBeLessThanOrEqual(9);
    expect(range / axis.step).toBeGreaterThan(3);
    expect(axis.ticks.length).toBeGreaterThanOrEqual(3);
    for (const value of axis.ticks) {
      expect(value).toBeGreaterThanOrEqual(axis.from);
      expect(value).toBeLessThanOrEqual(axis.to);
      expect(Math.abs(value / axis.step - Math.round(value / axis.step))).toBeLessThan(1e-9);
    }
    expect(axis.ticks).toContain(0);
    // A step under an hour shows one digit after the point.
    expect(axis.digits).toBe(axis.step < 1 ? 1 : 0);
  });

  it('never rescales during playback, nor when the rings are taken off', () => {
    for (const id of ['jupiter', 'saturn', 'earth-moon', 'toi-1075-b']) {
      const first = at(id, 0).axis;
      for (const progress of [0.1, 0.5, 0.93, 1]) expect(at(id, progress).axis).toEqual(first);
      expect(at(id, 0.5, { rings: false }).axis).toEqual(first);
    }
  });

  it('is a different one for every transit, and the common one is shared by a group', () => {
    // Saturn and Saturn with its rings of the second group are one and the same transit.
    const fitted = IDS.filter((id) => id !== 'saturn-rings').map((id) => at(id, 0).axis.to);
    expect(new Set(fitted).size).toBe(IDS.length - 1);
    expect(at('saturn-rings', 0).axis).toEqual(at('saturn', 0).axis);
    const common = ['mars', 'jupiter', 'saturn'].map((id) => at(id, 0, { commonAxis: true }).axis);
    expect(common[1]).toEqual(common[0]);
    expect(common[2]).toEqual(common[0]);
  });

  it('keeps the common axis as the page had it: ticks every step of the group', () => {
    const { axis } = at('jupiter', 0, { commonAxis: true });
    expect(axis).toMatchObject({
      step: 12,
      digits: 0,
      ticks: [-48, -36, -24, -12, 0, 12, 24, 36, 48],
    });
  });

  it('computes the curve across the axis that is shown, from the overlap of the discs', () => {
    for (const commonAxis of [false, true]) {
      const state = at('saturn', 0, { commonAxis });
      const { times, depths } = state.curve;
      expect(times[0]).toBe(state.axis.from * HOUR);
      expect(times.at(-1)).toBe(state.axis.to * HOUR);
      const system = systemById('saturn');
      for (let i = 0; i < times.length; i += 41) expect(depths[i]).toBe(depthAt(system, times[i]));
    }
  });
});

describe('the contacts marked on the curve (SIM-005.7, amended)', () => {
  const kinds = (state) => [...new Set(state.marks.map((m) => m.kind))].sort();

  it.each([
    ['jupiter', ['planet']],
    ['mars', ['planet']],
    ['saturn', ['planet', 'ring']],
    ['saturn-rings', ['planet', 'ring']],
    ['earth-moon', ['moon', 'planet']],
    ['model-moon', ['moon', 'planet']],
    ['model-ring', ['planet', 'ring']],
  ])('%s: marks the contacts of %j', (id, expected) => {
    expect(kinds(at(id, 0))).toEqual(expected);
  });

  it('marks no rings once they are taken off', () => {
    expect(kinds(at('saturn', 0, { rings: false }))).toEqual(['planet']);
    expect(kinds(at('saturn', 0, { rings: true }))).toEqual(['planet', 'ring']);
  });

  it.each(['jupiter', 'saturn', 'saturn-rings', 'earth-moon', 'model-moon', 'model-ring'])(
    '%s: puts each first and last contact where the radii and the orbit say, on the curve',
    (id) => {
      const state = at(id, 0);
      const system = systemById(id);
      for (const { kind, first, last } of contactsOf(id)) {
        for (const [edge, time] of [
          ['first', first],
          ['last', last],
        ]) {
          const mark = state.marks.find((m) => m.kind === kind && m.edge === edge);
          expect(mark, `${kind} ${edge}`).toBeDefined();
          expect(mark.time).toBeCloseTo(time, 6);
          // The mark is a point of the computed curve.
          const i = state.curve.times.indexOf(mark.time);
          expect(i, `${kind} ${edge} is a point of the curve`).toBeGreaterThanOrEqual(0);
          expect(state.curve.depths[i]).toBe(mark.depth);
          expect(mark.depth).toBe(depthAt(system, mark.time));
        }
      }
    },
  );

  // The shoulders: before the planet touches the limb the rings have already taken light.
  it('shows the shoulders of the rings: depth already there at the first contact of the planet', () => {
    const rung = at('saturn', 0).marks;
    const planetFirst = rung.find((m) => m.kind === 'planet' && m.edge === 'first');
    const ringFirst = rung.find((m) => m.kind === 'ring' && m.edge === 'first');
    expect(ringFirst.depth).toBe(0);
    expect(ringFirst.time).toBeLessThan(planetFirst.time);
    expect(planetFirst.depth).toBeGreaterThan(1e-3);
    const bare = at('saturn', 0, { rings: false }).marks.find(
      (m) => m.kind === 'planet' && m.edge === 'first',
    );
    expect(bare.depth).toBe(0);
  });

  // The step of the moon: the planet is inside before the moon touches, so the curve steps again.
  it('shows the step of the Moon: the planet is on the disc before the Moon touches it', () => {
    const marks = at('earth-moon', 0).marks;
    const moonFirst = marks.find((m) => m.kind === 'moon' && m.edge === 'first');
    const planetFirst = marks.find((m) => m.kind === 'planet' && m.edge === 'first');
    expect(planetFirst.time).toBeLessThan(moonFirst.time);
    expect(moonFirst.depth).toBeGreaterThan(planetFirst.depth);
  });
});

describe('Saturn with and without its rings (SIM-005.7, amended)', () => {
  it('differs as the model says: deeper at most, an ingress 2.3 times longer, shoulders', () => {
    const rings = at('saturn', 0, { rings: true });
    const bare = at('saturn', 0, { rings: false });
    expect(rings.maxDepth).toBeGreaterThan(1.2 * bare.maxDepth);
    const ingress = (state, kind) => {
      const [first, last] = ['first', 'last'].map(
        (edge) => state.marks.find((m) => m.kind === kind && m.edge === edge).time,
      );
      return { first, last };
    };
    // From the first contact of the outermost body to the one where it is wholly inside: twice
    // its radius over the speed.
    const system = systemById('saturn');
    const outer = Math.max(...system.ring.bands.map((b) => b.outer));
    const longer = outer / system.planet.radius;
    expect(longer).toBeGreaterThan(2.3);
    const timeOf = (radius) => (2 * radius) / rings.speed;
    expect(timeOf(outer) / timeOf(system.planet.radius)).toBeCloseTo(longer, 9);
    expect(ingress(rings, 'ring').first).toBeLessThan(ingress(bare, 'planet').first);
    expect(ingress(rings, 'ring').last).toBeGreaterThan(ingress(bare, 'planet').last);
    // On the same axis: taking the rings off moves nothing.
    expect(bare.axis).toEqual(rings.axis);
  });
});

describe('the switch of the time axis', () => {
  const make = () => {
    const clock = createSimulationClock();
    return { clock, session: createSession({ clock }) };
  };

  it('starts on the axis that fits, and asks for the common one of the group', () => {
    const { session } = make();
    expect(session.getState().axis.mode).toBe('fitted');
    session.setCommonAxis(true);
    expect(session.getState().axis.mode).toBe('common');
    session.setCommonAxis(false);
    expect(session.getState().axis.mode).toBe('fitted');
  });

  it('is kept when another transit is chosen, so that durations can be compared', () => {
    const { session } = make();
    session.setCommonAxis(true);
    session.select('mars');
    expect(session.getState().axis.mode).toBe('common');
    session.select('saturn');
    expect(session.getState().axis).toMatchObject({ mode: 'common', from: -48, to: 48 });
  });

  it('moves neither the time nor the progress of the run', () => {
    const { session } = make();
    session.scrub(0.4);
    session.setCommonAxis(true);
    expect(session.getState().progress).toBe(0.4);
  });

  it('is put back with the other switches by a reset', () => {
    const { session } = make();
    session.setCommonAxis(true);
    session.reset();
    expect(session.getState().axis.mode).toBe('fitted');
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

describe('simulated measurements (SIM-005.10, amended by the owner 2026-12-06)', () => {
  const on = once((system, extra = {}) =>
    computeState({ system, measurements: true, progress: 1, ...extra }),
  );
  const stat = (state) => {
    const inside = state.dots.filter((d) => d.truth > 0);
    const outside = state.dots.filter((d) => d.truth === 0);
    const mean = (list) => list.reduce((sum, d) => sum + d.value, 0) / list.length;
    return { inside, outside, difference: mean(inside) - mean(outside) };
  };

  it('is off by default and then has no dots, whatever the precision', () => {
    for (const precision of ['ground', 'space']) {
      const state = computeState({ system: 'jupiter', progress: 1, precision });
      expect(state.measuring).toBe(false);
      expect(state.dots).toEqual([]);
    }
  });

  it('has one dot every ten minutes across the axis, aligned to the clock, no more than reached', () => {
    const full = on('jupiter');
    expect(full.measuring).toBe(true);
    const times = full.dots.map((d) => d.time);
    for (const time of times) {
      expect(Math.abs(time % 600)).toBe(0);
      // Only where the run goes: the axis is wider than the run, and a dot comes when it is reached.
      expect(time).toBeGreaterThanOrEqual(Math.max(full.axis.from * 3600, full.run.start));
      expect(time).toBeLessThanOrEqual(Math.min(full.axis.to * 3600, full.run.end));
    }
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.length).toBeGreaterThan(230);
    expect(times.length).toBeLessThan(250);
    // The run goes a little beyond the axis at its ends; with the run half gone the dots end at now.
    const half = computeState({ system: 'jupiter', measurements: true, progress: 0.5 });
    expect(half.dots.length).toBeLessThan(full.dots.length);
    expect(half.dots.every((d) => d.time <= half.time)).toBe(true);
    expect(computeState({ system: 'jupiter', measurements: true, progress: 0 }).dots).toEqual([]);
  });

  it('is the same every time, from one seed, for any state that is the same', () => {
    expect(on('earth').dots).toEqual(on('earth').dots);
    expect(on('earth', { rings: false }).dots.map((d) => d.noise)).toEqual(
      on('earth').dots.map((d) => d.noise),
    );
    // Frame N does not depend on the frames before it.
    const late = computeState({ system: 'jupiter', measurements: true, progress: 0.8 });
    const early = computeState({ system: 'jupiter', measurements: true, progress: 0.4 });
    expect(late.dots.slice(0, early.dots.length)).toEqual(early.dots);
  });

  it('keeps one scatter for both telescopes: only the size of it changes', () => {
    const ground = on('jupiter', { precision: 'ground' });
    const space = on('jupiter', { precision: 'space' });
    expect(space.dots.map((d) => d.noise)).toEqual(ground.dots.map((d) => d.noise));
    expect(space.measurement.sigma).toBeLessThan(ground.measurement.sigma);
    const g = ground.dots[100];
    const sp = space.dots[100];
    expect(g.value - g.truth).toBeCloseTo(g.noise * ground.measurement.sigma, 12);
    expect(sp.value - sp.truth).toBeCloseTo(sp.noise * space.measurement.sigma, 12);
  });

  // The noise is a normal distribution cut at 2.5 sigma, so that the room above the level is known.
  it('scatters as a normal distribution cut at 2.5 sigma: mean 0, spread about 0.95', () => {
    const noise = on('saturn').dots.map((d) => d.noise);
    expect(Math.max(...noise.map(Math.abs))).toBeLessThanOrEqual(2.5);
    const mean = noise.reduce((a, b) => a + b, 0) / noise.length;
    const spread = Math.sqrt(noise.reduce((a, b) => a + (b - mean) ** 2, 0) / noise.length);
    expect(Math.abs(mean)).toBeLessThan(0.12);
    expect(spread).toBeGreaterThan(0.85);
    expect(spread).toBeLessThan(1.05);
  });

  it('states the precision of each level and says that it is illustrative', () => {
    expect(on('jupiter', { precision: 'ground' }).measurement).toMatchObject({
      precision: 'ground',
      interval: 600,
      cutoff: 2.5,
    });
    expect(on('jupiter', { precision: 'space' }).measurement.precision).toBe('space');
    expect(() => on('jupiter', { precision: 'balloon' })).toThrow(RangeError);
  });

  // The measure of "stands out": the dip over the scatter of the mean of its dots, in sigmas.
  it('lets the dip of Jupiter stand out from both telescopes', () => {
    for (const precision of ['ground', 'space']) {
      const state = on('jupiter', { precision });
      const { inside, difference } = stat(state);
      const significance = (difference * Math.sqrt(inside.length)) / state.measurement.sigma;
      expect(significance, precision).toBeGreaterThan(20);
    }
  });

  it('loses the 84 ppm of the Earth in the noise from the ground and shows it from space', () => {
    const measure = (precision) => {
      const state = on('earth', { precision });
      const { inside, difference } = stat(state);
      return (difference * Math.sqrt(inside.length)) / state.measurement.sigma;
    };
    // The significance of the dip in the dots: under 1 from the ground, over 3 from space.
    expect(Math.abs(measure('ground'))).toBeLessThan(1);
    expect(measure('space')).toBeGreaterThan(3);
  });

  it('draws the dots and the means in the enlarged view too: the fitted axis is linear already', () => {
    const state = computeState({
      system: 'earth-moon',
      measurements: true,
      enlarged: true,
      progress: 1,
    });
    expect(state.measuring).toBe(true);
    expect(state.dots.length).toBeGreaterThan(100);
    expect(state.fitted).toEqual(on('earth-moon').fitted);
  });

  it('keeps the step of the Moon below the scatter of an hourly mean, from either telescope', () => {
    for (const precision of ['ground', 'space']) {
      const state = on('earth-moon', { precision });
      // The Moon alone dims the star by the ratio of the areas, 6 ppm.
      expect(state.moonStep).toBeCloseTo((1737400 / 695700000) ** 2, 9);
      expect(state.moonStep).toBeLessThan(state.measurement.hourSigma);
    }
    expect(on('earth-moon', { precision: 'space' }).measurement.hourSigma).toBeGreaterThan(
      on('earth-moon').moonStep * 5,
    );
    expect(on('earth').moonStep).toBeNull();
  });

  it('keeps the switch and the telescope while another option is chosen; a reset puts them back', () => {
    const clock = createSimulationClock();
    const s = createSession({ clock });
    s.setMeasurements(true);
    s.setPrecision('space');
    s.select('saturn');
    expect(s.getState()).toMatchObject({ measuring: true });
    expect(s.getState().measurement.precision).toBe('space');
    s.reset();
    expect(s.getState().measuring).toBe(false);
    expect(s.getState().measurement.precision).toBe('ground');
    expect(() => s.setPrecision('balloon')).toThrow(RangeError);
  });
});

describe('simulated measurements: the fitted linear axis (SIM-005.10, owner 2026-12-06)', () => {
  const on = once((system, extra = {}) =>
    computeState({ system, measurements: true, progress: 1, ...extra }),
  );
  const SYSTEMS = ['jupiter', 'saturn', 'earth', 'mars', 'earth-moon', 'hd-209458-b', 'gj-1214-b'];

  it('has no fitted axis while the switch is off: the common square root axis stays', () => {
    for (const system of SYSTEMS) {
      expect(computeState({ system, progress: 1 }).fitted).toBeNull();
    }
  });

  // The rule: half the axis is the depth of the option plus the cut of the scatter (2.5 sigma),
  // rounded up to a multiple of the first of 1, 2 and 5 times a power of ten that leaves at most 4
  // steps; the same above the level as below it.
  it('fits the axis to the option and the telescope by one stated rule, with round ticks', () => {
    for (const system of SYSTEMS) {
      for (const precision of ['ground', 'space']) {
        const state = on(system, { precision });
        const { half, step, ticks } = state.fitted;
        const needed = state.maxDepth + 2.5 * state.measurement.sigma;
        expect(half, `${system} ${precision}`).toBeGreaterThanOrEqual(needed - 1e-12);
        expect(half - step).toBeLessThan(needed);
        expect(half / step).toBeLessThanOrEqual(4 + 1e-9);
        expect(Math.round(half / step)).toBeCloseTo(half / step, 9);
        const mantissa = step / 10 ** Math.floor(Math.log10(step) + 1e-9);
        expect([1, 2, 5].some((m) => Math.abs(m - mantissa) < 1e-6)).toBe(true);
        expect(ticks[0]).toBeCloseTo(-half, 12);
        expect(ticks.at(-1)).toBeCloseTo(half, 12);
        expect(ticks).toContain(0);
        expect(ticks.length).toBe(2 * Math.round(half / step) + 1);
      }
    }
  });

  it('gives the values the Earth and Jupiter show from each telescope', () => {
    expect(on('earth', { precision: 'space' }).fitted).toMatchObject({
      half: 400e-6,
      step: 100e-6,
      unit: 'ppm',
    });
    expect(on('earth', { precision: 'ground' }).fitted).toMatchObject({
      half: 0.01,
      step: 0.005,
      unit: 'percent',
    });
    expect(on('jupiter', { precision: 'space' }).fitted).toMatchObject({
      half: 0.015,
      step: 0.005,
      unit: 'percent',
    });
  });

  it('holds every dot and every mean, and does not change with the time or the enlarged view', () => {
    for (const system of SYSTEMS) {
      for (const precision of ['ground', 'space']) {
        const state = on(system, { precision });
        for (const dot of state.dots)
          expect(Math.abs(dot.value)).toBeLessThanOrEqual(state.fitted.half);
        for (const mean of state.means)
          expect(Math.abs(mean.value)).toBeLessThanOrEqual(state.fitted.half);
        for (const progress of [0.2, 0.7]) {
          expect(on(system, { precision, progress }).fitted).toEqual(state.fitted);
        }
      }
    }
    expect(on('earth-moon', { enlarged: true }).fitted).toEqual(on('earth-moon').fitted);
  });

  it('has the mean of each whole hour: six measurements, once the hour is over', () => {
    const state = on('jupiter', { precision: 'space' });
    expect(state.measurement.perHour).toBe(6);
    expect(state.means.length).toBeGreaterThan(30);
    for (const mean of state.means) {
      expect(mean.to - mean.from).toBe(3600);
      expect(Math.abs(mean.from % 3600)).toBe(0);
      const own = state.dots.filter((d) => d.time >= mean.from && d.time < mean.to);
      expect(own).toHaveLength(6);
      expect(mean.value).toBeCloseTo(own.reduce((sum, d) => sum + d.value, 0) / 6, 12);
    }
    const half = computeState({ system: 'jupiter', measurements: true, progress: 0.5 });
    expect(half.means.length).toBeGreaterThan(0);
    expect(half.means.length).toBeLessThan(state.means.length);
    expect(half.means.every((m) => m.to <= half.time)).toBe(true);
    expect(computeState({ system: 'jupiter', measurements: true, progress: 0 }).means).toEqual([]);
    // Off: none; a transit shorter than an hour: none.
    expect(computeState({ system: 'jupiter', progress: 1 }).means).toEqual([]);
    expect(on('gj-1214-b').means).toEqual([]);
  });

  // Measures, stated here: the hourly means inside the transit against those outside, in ppm and
  // as a ratio to the scatter of that difference (the scatter of one hourly mean is sigma over the
  // root of six).
  const hourly = (state) => {
    const inside = state.means.filter((m) => m.inside);
    const outside = state.means.filter((m) => m.outside);
    const avg = (list) => list.reduce((sum, m) => sum + m.value, 0) / list.length;
    const error = state.measurement.hourSigma * Math.sqrt(1 / inside.length + 1 / outside.length);
    return { difference: avg(inside) - avg(outside), ratio: (avg(inside) - avg(outside)) / error };
  };

  it('puts the hourly means of the Earth inside the transit 50 ppm or more below those outside, from space', () => {
    const { difference, ratio } = hourly(on('earth', { precision: 'space' }));
    expect(difference).toBeGreaterThanOrEqual(50e-6);
    expect(ratio).toBeGreaterThan(1.5);
  });

  it('leaves the hourly means of the Earth from the ground without a separation', () => {
    const { ratio } = hourly(on('earth', { precision: 'ground' }));
    expect(Math.abs(ratio)).toBeLessThan(1);
  });

  it('shows the dip of Jupiter in the hourly means from both telescopes, by 10 sigma or more', () => {
    for (const precision of ['ground', 'space']) {
      expect(hourly(on('jupiter', { precision })).ratio, precision).toBeGreaterThan(10);
    }
  });
});
