import { describe, it, expect, vi } from 'vitest';
import {
  DEFAULTS,
  DISTANCE_RANGE,
  FIELD_HALF_WIDTH,
  MONTHS,
  SCREEN_SECONDS,
  START_TIME,
  STEP_TIMES,
  computeState,
  createSession,
  createSimulationClock,
  frameState,
  magnificationFor,
  orbitAngleAt,
  timeOfAngle,
} from '../../../site/lib/core/parallax-state.js';
import { STARS, INSTRUMENTS } from '../../../site/lib/physics/parallax-data.js';
import { PARSEC } from '../../../site/lib/physics/constants.js';

const DEG = Math.PI / 180;
const ARCSEC = DEG / 3600;

const open = (options = {}) => {
  const clock = createSimulationClock();
  return { clock, session: createSession({ clock, ...options }) };
};

describe('the time of the year', () => {
  it('is counted in months, and a year takes twelve seconds', () => {
    expect(MONTHS).toBe(12);
    expect(SCREEN_SECONDS).toBe(12);
    const clock = createSimulationClock();
    expect([clock.time, clock.endTime, clock.rate, clock.state]).toEqual([
      START_TIME,
      12,
      1,
      'stopped',
    ]);
    expect(START_TIME).toBe(3);
  });

  it('turns the Earth once, and back', () => {
    expect(orbitAngleAt(3)).toBeCloseTo(Math.PI / 2, 15);
    expect(timeOfAngle(Math.PI / 2)).toBeCloseTo(3, 12);
    expect(timeOfAngle(-Math.PI / 2)).toBeCloseTo(9, 12);
  });
});

describe('the distance slider (SIM-013.14)', () => {
  it('runs from the nearest star to 10 000 pc, beyond every limit', () => {
    expect(DISTANCE_RANGE.min).toBeCloseTo(1000 / 768.0665, 9);
    expect(DISTANCE_RANGE.max).toBe(10000);
    for (const instrument of INSTRUMENTS) {
      const state = computeState({ instrument: instrument.id });
      expect(state.limit.distance / PARSEC).toBeLessThan(DISTANCE_RANGE.max);
    }
  });
});

describe('the magnification of the telescope view (SIM-013.7)', () => {
  it('is the largest power of ten that keeps the shift within 0.45 of the half width', () => {
    expect(FIELD_HALF_WIDTH / ARCSEC).toBeCloseTo(2, 12);
    for (const [arcsec, expected] of [
      [0.768, 1],
      [0.286, 1],
      [0.09, 10],
      [0.0901, 1],
      [0.0035551, 100],
      [0.0001, 1000],
    ]) {
      expect(magnificationFor(arcsec * ARCSEC), `${arcsec}`).toBe(expected);
    }
  });
});

describe('the state', () => {
  it('opens on Proxima, measured from the ground, a quarter of the year in', () => {
    const state = computeState();
    expect(state).toMatchObject({
      preset: 'proxima',
      time: 3,
      instrument: 'ground',
      allLimits: false,
      marks: false,
      second: null,
      canStep: false,
      shape: 'ellipse',
      magnification: 1,
      measurable: true,
    });
    expect(DEFAULTS.preset).toBe('proxima');
    expect(state.parallax / ARCSEC).toBeCloseTo(0.7680665, 9);
    expect(state.shift / ARCSEC).toBeCloseTo(1.536133, 8);
    expect(state.distance / PARSEC).toBeCloseTo(1.3019706, 6);
    expect(state.latitude).toBe(STARS[0].latitude);
    // A quarter of the year: the star stands its whole parallax to the west.
    expect(state.offset.x / ARCSEC).toBeCloseTo(-0.7680665, 5);
    expect(state.fieldHalfWidth / ARCSEC).toBeCloseTo(2, 12);
    expect(state.path.length).toBeGreaterThan(90);
    // The path traced so far ends where the star is.
    expect(state.traced.at(-1).x).toBeCloseTo(state.offset.x, 15);
    expect(state.traced[0].x).toBeCloseTo(0, 15);
    // 2.7 km, if the orbit had a radius of 1 cm.
    expect(state.comparison).toBeCloseTo(2685.5, 0);
  });

  it('shows no trace at the start of the year and all of it at the end', () => {
    expect(computeState({ time: 0 }).traced).toHaveLength(1);
    const end = computeState({ time: 12 });
    expect(end.traced.at(-1).x).toBeCloseTo(0, 12);
    expect(end.traced.length).toBeGreaterThanOrEqual(end.path.length);
  });

  it('holds time, distance and latitude within their ranges', () => {
    const low = computeState({ time: -1, parsecs: 0.1, latitude: -3 });
    expect([low.time, low.parsecs, low.latitude]).toEqual([0, DISTANCE_RANGE.min, -Math.PI / 2]);
    const high = computeState({ time: 99, parsecs: 1e9, latitude: 3 });
    expect([high.time, high.parsecs, high.latitude]).toEqual([12, 10000, Math.PI / 2]);
  });

  it('takes the magnification from the nearer of two stars (SIM-013.6)', () => {
    const state = computeState({ parsecs: 500, second: { parsecs: 20 } });
    expect(state.magnification).toBe(10);
    expect(state.second.parallax / ARCSEC).toBeCloseTo(0.05, 9);
    expect(state.second.offset.x / ARCSEC).toBeCloseTo(-0.05, 6);
    expect(state.second.path.length).toBe(state.path.length);
    expect(computeState({ parsecs: 500 }).magnification).toBe(100);
  });

  it('says whether the instrument can measure the star (SIM-013.14)', () => {
    const at = (instrument) => computeState({ preset: 'delCep', instrument }).measurable;
    expect(['ground', 'hipparcos', 'hubble', 'gaia'].map(at)).toEqual([false, false, true, true]);
  });

  it('refuses an unknown preset and an unknown instrument', () => {
    expect(() => computeState({ preset: 'sirius' })).toThrow(RangeError);
    expect(() => computeState({ instrument: 'eye' })).toThrow(RangeError);
  });

  it('gives video frame n from its parameters alone', () => {
    const parameters = { preset: 'vega', time: 2 };
    expect(frameState(parameters, 120, 60)).toEqual(computeState({ preset: 'vega', time: 4 }));
    expect(frameState(undefined, 0, 60)).toEqual(computeState());
  });
});

