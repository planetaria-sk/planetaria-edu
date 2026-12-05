import { describe, it, expect } from 'vitest';
import * as core from '../../../site/lib/core/cepheid-state.js';
import { SECONDS_PER_DAY as DAY } from '../../../site/lib/physics/constants.js';

const {
  PERIOD_RANGE,
  DISTANCE_RANGE,
  DISTANCE_POSITIONS,
  RUN,
  SPEEDS,
  DEFAULT_SPEED,
  STEP,
  STEPPED_SPEED,
  PRESETS,
  DEFAULT_PRESET,
  DEFAULT_AXIS,
  presetParameters,
  distanceOfPosition,
  positionOfDistance,
  magnitudeAt,
  drawnBrightness,
  computeState,
  frameState,
  createSimulationClock,
  createSession,
} = core;

const at = (preset, time = 0) => computeState({ ...presetParameters(preset), time });
const session = (options = {}) => createSession({ clock: createSimulationClock(), ...options });
const extremes = [PERIOD_RANGE.min, PERIOD_RANGE.max].flatMap((period) =>
  [DISTANCE_RANGE.min, DISTANCE_RANGE.max].map((distance) => ({ period, distance })),
);

describe('state SIM-007: ranges and presets (SIM-007.2, .3, .8)', () => {
  it('takes periods from 2 to 60 days and distances from 500 pc to 20 kpc', () => {
    expect(PERIOD_RANGE).toMatchObject({ min: 2, max: 60, step: 0.1 });
    expect(DISTANCE_RANGE).toMatchObject({ min: 500, max: 20000 });
  });

  it('offers the five presets of the requirement, the one of equal brightness by default', () => {
    expect(PRESETS).toEqual(['equal', 'double', 'tenfold', 'periods', 'flux']);
    expect(DEFAULT_PRESET).toBe('flux');
    expect(() => presetParameters('other')).toThrow(RangeError);
  });

  it('equal period and distance: the two stars are alike', () => {
    const { stars, ratios } = at('equal', 3 * DAY);
    expect(stars.b.apparentNow).toBeCloseTo(stars.a.apparentNow, 12);
    expect(ratios).toMatchObject({ luminosity: 1, distance: 1, samePeriod: true });
  });

  it('double distance: a quarter of the flux, and the root of it gives the distance', () => {
    const { ratios } = at('double', 3 * DAY);
    expect(ratios.fluxMean).toBeCloseTo(0.25, 12);
    expect(ratios.fluxNow).toBeCloseTo(0.25, 12);
    expect(ratios.distance).toBeCloseTo(2, 12);
    expect(ratios.distanceFromBrightness).toBeCloseTo(2, 12);
  });

  it('tenfold distance: five magnitudes, a hundredth of the flux', () => {
    const { stars, ratios } = at('tenfold');
    expect(stars.b.apparentMean - stars.a.apparentMean).toBeCloseTo(5, 12);
    expect(ratios.fluxMean).toBeCloseTo(0.01, 12);
  });

  it('different periods at one distance: the longer period is the more luminous', () => {
    const { stars, ratios } = at('periods');
    expect(stars.a.distance).toBe(stars.b.distance);
    expect(stars.b.periodDays).toBeGreaterThan(stars.a.periodDays);
    expect(ratios.luminosity).toBeGreaterThan(1);
    expect(ratios.fluxMean).toBeCloseTo(ratios.luminosity, 12);
    expect(ratios.samePeriod).toBe(false);
  });

  it('equal mean flux: the distance of B is computed, and brightness alone misleads', () => {
    const { stars, ratios } = at('flux');
    expect(stars.b.apparentMean).toBeCloseTo(stars.a.apparentMean, 12);
    expect(ratios.fluxMean).toBeCloseTo(1, 12);
    expect(ratios.distance).toBeCloseTo(Math.sqrt(ratios.luminosity), 12);
    expect(ratios.distance).toBeGreaterThan(2);
    expect(ratios.distanceFromBrightness).toBeCloseTo(1, 12);
    expect(Number.isInteger(stars.b.distance)).toBe(false);
  });

  it('names the preset the parameters stand at, or none', () => {
    for (const preset of PRESETS) expect(at(preset).preset).toBe(preset);
    expect(computeState({ ...presetParameters('flux'), distanceA: 1010 }).preset).toBeNull();
  });

  it('refuses parameters out of range', () => {
    for (const bad of [
      { periodA: 1.9 },
      { periodB: 61 },
      { distanceA: 499 },
      { distanceB: 21000 },
      { periodA: NaN },
      { daysPerSecond: 3 },
    ]) {
      expect(() => computeState({ ...bad }), JSON.stringify(bad)).toThrow(RangeError);
    }
  });

  it('has a logarithmic distance slider that reaches both ends and the round distances', () => {
    expect(distanceOfPosition(DISTANCE_POSITIONS.min)).toBe(500);
    expect(distanceOfPosition(DISTANCE_POSITIONS.max)).toBe(20000);
    for (const d of [1000, 2000, 10000]) {
      expect(distanceOfPosition(Math.round(positionOfDistance(d)))).toBe(d);
    }
    expect(distanceOfPosition(3500)).toBe(3160);
  });
});

