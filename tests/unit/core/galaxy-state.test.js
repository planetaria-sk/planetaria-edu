import { describe, it, expect } from 'vitest';
import {
  AMOUNT,
  DEFAULT_SPEED,
  DISTANCE,
  MARKER_RADII,
  MEGAYEAR,
  SPAN,
  SPEEDS,
  STEP,
  computeState,
  createSession,
  createSimulationClock,
  frameState,
  rotationCurves,
} from '../../../site/lib/core/galaxy-state.js';
import {
  KILOPARSEC,
  darkShare,
  discMassInside,
  haloMassInside,
  orbitalPeriod,
  totalSpeed,
  discSpeed,
  haloSpeed,
} from '../../../site/lib/physics/galaxy-rotation.js';

const kpc = (r) => r * KILOPARSEC;
const start = (options) => {
  const clock = createSimulationClock();
  return { clock, session: createSession({ clock, ...options }) };
};

describe('core SIM-012: the settings', () => {
  it('opens at the documented amount, 20 kpc, 25 million years a second, at time 0', () => {
    expect(AMOUNT).toEqual({ min: 0, max: 2, step: 0.05, documented: 1 });
    expect(DISTANCE).toEqual({ min: 1, max: 30, step: 0.5, initial: 20 });
    expect(MEGAYEAR).toBe(1e6 * 365.25 * 86400);
    expect(SPEEDS).toEqual([10, 25, 50, 100]);
    expect(DEFAULT_SPEED).toBe(25);
    expect(SPAN).toBe(2000 * MEGAYEAR);
    const { clock, session } = start();
    expect(session.getState()).toMatchObject({
      amount: 1,
      distance: 20,
      speed: 25,
      time: 0,
      stepped: false,
    });
    expect([clock.time, clock.endTime, clock.rate]).toEqual([0, SPAN, 25 * MEGAYEAR]);
  });

  it('holds the amount and the distance inside their ranges and steps', () => {
    expect(computeState({ offset: 0, amount: 7 }).amount).toBe(2);
    expect(computeState({ offset: 0, amount: -1 }).amount).toBe(0);
    expect(computeState({ offset: 0, amount: 0.52 }).amount).toBe(0.5);
    expect(computeState({ offset: 0, distance: 99 }).distance).toBe(30);
    expect(computeState({ offset: 0, distance: 0 }).distance).toBe(1);
    expect(() => start().session.setSpeed(3)).toThrow(RangeError);
    expect(() => computeState({ offset: Number.NaN })).toThrow(RangeError);
  });
});

describe('core SIM-012: the curves, in kpc and km/s', () => {
  const at = (points, r) => points.find((p) => Math.abs(p.r - r) < 1e-9);

  it('samples 0 to 30 kpc every quarter, from the model', () => {
    const curves = rotationCurves(0.5);
    expect(curves.parts).toHaveLength(121);
    for (const r of [0, 2.5, 10, 30]) {
      const p = at(curves.parts, r);
      expect(p.disc).toBeCloseTo(discSpeed(kpc(r)) / 1000, 9);
      expect(p.halo).toBeCloseTo(haloSpeed(kpc(r), 0.5) / 1000, 9);
      expect(p.total).toBeCloseTo(totalSpeed(kpc(r), 0.5) / 1000, 9);
    }
  });

  it('gives the published fit over the measured distances only, whatever the amount', () => {
    const fit = rotationCurves(0).fit;
    expect(fit[0].r).toBeCloseTo(0.67, 9);
    expect(fit.at(-1).r).toBeCloseTo(29.48, 9);
    for (const p of [fit[0], fit[40], fit.at(-1)]) {
      expect(p.speed).toBeCloseTo(totalSpeed(kpc(p.r), 1) / 1000, 9);
    }
    expect(rotationCurves(1.7).fit).toEqual(fit);
  });
});