describe('the session', () => {
  it('a preset sets its distance and latitude; the slider leaves the preset', () => {
    const { session } = open();
    session.choose('vega');
    expect(session.getState()).toMatchObject({ preset: 'vega', latitude: STARS[2].latitude });
    expect(session.getState().parsecs).toBeCloseTo(1000 / 128.93, 9);
    session.setDistance(50);
    expect(session.getState()).toMatchObject({ preset: null, parsecs: 50 });
    expect(session.getState().latitude).toBe(STARS[2].latitude);
    session.choose('vega');
    session.setLatitude(0);
    expect(session.getState()).toMatchObject({ preset: null, shape: 'line' });
    expect(() => session.choose('sirius')).toThrow(RangeError);
    expect(() => session.setDistance(Number.NaN)).toThrow(RangeError);
    expect(() => session.setLatitude(Infinity)).toThrow(RangeError);
  });

  it('chooses the instrument, all limits, the marks and the second star', () => {
    const { session } = open();
    session.setInstrument('gaia');
    session.setAllLimits(true);
    session.setMarks(true);
    session.setSecond(true);
    expect(session.getState()).toMatchObject({ instrument: 'gaia', allLimits: true, marks: true });
    expect(session.getState().second.parsecs).toBeCloseTo(DEFAULTS.secondParsecs, 12);
    session.setSecondDistance(40);
    session.setSecond(false);
    expect(session.getState()).toMatchObject({ second: null, secondParsecs: 40 });
    session.setSecond(true);
    expect(session.getState().second.parsecs).toBe(40);
    expect(() => session.setInstrument('eye')).toThrow(RangeError);
    expect(() => session.setSecondDistance(Number.NaN)).toThrow(RangeError);
  });

  it('the learner places the Earth, which stops the year (SIM-013.2)', () => {
    const { clock, session } = open();
    clock.play();
    session.setTime(7.5);
    expect([clock.state, clock.time]).toEqual(['paused', 7.5]);
    session.setOrbitAngle(Math.PI);
    expect(clock.time).toBeCloseTo(6, 12);
    expect(() => session.setTime(Number.NaN)).toThrow(RangeError);
    expect(() => session.setOrbitAngle(Number.NaN)).toThrow(RangeError);
  });

  it('runs on with the clock and tells its listeners once for each change', () => {
    const { clock, session } = open();
    const heard = vi.fn();
    const stop = session.subscribe(heard);
    clock.play();
    session.advance(1);
    expect(session.getState().time).toBeCloseTo(4, 12);
    heard.mockClear();
    session.choose('rsPup');
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    session.reset();
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('steps by quarters of the year with reduced motion (SIM-013.13)', () => {
    expect(STEP_TIMES).toEqual([0, 3, 6, 9, 12]);
    const { clock, session } = open({ reducedMotion: true });
    expect(session.getState().canStep).toBe(true);
    const seen = [];
    while (session.getState().canStep) {
      session.step();
      seen.push(clock.time);
    }
    expect(seen).toEqual([6, 9, 12]);
    session.step();
    expect(clock.time).toBe(12);
    session.setTime(1);
    session.step();
    expect(clock.time).toBe(3);
  });

  it('reset restores the initial state exactly', () => {
    const { session } = open();
    const initial = session.getState();
    session.choose('delCep');
    session.setInstrument('hubble');
    session.setAllLimits(true);
    session.setMarks(true);
    session.setSecondDistance(9);
    session.setSecond(true);
    session.setTime(11);
    session.reset();
    expect(session.getState()).toEqual(initial);
    session.setSecond(true);
    expect(session.getState().second.parsecs).toBeCloseTo(DEFAULTS.secondParsecs, 12);
  });
});