describe('state SIM-007: what the table shows (SIM-007.7)', () => {
  const state = at('flux', 1.2 * DAY);

  it('gives distance, period, the magnitudes and the distance modulus of both stars', () => {
    const { a } = state.stars;
    expect(a).toMatchObject({ periodDays: 5, distance: 1000 });
    expect(a.absoluteMean).toBeCloseTo(-4.05 - 2.43 * Math.log10(0.5), 12);
    expect(a.modulus).toBeCloseTo(10, 12);
    expect(a.apparentMean).toBeCloseTo(a.absoluteMean + 10, 12);
  });

  it('tells mean and instantaneous values apart by the shape of the curve', () => {
    const { a } = state.stars;
    expect(a.phase).toBeCloseTo(1.2 / 5, 12);
    expect(a.apparentNow).not.toBeCloseTo(a.apparentMean, 2);
    expect(a.apparentNow - a.apparentMean).toBeCloseTo(a.absoluteNow - a.absoluteMean, 12);
    expect(magnitudeAt(a, 1.2 * DAY)).toBeCloseTo(a.apparentNow, 12);
  });

  it('starts both stars at maximum light on the one clock', () => {
    const { stars } = at('flux', 0);
    expect(stars.a.phase).toBe(0);
    expect(stars.b.phase).toBe(0);
    expect(stars.a.apparentNow).toBeLessThan(stars.a.apparentMean);
  });

  it('marks a period outside the sample of the calibration', () => {
    expect(computeState({ periodA: 2, periodB: 10 }).stars.a.extrapolated).toBe(true);
    expect(computeState({ periodA: 10, periodB: 40 }).stars.b.extrapolated).toBe(true);
    expect(computeState({ periodA: 10, periodB: 30 }).stars.b.extrapolated).toBe(false);
  });
});

describe('state SIM-007: the drawn brightness (SIM-007.10)', () => {
  it('is one monotonic function of the apparent magnitude', () => {
    let last = Infinity;
    for (let m = 2; m <= 15; m += 0.05) {
      const level = drawnBrightness(m);
      expect(level).toBeLessThan(last);
      expect(level).toBeGreaterThan(0);
      last = level;
    }
  });

  // x / (1 + x) with x the root of the flux over that of a star of magnitude 7.
  it('is x / (1 + x) of the root of the flux relative to magnitude 7', () => {
    expect(drawnBrightness(7)).toBeCloseTo(0.5, 12);
    expect(drawnBrightness(2)).toBeCloseTo(10 / 11, 12);
    expect(drawnBrightness(12)).toBeCloseTo(0.1 / 1.1, 12);
    expect(drawnBrightness(-30)).toBeLessThan(1);
  });

  // The pulsation must be seen on the sky: from maximum to minimum light of either star of the
  // default preset the point changes by more than a twelfth of the whole scale.
  it('changes visibly over a pulsation of the default stars', () => {
    const { stars } = at('flux');
    for (const star of [stars.a, stars.b]) {
      const levels = Array.from({ length: 100 }, (_, i) =>
        drawnBrightness(magnitudeAt(star, (i / 100) * star.period)),
      );
      expect(Math.max(...levels) - Math.min(...levels)).toBeGreaterThan(1 / 12);
    }
  });

  it('never saturates: no setting of the page is brighter than magnitude 2', () => {
    for (const { period, distance } of extremes) {
      for (let i = 0; i <= 100; i++) {
        const star = computeState({ periodA: period, distanceA: distance }).stars.a;
        const m = magnitudeAt(star, (i / 100) * period * DAY);
        expect(m).toBeGreaterThan(2);
        expect(m).toBeLessThan(15);
      }
    }
  });

  it('is what both stars carry', () => {
    const { stars } = at('tenfold', 4 * DAY);
    for (const star of [stars.a, stars.b]) {
      expect(star.level).toBe(drawnBrightness(star.apparentNow));
    }
  });
});

describe('state SIM-007: the axis of the chart (SIM-007.11)', () => {
  it('is the same for every preset and every time', () => {
    for (const preset of PRESETS) {
      for (const days of [0, 7.3, 120]) {
        expect(at(preset, days * DAY).axis).toEqual({ ...DEFAULT_AXIS, widened: false });
      }
    }
  });

  it('is widened to whole magnitudes only where a curve would leave it', () => {
    const wide = computeState({ distanceA: 20000, periodA: 2, distanceB: 500, periodB: 60 }).axis;
    expect(wide.widened).toBe(true);
    expect(Number.isInteger(wide.bright)).toBe(true);
    expect(Number.isInteger(wide.faint)).toBe(true);
    expect(wide.bright).toBeLessThan(DEFAULT_AXIS.bright);
    expect(wide.faint).toBeGreaterThan(DEFAULT_AXIS.faint);
  });

  it('holds both whole curves at every extreme', () => {
    for (const one of extremes) {
      const state = computeState({ periodA: one.period, distanceA: one.distance });
      for (const star of [state.stars.a, state.stars.b]) {
        for (let i = 0; i <= 200; i++) {
          const m = magnitudeAt(star, (i / 200) * star.period);
          expect(m).toBeGreaterThanOrEqual(state.axis.bright);
          expect(m).toBeLessThanOrEqual(state.axis.faint);
        }
      }
    }
  });
});

