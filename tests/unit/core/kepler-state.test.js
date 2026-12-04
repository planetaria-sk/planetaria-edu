import { describe, it, expect } from 'vitest';
import {
  DEFAULT_ECCENTRICITY,
  DEFAULT_INTERVAL,
  COMPARE_SECONDS,
  DEFAULT_TIME_SCALE,
  ECCENTRICITY_RANGE,
  INTERVAL_RANGE,
  PERIOD,
  SEMI_MAJOR_AXIS,
  TIME_SCALES,
  computeState,
  createComparisonClock,
  createSession,
  createSimulationClock,
  frameState,
  milestones,
} from '../../../site/lib/core/kepler-state.js';
import { AU, DAY } from '../_helpers/orbit.js';

const YEAR = 365.2568983; // days
const quarter = () => PERIOD / 4;
const half = (days) => (days * DAY) / 2;
const setup = (options = {}) => {
  const clock = createSimulationClock();
  const session = createSession({ clock, ...options });
  return { clock, session, state: () => session.getState() };
};

describe('parameters', () => {
  it('are those approved at STOP 1 (amendment A2)', () => {
    expect(SEMI_MAJOR_AXIS).toBe(AU);
    expect(PERIOD / DAY).toBeCloseTo(YEAR, 5);
    expect(ECCENTRICITY_RANGE).toEqual({ min: 0, max: 0.8, step: 0.01 });
    expect(DEFAULT_ECCENTRICITY).toBe(0.5);
    expect(INTERVAL_RANGE).toEqual({ min: 15, max: 90, step: 5 });
    expect(DEFAULT_INTERVAL).toBe(60);
    expect(TIME_SCALES).toEqual([10, 20, 40, 80]);
    expect(DEFAULT_TIME_SCALE).toBe(20);
  });

  it('the clock runs over one period at 20 days a second', () => {
    const clock = createSimulationClock();
    expect(clock?.initialTime).toBe(0);
    expect(clock?.time).toBe(0);
    expect(clock?.endTime).toBe(PERIOD);
    expect(clock?.rate).toBe(20 * DAY);
  });

  it('refuses parameters outside their ranges', () => {
    for (const bad of [
      { eccentricity: 0.81 },
      { eccentricity: -0.01 },
      { intervalDays: 10 },
      { intervalDays: 95 },
      { daysPerSecond: 30 },
    ]) {
      expect(() => computeState({ time: 0, ...bad }), JSON.stringify(bad)).toThrow(RangeError);
    }
    const { session } = setup();
    expect(() => session.setEccentricity(0.9)).toThrow(RangeError);
    expect(() => session.setIntervalDays(100)).toThrow(RangeError);
    expect(() => session.setTimeScale(15)).toThrow(RangeError);
  });
});

describe('motion', () => {
  // SIM-003.2: uniform in mean anomaly, starting a quarter period before perihelion.
  it('is uniform in mean anomaly from a quarter period before perihelion', () => {
    for (const k of [0, 0.1, 0.25, 0.6, 1]) {
      expect(computeState({ time: k * PERIOD })?.meanAnomaly).toBeCloseTo(
        -Math.PI / 2 + 2 * Math.PI * k,
        12,
      );
    }
  });

  it('is at perihelion after a quarter period and at aphelion after three', () => {
    const near = computeState({ time: quarter() });
    const far = computeState({ time: 3 * quarter() });
    expect(near?.distance / AU).toBeCloseTo(0.5, 12);
    expect(far?.distance / AU).toBeCloseTo(1.5, 12);
    expect(near?.speed / far?.speed).toBeCloseTo(3, 12);
    expect(near?.position.x / AU).toBeCloseTo(0.5, 12);
  });
});