describe('core SIM-012: one state for both views (SIM-012.1, .8)', () => {
  it('turns each marker by v / r times the time, at the speed of the total curve', () => {
    const s = computeState({ offset: 300 * MEGAYEAR, amount: 0.5 });
    expect(MARKER_RADII).toEqual([3, 6, 9, 12, 15, 18, 21, 24, 27, 30]);
    expect(s.markers.map((m) => m.radius)).toEqual([...MARKER_RADII]);
    for (const m of s.markers) {
      expect(m.speed).toBeCloseTo(totalSpeed(kpc(m.radius), 0.5) / 1000, 9);
      expect(m.angle).toBeCloseTo((totalSpeed(kpc(m.radius), 0.5) / kpc(m.radius)) * s.time, 9);
    }
  });

  it('describes the chosen distance with and without the halo', () => {
    const { selected } = computeState({ offset: 0, amount: 1, distance: 20 });
    expect(selected.radius).toBe(20);
    expect(selected.speed).toBeCloseTo(totalSpeed(kpc(20), 1) / 1000, 9);
    expect(selected.speedNone).toBeCloseTo(discSpeed(kpc(20)) / 1000, 9);
    expect(selected.period).toBeCloseTo(
      orbitalPeriod(kpc(20), totalSpeed(kpc(20), 1)) / MEGAYEAR,
      6,
    );
    expect(selected.periodNone).toBeCloseTo(
      orbitalPeriod(kpc(20), discSpeed(kpc(20))) / MEGAYEAR,
      6,
    );
    expect(selected.mass).toBeCloseTo(discMassInside(kpc(20)) + haloMassInside(kpc(20)), 0);
    expect(selected.massNone).toBeCloseTo(discMassInside(kpc(20)), 0);
  });

  it('gives the share of dark matter inside 30 kpc', () => {
    expect(computeState({ offset: 0, amount: 0 }).share).toBe(0);
    expect(computeState({ offset: 0, amount: 1 }).share).toBeCloseTo(darkShare(1), 12);
  });
});

describe('core SIM-012: time (SIM-012.11)', () => {
  it('runs at the chosen number of million years a second', () => {
    const { clock, session } = start();
    clock.play();
    session.advance(2);
    expect(session.getState().time / MEGAYEAR).toBeCloseTo(50, 9);
    session.setSpeed(100);
    session.advance(1);
    expect(session.getState().time / MEGAYEAR).toBeCloseTo(150, 9);
  });

  it('goes in steps of 25 million years with reduced motion, one a second', () => {
    expect(STEP).toBe(25 * MEGAYEAR);
    const { clock, session } = start({ reducedMotion: true });
    clock.play();
    session.advance(0.9);
    expect(session.getState()).toMatchObject({ time: 0, stepped: true });
    session.advance(0.2);
    expect(session.getState().time).toBe(STEP);
    session.setSpeed(100);
    session.advance(1);
    expect(session.getState().time).toBe(2 * STEP);
  });

  it('scrubs, resets everything and tells its listeners once for each change', () => {
    const { clock, session } = start();
    const initial = session.getState();
    let calls = 0;
    const off = session.subscribe(() => calls++);
    session.setAmount(0);
    session.setDistance(5);
    session.setSpeed(10);
    session.scrub(400 * MEGAYEAR);
    expect(calls).toBe(4);
    session.reset();
    expect(calls).toBe(5);
    expect(session.getState()).toEqual(initial);
    expect([clock.time, clock.state, clock.rate]).toEqual([0, 'stopped', 25 * MEGAYEAR]);
    off();
    session.setAmount(2);
    expect(calls).toBe(5);
  });

  it('computes any video frame directly', () => {
    expect(frameState({ offset: 0 }, 60, 30).time).toBe(50 * MEGAYEAR);
    expect(frameState({ offset: MEGAYEAR, speed: 100 }, 30, 60).time).toBe(51 * MEGAYEAR);
  });
});
