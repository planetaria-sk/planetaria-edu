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
  [core.DISTANCE_LIMITS.a.min, core.DISTANCE_LIMITS.a.max].map((distance) => ({
    period,
    distance,
  })),
);

describe('state SIM-007: ranges and presets (SIM-007.2, .3, .8)', () => {
  it('takes periods from 2 to 60 days, distances of A from 500 pc to 20 kpc, of B to Andromeda', () => {
    expect(PERIOD_RANGE).toMatchObject({ min: 2, max: 60, step: 0.1 });
    expect(DISTANCE_RANGE).toMatchObject({ min: 500, max: 1e6 });
    expect(core.DISTANCE_LIMITS).toEqual({
      a: { min: 500, max: 20000 },
      b: { min: 500, max: 1e6 },
    });
  });

  it('offers the five presets of the requirement, the one of equal brightness by default', () => {
    expect(PRESETS).toEqual([
      'equal',
      'double',
      'tenfold',
      'periods',
      'flux',
      'smc',
      'andromeda',
      'v1',
    ]);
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
      { distanceB: 1.1e6 },
      { distanceA: 21000 },
      { periodA: NaN },
      { daysPerSecond: 3 },
    ]) {
      expect(() => computeState({ ...bad }), JSON.stringify(bad)).toThrow(RangeError);
    }
  });

  it('has a logarithmic distance slider that reaches both ends and the round distances', () => {
    expect(distanceOfPosition(DISTANCE_POSITIONS.min)).toBe(500);
    expect(distanceOfPosition(DISTANCE_POSITIONS.max)).toBe(1e6);
    expect(distanceOfPosition(core.DISTANCE_POSITIONS_OF.a.max)).toBe(20000);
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

/** The drawn levels of one star over a whole pulsation, sampled finely. */
const levelsOver = (preset, name) => {
  const star = at(preset).stars[name];
  return Array.from({ length: 400 }, (_, i) => {
    const m = magnitudeAt(star, (i / 400) * star.period);
    return drawnBrightness(m, star.apparentMean);
  });
};

// Amended by the owner, 2026-12-05 (chore c10): brighter stars and a swing seen at a glance. The
// mean of each star goes through one function of its mean flux, the swing through one function of
// the change of magnitude from that mean, the same for both stars.
describe('state SIM-007: the drawn brightness (SIM-007.10)', () => {
  it('is, for the mean of a star, a monotonic function of its mean magnitude', () => {
    let last = Infinity;
    for (let m = 2; m <= 15; m += 0.05) {
      const level = drawnBrightness(m, m);
      expect(level).toBeLessThan(last);
      expect(level).toBeGreaterThan(0.5);
      expect(level).toBeLessThan(0.8);
      last = level;
    }
  });

  // 0.5 + 0.3 x / (1 + x), with x the root of the flux over that of a star of magnitude 7.
  it('puts the mean at 0.5 + 0.3 x / (1 + x), x the root of the flux relative to magnitude 7', () => {
    expect(drawnBrightness(7, 7)).toBeCloseTo(0.5 + 0.3 * 0.5, 12);
    expect(drawnBrightness(2, 2)).toBeCloseTo(0.5 + (0.3 * 10) / 11, 12);
    expect(drawnBrightness(12, 12)).toBeCloseTo(0.5 + (0.3 * 0.1) / 1.1, 12);
  });

  it('adds to the mean 0.6 of the level for each magnitude the star is brighter than its mean', () => {
    for (const mean of [5, 7, 10]) {
      for (const change of [-0.4, -0.1, 0.25, 0.4]) {
        expect(drawnBrightness(mean + change, mean)).toBeCloseTo(
          drawnBrightness(mean, mean) - 0.6 * change,
          12,
        );
      }
    }
  });

  it('is monotonic in the flux for one star, and stays on the scale for every setting', () => {
    for (const mean of [5, 7, 11]) {
      let last = Infinity;
      for (let m = mean - 0.4; m <= mean + 0.4; m += 0.01) {
        const level = drawnBrightness(m, mean);
        expect(level).toBeLessThan(last);
        last = level;
      }
    }
    for (const { period, distance } of extremes) {
      const star = computeState({ periodA: period, distanceA: distance }).stars.a;
      for (let i = 0; i <= 100; i++) {
        const level = drawnBrightness(
          magnitudeAt(star, (i / 100) * star.period),
          star.apparentMean,
        );
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
    }
  });

  // The pulsation must be seen at a glance, at every preset, for both stars: from faintest to
  // brightest light the point changes by at least 0.4 of the whole scale, and the brightest is at
  // least 1.5 times the faintest drawn (a contrast the eye reads without measuring).
  const PRESET_STARS = PRESETS.flatMap((preset) => ['a', 'b'].map((name) => [preset, name]));
  it.each(PRESET_STARS)('has a minimum contrast over a pulsation: %s, star %s', (preset, name) => {
    const levels = levelsOver(preset, name);
    const [low, high] = [Math.min(...levels), Math.max(...levels)];
    expect(high - low).toBeGreaterThanOrEqual(0.4);
    expect(high / low).toBeGreaterThanOrEqual(1.5);
    // Bright enough to see at its faintest, and not lost against the sky.
    expect(low).toBeGreaterThanOrEqual(0.1);
    expect(high).toBeGreaterThanOrEqual(0.6);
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
      expect(star.level).toBe(drawnBrightness(star.apparentNow, star.apparentMean));
    }
  });
});

describe('state SIM-007: the axis of the chart (SIM-007.11)', () => {
  const ONE_BAND = ['equal', 'double', 'periods', 'flux'];
  const BROKEN = ['tenfold', 'smc', 'andromeda', 'v1'];

  it('is one band, the same for the presets whose stars differ by little, at every time', () => {
    for (const preset of ONE_BAND) {
      for (const days of [0, 7.3, 120]) {
        const axis = at(preset, days * DAY).axis;
        expect(axis).toEqual({
          ...DEFAULT_AXIS,
          widened: false,
          broken: false,
          difference: axis.difference,
          bands: [],
        });
        expect(axis.difference).toBeLessThanOrEqual(core.BREAK_DIFFERENCE);
      }
    }
  });

  it('is broken into two bands when the means differ by more than a stated amount (owner, 2026-12-06)', () => {
    expect(core.BREAK_DIFFERENCE).toBe(3);
    for (const preset of BROKEN) {
      const state = at(preset, 0);
      const axis = state.axis;
      const [ma, mb] = [state.stars.a.apparentMean, state.stars.b.apparentMean];
      expect(axis.broken).toBe(true);
      expect(axis.widened).toBe(false);
      expect(axis.difference).toBeCloseTo(Math.abs(ma - mb), 9);
      expect(axis.difference).toBeGreaterThan(core.BREAK_DIFFERENCE);
      expect(axis.bands).toHaveLength(2);
      // The brighter star on top; each band the same span, so one scale for both.
      expect(axis.bands.map((band) => band.name)).toEqual(ma <= mb ? ['a', 'b'] : ['b', 'a']);
      for (const band of axis.bands) {
        expect(Number.isInteger(band.from)).toBe(true);
        expect(band.to - band.from).toBe(core.BAND_SPAN);
      }
      expect(at(preset, 77 * DAY).axis).toEqual(axis);
    }
  });

  it('holds the whole curve of each star in its own band, at every period of the run', () => {
    for (const preset of BROKEN) {
      const state = at(preset, 0);
      for (const band of state.axis.bands) {
        const star = state.stars[band.name];
        for (let i = 0; i <= 400; i++) {
          const m = magnitudeAt(star, (i / 400) * star.period);
          expect(m).toBeGreaterThanOrEqual(band.from);
          expect(m).toBeLessThanOrEqual(band.to);
        }
      }
    }
  });

  it('is widened to whole magnitudes only where a curve would leave it', () => {
    const wide = computeState({ distanceA: 500, periodA: 60, distanceB: 500, periodB: 60 }).axis;
    expect(wide.widened).toBe(true);
    expect(wide.broken).toBe(false);
    expect(Number.isInteger(wide.bright)).toBe(true);
    expect(Number.isInteger(wide.faint)).toBe(true);
    expect(wide.bright).toBeLessThan(DEFAULT_AXIS.bright);
    expect(wide.faint).toBe(DEFAULT_AXIS.faint);
  });

  it('holds both whole curves at every extreme, in one band or in two', () => {
    for (const one of extremes) {
      const state = computeState({ periodA: one.period, distanceA: one.distance });
      for (const name of ['a', 'b']) {
        const star = state.stars[name];
        const [from, to] = state.axis.broken
          ? [
              state.axis.bands.find((b) => b.name === name).from,
              state.axis.bands.find((b) => b.name === name).to,
            ]
          : [state.axis.bright, state.axis.faint];
        for (let i = 0; i <= 200; i++) {
          const m = magnitudeAt(star, (i / 200) * star.period);
          expect(m).toBeGreaterThanOrEqual(from);
          expect(m).toBeLessThanOrEqual(to);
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

describe('state SIM-007: the three places, the new presets and B in Andromeda (owner, 2026-12-06)', () => {
  it('has the presets of the Magellanic Clouds, of Andromeda and of the star V1', () => {
    expect(presetParameters('smc')).toEqual({
      periodA: 10,
      periodB: 10,
      distanceA: 1000,
      distanceB: 62440,
    });
    expect(presetParameters('andromeda')).toEqual({
      periodA: 10,
      periodB: 10,
      distanceA: 1000,
      distanceB: 765000,
    });
    // V1 of Hubble: the period of 31.4 d of the NASA page cited by the page.
    expect(presetParameters('v1')).toMatchObject({ periodB: 31.4, distanceB: 765000 });
  });

  it('says where each star lies; A stays in the Milky Way', () => {
    expect(at('equal').places).toEqual({ a: 'milkyWay', b: 'milkyWay' });
    expect(at('smc').places.b).toBe('smc');
    expect(at('andromeda').places).toEqual({ a: 'milkyWay', b: 'andromeda' });
    expect(at('v1').places.b).toBe('andromeda');
  });

  it('puts B in a place by the control, and the slider and the control agree', () => {
    const s = session();
    s.setPreset('equal');
    s.setPlace('b', 'andromeda');
    expect(s.getState().distanceB).toBe(765000);
    expect(s.getState().places.b).toBe('andromeda');
    s.setPlace('b', 'smc');
    expect(s.getState().distanceB).toBe(62440);
    s.setPlace('b', 'milkyWay');
    // Back in the Milky Way, B stands at the distance of A.
    expect(s.getState().distanceB).toBe(s.getState().distanceA);
    expect(s.getState().places.b).toBe('milkyWay');
    s.setDistance('b', 700000);
    expect(s.getState().places.b).toBe('andromeda');
    s.setDistance('b', 20000);
    expect(s.getState().places.b).toBe('milkyWay');
    s.setPlace('b', 'milkyWay');
    expect(s.getState().distanceB).toBe(20000);
    expect(() => s.setPlace('b', 'elsewhere')).toThrow(RangeError);
    expect(() => s.setPlace('a', 'smc')).toThrow(RangeError);
  });

  it('computes how many times fainter B in Andromeda is than A', () => {
    const { ratios, stars } = at('andromeda');
    // Same period: the flux falls with the square of the distance, 765 times farther.
    expect(ratios.fainterBy).toBeCloseTo(765 ** 2, 6);
    expect(ratios.fainterBy).toBeCloseTo(1 / ratios.fluxMean, 6);
    expect(stars.b.apparentMean - stars.a.apparentMean).toBeCloseTo(5 * Math.log10(765), 9);
    expect(at('equal').ratios.fainterBy).toBeCloseTo(1, 12);
  });

  // B in Andromeda is some 14 magnitudes fainter than A, and the page says the screen cannot show
  // that range: B stays in view and still pulses.
  it('draws B in Andromeda faint but visible and pulsing, values stated', () => {
    const levels = [];
    for (let i = 0; i < 600; i++) levels.push(at('andromeda', (i / 600) * 10 * DAY).stars.b.level);
    const low = Math.min(...levels);
    const high = Math.max(...levels);
    // Measured: 0.259 faintest and 0.718 brightest; A is at 0.445 to 0.903.
    expect(low).toBeCloseTo(0.26, 2);
    expect(high).toBeCloseTo(0.72, 2);
    expect(low).toBeGreaterThanOrEqual(0.15);
    expect(high - low).toBeGreaterThanOrEqual(0.4);
    // The mean of B on the screen is much below that of A but not off the scale.
    expect(at('andromeda').stars.b.level).toBeLessThan(at('andromeda').stars.a.level);
    expect(at('andromeda').stars.b.level).toBeGreaterThan(0.15);
  });
});