describe('phases and swept areas', () => {
  const A = () => [quarter() - half(60), quarter() + half(60)];
  const B = () => [3 * quarter() - half(60), 3 * quarter() + half(60)];

  it('names the phase on each side of every boundary', () => {
    const phase = (time) => computeState({ time })?.phase;
    expect(phase(0)).toBe('ready');
    expect(phase(1)).toBe('outside');
    expect(phase(A()[0] + 1)).toBe('sweepingA');
    expect(phase(A()[1] + 1)).toBe('between');
    expect(phase(B()[0] + 1)).toBe('sweepingB');
    expect(phase(B()[1] + 1)).toBe('swept');
    expect(phase(PERIOD)).toBe('finished');
  });

  it('the swept area grows with time from nothing to the whole sector (amendment A4)', () => {
    const [start, end] = A();
    const at = (time) => computeState({ time })?.sectors.a;
    const full = at(PERIOD);
    expect(at(start - DAY)).toMatchObject({ swept: 0, complete: false, sweptPoints: null });
    const middle = at((start + end) / 2);
    expect(middle?.swept / middle?.area).toBeCloseTo(0.5, 10);
    expect(middle?.complete).toBe(false);
    expect(middle?.sweptPoints.length).toBeGreaterThan(100);
    expect(at(end + DAY)).toMatchObject({ complete: true });
    expect(at(end + DAY)?.swept).toBe(full?.area);
    expect(at(end + DAY)?.sweptPoints).toEqual(full?.points);
  });

  it('the area of the 60 d sector at e = 0.5 is pi sqrt(0.75) 60 / 365.2569 au2', () => {
    const area = computeState({ time: 0 })?.sectors.a.area / AU ** 2;
    expect(area).toBeCloseTo((Math.PI * Math.sqrt(0.75) * 60) / YEAR, 7);
  });

  it('there is no ratio until both sectors are swept, then it is one', () => {
    for (const time of [0, A()[1] + 1, B()[0] + DAY]) {
      expect(computeState({ time })?.ratio, `${time}`).toBeNull();
    }
    expect(computeState({ time: B()[1] + 1 })?.ratio).toBeCloseTo(1, 12);
  });

  it.each([
    [0, 15],
    [0.8, 90],
    [0.2, 45],
  ])('e = %s, %s d: the ratio is one (SIM-003.11)', (eccentricity, intervalDays) => {
    const state = computeState({ time: PERIOD, eccentricity, intervalDays });
    expect(state?.ratio).toBeCloseTo(1, 12);
    expect(state?.circle).toBe(eccentricity === 0);
  });
});