describe('state SIM-007: playback (SIM-007.1, .12)', () => {
  it('runs 120 days, at 1 to 10 days a second, 2 by default', () => {
    expect(RUN).toBe(120 * DAY);
    expect(SPEEDS).toEqual([1, 2, 5, 10]);
    expect(DEFAULT_SPEED).toBe(2);
    expect(createSimulationClock()).toMatchObject({ time: 0, endTime: RUN, rate: 2 * DAY });
  });

  it('plays, pauses, finishes and starts again from the defaults', () => {
    const s = session();
    const clock = createSimulationClock();
    const own = createSession({ clock });
    clock.play();
    own.advance(1.5);
    expect(own.getState().days).toBeCloseTo(3, 9);
    clock.pause();
    own.advance(1);
    expect(own.getState().days).toBeCloseTo(3, 9);
    own.scrub(RUN);
    expect(own.getState().finished).toBe(true);
    own.setPreset('tenfold');
    own.setSpeed(10);
    own.reset();
    expect(own.getState()).toEqual(s.getState());
    expect(clock.rate).toBe(2 * DAY);
  });

  it('keeps the time when a parameter changes, and tells its listeners once', () => {
    const s = session();
    s.scrub(10 * DAY);
    let told = 0;
    const stop = s.subscribe(() => told++);
    s.setPeriod('a', 12);
    s.setDistance('b', 4000);
    s.setSpeed(5);
    s.setPreset('double');
    expect(told).toBe(4);
    expect(s.getState().days).toBeCloseTo(10, 9);
    expect(s.getState()).toMatchObject({ preset: 'double', daysPerSecond: 5 });
    stop();
    s.reset();
    expect(told).toBe(4);
  });

  it('changes one star and not the other', () => {
    const s = session();
    const before = s.getState().stars.b;
    s.setDistance('a', 3000);
    expect(s.getState().stars.a.distance).toBe(3000);
    expect(s.getState().stars.b).toEqual(before);
    expect(() => s.setPeriod('a', 100)).toThrow(RangeError);
    expect(() => s.setPeriod('c', 10)).toThrow(RangeError);
    expect(() => s.setDistance('c', 1000)).toThrow(RangeError);
    expect(s.getState().stars.a.periodDays).toBe(5);
  });

  it('distance changes the flux, never the period or the luminosity (SIM-007.6)', () => {
    const s = session();
    const before = s.getState().stars.a;
    s.setDistance('a', 2000);
    const after = s.getState().stars.a;
    expect(after.absoluteMean).toBe(before.absoluteMean);
    expect(after.periodDays).toBe(before.periodDays);
    expect(after.apparentMean).toBeGreaterThan(before.apparentMean);
  });

  it('with reduced motion goes in half days, one day a second, and steps', () => {
    expect(STEP).toBe(0.5 * DAY);
    expect(STEPPED_SPEED).toBe(1);
    const clock = createSimulationClock();
    const s = createSession({ clock, reducedMotion: true });
    expect(clock.rate).toBe(DAY);
    expect(s.getState()).toMatchObject({ canStep: true, daysPerSecond: 1 });
    clock.play();
    s.advance(0.8);
    expect(s.getState().time).toBe(STEP);
    clock.pause();
    s.step();
    expect(s.getState().time).toBe(2 * STEP);
    expect(clock.time).toBe(2 * STEP);
    s.scrub(RUN);
    expect(s.getState()).toMatchObject({ time: RUN, canStep: false });
    s.step();
    expect(s.getState().time).toBe(RUN);
    s.reset();
    expect(clock.rate).toBe(DAY);
  });

  it('does not step without reduced motion', () => {
    const s = session();
    expect(s.getState().canStep).toBe(false);
    s.step();
    expect(s.getState().time).toBe(0);
  });

  // The label switch is a matter of the page: a frame without labels is the same state.
  it('keeps nothing in the state that is not a matter of the model', () => {
    expect(frameState({ preset: 'double', labels: false }, 9, 30)).toEqual(
      frameState({ preset: 'double' }, 9, 30),
    );
  });

  it('gives frame n of a video directly from the parameters', () => {
    const state = frameState({ preset: 'double', daysPerSecond: 5 }, 90, 30);
    expect(state.days).toBeCloseTo(15, 9);
    expect(state.preset).toBe('double');
    expect(frameState({ time: 119 * DAY }, 600, 30).time).toBe(RUN);
    expect(frameState({ periodA: 7 }, 0, 30).stars.a.periodDays).toBe(7);
  });
});