// SIM-003.6, form (c): the transformation runs on the learner's request, on an injected clock of
// its own, because the clock of the run may be stopped or finished by then.
describe('comparison on request', () => {
  const done = () => 3 * quarter() + half(60);
  const ready = (options) => {
    const made = setup(options);
    made.session.scrub(done() + DAY);
    return { ...made, comparison: () => made.state()?.comparison };
  };

  it('takes 1.5 s', () => {
    expect(COMPARE_SECONDS).toBe(1.5);
    expect(createComparisonClock()).toMatchObject({ time: 0, endTime: 1.5, rate: 1 });
  });

  it('is offered once both sectors are swept, and not before', () => {
    const { session, state } = setup();
    for (const time of [0, quarter() + half(60) + DAY, done() - 1]) {
      session.scrub(time);
      expect(state()?.comparison, `${time}`).toEqual({
        available: false,
        requested: false,
        progress: 0,
      });
      session.compare();
      expect(state()?.comparison.requested).toBe(false);
    }
    session.scrub(done());
    expect(state()?.comparison).toEqual({ available: true, requested: false, progress: 0 });
  });

  it('advances with real time once asked for, whether the run goes on or not', () => {
    for (const run of [false, true]) {
      const { clock, session, comparison } = ready();
      if (run) clock.play();
      session.advance(1);
      expect(comparison()?.progress).toBe(0);
      session.compare();
      expect(comparison()).toEqual({ available: true, requested: true, progress: 0 });
      session.advance(0.75);
      expect(comparison()?.progress).toBeCloseTo(0.5, 12);
      // Asking again does not start it over.
      session.compare();
      expect(comparison()?.progress).toBeCloseTo(0.5, 12);
      session.advance(5);
      expect(comparison()?.progress).toBe(1);
    }
  });

  it('runs on the clock it is given', () => {
    const comparisonClock = createComparisonClock();
    const { session, comparison } = ready({ comparisonClock });
    session.compare();
    comparisonClock.seek(0.3);
    expect(comparison()?.progress).toBeCloseTo(0.2, 12);
  });

  it('tells the subscribers when asked for and at every step of the way', () => {
    const { session } = ready();
    let calls = 0;
    session.subscribe(() => calls++);
    session.compare();
    expect(calls).toBe(1);
    session.advance(0.1);
    expect(calls).toBe(2);
    session.advance(5);
    session.advance(1);
    expect(calls).toBe(3);
  });

  it('is complete at once with reduced motion', () => {
    const { session, comparison } = ready({ reducedMotion: true });
    expect(comparison()?.progress).toBe(0);
    session.compare();
    expect(comparison()).toEqual({ available: true, requested: true, progress: 1 });
  });

  it.each([
    ['reset', (s) => s.reset()],
    ['a new eccentricity', (s) => s.setEccentricity(0.2)],
    ['a new interval', (s) => s.setIntervalDays(30)],
    ['scrubbing back before the end of a sweep', (s) => s.scrub(done() - 1)],
  ])('%s returns it to its first state', (_what, act) => {
    for (const elapsed of [0.5, 5]) {
      const { session, comparison } = ready();
      session.compare();
      session.advance(elapsed);
      act(session);
      session.scrub(PERIOD);
      expect(comparison()).toEqual({ available: true, requested: false, progress: 0 });
      session.compare();
      expect(comparison()?.progress).toBe(0);
    }
  });

  it('stays through a change of speed and through time after both sweeps', () => {
    const { session, comparison } = ready();
    session.compare();
    session.advance(5);
    session.setTimeScale(80);
    session.scrub(done());
    session.scrub(PERIOD);
    expect(comparison()?.progress).toBe(1);
  });
});

describe('session', () => {
  it('plays, pauses and resumes on the clock', () => {
    const { clock, session, state } = setup();
    clock.play();
    session.advance(1);
    expect(state()?.time).toBe(20 * DAY);
    clock.pause();
    session.advance(1);
    expect(state()?.time).toBe(20 * DAY);
  });

  // SIM-003.7
  it.each([
    ['setEccentricity', 0.2, 'eccentricity'],
    ['setIntervalDays', 30, 'intervalDays'],
  ])('%s starts the comparison afresh and stops the clock', (method, value, field) => {
    const { clock, session, state } = setup();
    clock.play();
    session.advance(10);
    session[method](value);
    expect(state()).toMatchObject({ [field]: value, time: 0, phase: 'ready', ratio: null });
    expect(clock.state).toBe('stopped');
  });

  it('a change of speed changes nothing but the speed', () => {
    const { clock, session, state } = setup();
    clock.play();
    session.advance(2);
    session.setTimeScale(80);
    expect(state()).toMatchObject({ time: 40 * DAY, daysPerSecond: 80 });
    expect(clock.rate).toBe(80 * DAY);
    expect(clock.state).toBe('running');
  });

  it('reset restores time, parameters and the clock (PL-4.2)', () => {
    const { clock, session, state } = setup();
    const initial = state();
    session.setEccentricity(0.8);
    session.setIntervalDays(15);
    session.setTimeScale(10);
    session.scrub(PERIOD);
    session.reset();
    expect(state()).toEqual(initial);
    expect(clock.rate).toBe(20 * DAY);
    expect(clock.state).toBe('stopped');
  });

  it('scrubbing sets the time', () => {
    const { session, state } = setup();
    session.scrub(100 * DAY);
    expect(state()?.time).toBe(100 * DAY);
  });

  it('tells its subscribers once per change, until they leave', () => {
    const { session } = setup();
    let calls = 0;
    const leave = session.subscribe(() => calls++);
    session.setEccentricity(0.3);
    session.scrub(DAY);
    expect(calls).toBe(2);
    leave();
    session.reset();
    expect(calls).toBe(2);
  });

  it('lists the milestones of a run', () => {
    expect(milestones(60)).toEqual([
      quarter() - half(60),
      quarter(),
      quarter() + half(60),
      3 * quarter() - half(60),
      3 * quarter(),
      3 * quarter() + half(60),
      PERIOD,
    ]);
  });

  // Amendment A5: the step button of the published simulations, which moves time by seeking.
  it('with reduced motion a step moves to the next milestone and starts nothing', () => {
    const { clock, session, state } = setup({ reducedMotion: true });
    for (const time of milestones(60)) {
      expect(state()?.canStep).toBe(true);
      session.step();
      expect(state()?.time).toBe(time);
      expect(clock.running).toBe(false);
    }
    expect(state()).toMatchObject({ phase: 'finished', canStep: false });
    session.step();
    expect(state()?.time).toBe(PERIOD);
  });

  it('with reduced motion play still runs when the learner presses it', () => {
    const { clock, session, state } = setup({ reducedMotion: true });
    clock.play();
    session.advance(1);
    expect(state()?.time).toBe(20 * DAY);
  });

  it('without reduced motion there is no step', () => {
    const { session, state } = setup();
    expect(state()?.canStep).toBe(false);
    session.step();
    expect(state()?.time).toBe(0);
  });
});

describe('frames (PL-5.2)', () => {
  it('frame n is computed directly from the parameters and stops at the end', () => {
    const parameters = { eccentricity: 0.3, intervalDays: 45, daysPerSecond: 40 };
    expect(frameState(parameters, 90, 60)).toEqual(computeState({ time: 60 * DAY, ...parameters }));
    expect(frameState({ time: 10 * DAY }, 60, 60)?.time).toBe(30 * DAY);
    expect(frameState({}, 100000, 60)?.time).toBe(PERIOD);
  });

  it('the moment the comparison is asked for is a parameter of a frame', () => {
    const at = (n, compareAt = 2) => frameState({ time: PERIOD, compareAt }, n, 60)?.comparison;
    expect(at(119)).toEqual({ available: true, requested: false, progress: 0 });
    expect(at(120)).toEqual({ available: true, requested: true, progress: 0 });
    expect(at(165)?.progress).toBeCloseTo(0.5, 12);
    expect(at(600)?.progress).toBe(1);
    expect(frameState({ time: PERIOD }, 600, 60)?.comparison.requested).toBe(false);
    // Asked for before both sectors are swept, there is nothing to press.
    const early = frameState({ compareAt: 1 }, 1200, 60);
    expect(early?.comparison).toEqual({ available: true, requested: false, progress: 0 });
  });
});

// SIM-003.7 and SIM-003.11: a new eccentricity or interval recomputes the geometry. References:
// A = a b dM / 2 with b = a sqrt(1 - e^2), and the aphelion at a (1 + e) from the Sun.
describe('geometry after a change', () => {
  it.each([
    [0.8, 60],
    [0.8, 15],
    [0, 90],
  ])('e = %s, %s d: both areas and both boundaries belong to the new orbit', (e, days) => {
    const session = createSession({ clock: createSimulationClock() });
    const before = session.getState().sectors.a.area;
    session.setEccentricity(e);
    session.setIntervalDays(days);
    const { sectors } = session.getState();
    const expected = (AU * AU * Math.sqrt(1 - e * e) * ((2 * Math.PI * days) / YEAR)) / 2;
    expect(sectors.a.area).not.toBe(before);
    for (const name of ['a', 'b']) {
      expect(Math.abs(sectors[name].area / expected - 1), name).toBeLessThan(1e-9);
    }
    const farthest = Math.min(...sectors.b.points.map((p) => p.x));
    expect(Math.abs(farthest / (-AU * (1 + e)) - 1)).toBeLessThan(1e-9);
  });
});
