// SIM-022: the state of the page of the ladder, its session and its worked examples. The examples
// are held to the models of the other pages: a value that differs from what that model returns is
// a failure (acceptance criterion "the examples come from the other pages' models").
import { describe, it, expect } from 'vitest';
import {
  DEFAULTS,
  KEY_STEP,
  SNAP,
  STEPS,
  computeState,
  createSession,
  examples,
  frameState,
} from '../../../site/lib/core/ladder-state.js';
import {
  AXIS,
  COSMOLOGY,
  H0_EARLY,
  H0_LADDER,
  OBJECTS,
  PEAK_MAGNITUDE,
  RUNG_IDS,
  UNCERTAINTY,
} from '../../../site/lib/physics/ladder-data.js';
import { COMA_SUPERNOVAE } from '../../../site/lib/physics/ladder-data.js';
import {
  computeState as cepheidState,
  presetParameters,
} from '../../../site/lib/core/cepheid-state.js';
import { computeState as parallaxState } from '../../../site/lib/core/parallax-state.js';
import { comovingDistance } from '../../../site/lib/physics/flat-cosmology.js';
import { distanceOfParallax, parallaxAngle } from '../../../site/lib/physics/parallax.js';
import { STARS } from '../../../site/lib/physics/parallax-data.js';
import {
  LIGHT_YEAR,
  PARSEC,
  SECONDS_PER_DAY,
  SPEED_OF_LIGHT,
} from '../../../site/lib/physics/constants.js';

const MPC = 1e6 * PARSEC;
const dist = (id) => OBJECTS.find((o) => o.id === id).distance;

describe('SIM-022 the state at the start', () => {
  it('opens on the Andromeda galaxy and the Cepheids, as the page on Cepheids does', () => {
    expect(DEFAULTS).toMatchObject({ object: 'andromeda', rung: 'cepheids' });
    const s = computeState({});
    expect(s.objectId).toBe('andromeda');
    expect(s.rung).toBe('cepheids');
    expect(s.distance).toBe(dist('andromeda'));
    expect(s.position).toBeCloseTo(Math.log10(dist('andromeda')), 12);
    // The distance is that of the Cepheid page's preset for Andromeda.
    expect(s.distance).toBe(presetParameters('andromeda').distanceB * PARSEC);
  });

  it('starts every slider at the published or example uncertainty', () => {
    const s = computeState({});
    expect(s.sigmas).toEqual(RUNG_IDS.map((id) => UNCERTAINTY[id].percent));
    expect(s.starts).toEqual(s.sigmas);
  });

  it('says Cepheids alone reach Andromeda, and spells out the chain down to the astronomical unit', () => {
    const s = computeState({});
    expect(s.reaching).toEqual(['cepheids']);
    expect(s.top).toBe('cepheids');
    expect(s.chain).toEqual(['radar', 'parallax', 'cepheids']);
  });
});

describe('SIM-022.4 the distance of an object in four units', () => {
  it('gives parsecs, light years, kilometres and the time light travels', () => {
    const s = computeState({ object: 'andromeda' });
    expect(s.panel.parsecs).toBeCloseTo(765000, 6);
    expect(s.panel.lightYears).toBeCloseTo(s.distance / LIGHT_YEAR, 6);
    // 765 kpc is 2.495 million light years.
    expect(s.panel.lightYears / 1e6).toBeCloseTo(2.495, 3);
    expect(s.panel.kilometres).toBeCloseTo(s.distance / 1000, 3);
    // The light of the Andromeda galaxy has travelled the number of years of its distance in ly.
    expect(s.panel.lightSeconds).toBeCloseTo(s.distance / SPEED_OF_LIGHT, 3);
    expect(s.panel.lightSeconds / (365.25 * SECONDS_PER_DAY)).toBeCloseTo(s.panel.lightYears, 6);
  });

  it('the Moon is 1.28 s away by light; the Sun about 8.3 minutes', () => {
    expect(computeState({ object: 'moon' }).panel.lightSeconds).toBeCloseTo(1.2822, 3);
    expect(computeState({ object: 'sun' }).panel.lightSeconds / 60).toBeCloseTo(8.317, 2);
  });

  it('every object reads from the chain of the highest rung that reaches it', () => {
    const tops = Object.fromEntries(OBJECTS.map((o) => [o.id, computeState({ object: o.id }).top]));
    expect(tops).toEqual({
      moon: 'radar',
      sun: 'radar',
      saturn: 'radar',
      proxima: 'parallax',
      pleiades: 'parallax',
      centre: 'cepheids',
      smc: 'cepheids',
      andromeda: 'cepheids',
      virgo: 'supernovae',
      coma: 'redshift',
      distant: 'redshift',
    });
    // Objects only the lower rungs reach: the chain is short and says so.
    expect(computeState({ object: 'moon' }).chain).toEqual(['radar']);
    expect(computeState({ object: 'proxima' }).chain).toEqual(['radar', 'parallax']);
    expect(computeState({ object: 'distant' }).chain).toEqual(RUNG_IDS);
  });

  it('a free position that no rung reaches has no top and a chain of nothing', () => {
    const s = computeState({ position: AXIS.min });
    expect(s.objectId).toBeNull();
    expect(s.reaching).toEqual([]);
    expect(s.top).toBeNull();
    expect(s.chain).toEqual([]);
    expect(s.uncertainty).toBe(0);
  });

  it('refuses an object it does not know and a rung it does not know', () => {
    expect(() => computeState({ object: 'moonbeam' })).toThrow(RangeError);
    expect(() => computeState({ rung: 'telescope' })).toThrow(RangeError);
  });
});

describe('SIM-022.6 the uncertainty that climbs', () => {
  it('accumulates the five rungs in quadrature, each at its own slider', () => {
    const s = computeState({ sigmas: [3, 4, 12, 0.001, 0.001] });
    expect(s.accumulated.slice(0, 3)).toEqual([3, 5, 13]);
    expect(s.accumulated[3]).toBeCloseTo(Math.hypot(13, 0.001), 12);
    expect(s.accumulated[4]).toBeCloseTo(Math.hypot(13, 0.001, 0.001), 12);
  });

  it('the object takes the accumulated value of its top rung, as a range, in the panel', () => {
    const s = computeState({ object: 'andromeda', sigmas: [3, 4, 12, 20, 20] });
    expect(s.top).toBe('cepheids');
    expect(s.uncertainty).toBe(13);
    expect(s.range.low).toBeCloseTo(dist('andromeda') * 0.87, 3);
    expect(s.range.high).toBeCloseTo(dist('andromeda') * 1.13, 3);
    expect(s.range.share).toBe(0.13);
  });

  it('a higher rung adds to the error of a lower one and the lower never carries the higher', () => {
    const base = computeState({ object: 'coma', sigmas: [1, 1, 1, 1, 1] });
    expect(base.uncertainty).toBeCloseTo(Math.sqrt(5), 12);
    const near = computeState({ object: 'proxima', sigmas: [1, 1, 1, 1, 1] });
    expect(near.uncertainty).toBeCloseTo(Math.sqrt(2), 12);
  });

  it('refuses sliders out of their range or the wrong number of them', () => {
    expect(() => computeState({ sigmas: [1, 1, 1, 1] })).toThrow(RangeError);
    expect(() => computeState({ sigmas: [1, 1, 1, 1, 25] })).toThrow(RangeError);
    expect(() => computeState({ sigmas: [0.0001, 1, 1, 1, 1] })).toThrow(RangeError);
  });
});

describe('SIM-022.8 the rate of expansion and the sliders', () => {
  it('with the starting sliders the range of the ladder rate is that of the accumulated top', () => {
    const s = computeState({});
    const top = Math.sqrt(s.sigmas.reduce((sum, p) => sum + p * p, 0));
    expect(s.rate.share).toBeCloseTo(top / 100, 12);
    expect(s.rate.ladder).toEqual(H0_LADDER);
    expect(s.rate.early).toEqual(H0_EARLY);
    expect(s.rate.low).toBeCloseTo(H0_LADDER.value / (1 + top / 100), 9);
    expect(s.rate.high).toBeCloseTo(H0_LADDER.value / (1 - top / 100), 9);
  });

  it('the distances would all have to be 8.4 per cent greater for the ladder to give the early rate', () => {
    const s = computeState({});
    expect(s.rate.scaleNeeded).toBeCloseTo(73.04 / 67.4, 12);
    expect(s.rate.percentNeeded).toBeCloseTo(8.368, 2);
  });

  it('says whether the range of the learner reaches the early value within its stated error', () => {
    // At 1.9 per cent the range is 71.7 to 74.4: the early rate, 66.9 to 67.9, is outside.
    expect(computeState({}).rate.reachesEarly).toBe(false);
    // At 8 per cent on every rung the range holds 67.4.
    const wide = computeState({ sigmas: [8, 8, 8, 8, 8] });
    expect(wide.rate.low).toBeLessThan(H0_EARLY.value + H0_EARLY.error);
    expect(wide.rate.reachesEarly).toBe(true);
  });
});

describe('SIM-022.5 the worked examples come from the models of the other pages', () => {
  const e = examples();

  it('radar: the round trip to the Moon and the distance back from the time', () => {
    expect(e.radar.object).toBe('moon');
    expect(e.radar.distance).toBe(dist('moon'));
    expect(e.radar.roundTrip).toBeCloseTo((2 * dist('moon')) / SPEED_OF_LIGHT, 12);
    expect(e.radar.found).toBeCloseTo(dist('moon'), 3);
  });

  it('parallax: Proxima, by the functions of the page on parallax', () => {
    const star = STARS[0];
    expect(e.parallax.star).toBe('proxima');
    expect(e.parallax.parallax).toBe(star.parallax);
    expect(e.parallax.error).toBe(star.error);
    expect(e.parallax.distance).toBe(distanceOfParallax(star.parallax));
    expect(parallaxAngle(e.parallax.distance)).toBeCloseTo(star.parallax, 15);
    // The state of that page for the preset gives the same distance.
    // (1 au / tan p against 1 / p in parsecs: they differ by p squared over 3, 5e-12.)
    const there = parallaxState({ preset: 'proxima' }).distance;
    expect(Math.abs(there / e.parallax.distance - 1)).toBeLessThan(1e-9);
  });

  it('Cepheids: the star V1 of Andromeda is what the page on Cepheids computes for its preset', () => {
    const b = cepheidState(presetParameters('v1')).stars.b;
    expect(e.cepheids.periodDays).toBe(b.periodDays);
    expect(e.cepheids.periodDays).toBe(31.4);
    expect(e.cepheids.absolute).toBe(b.absoluteMean);
    expect(e.cepheids.apparent).toBe(b.apparentMean);
    expect(e.cepheids.modulus).toBe(b.modulus);
    expect(e.cepheids.distance).toBe(b.distance * PARSEC);
    expect(e.cepheids.distance).toBe(dist('andromeda'));
    // The distance read back from the two magnitudes is the distance it was made from.
    expect(e.cepheids.found / e.cepheids.distance).toBeCloseTo(1, 12);
  });

  it('supernovae: the standardised brightness of the supernovae of Coma and the peak magnitude', () => {
    expect(COMA_SUPERNOVAE).toEqual({ magnitude: 15.712, error: 0.041 });
    expect(e.supernovae.apparent).toBe(15.712);
    expect(e.supernovae.absolute).toBe(PEAK_MAGNITUDE.value);
    expect(e.supernovae.modulus).toBeCloseTo(15.712 + 19.253, 12);
    // 98.4 Mpc against the published 98.5 +- 2.2 Mpc.
    expect(Math.abs(e.supernovae.distance / MPC - 98.5)).toBeLessThanOrEqual(2.2);
    expect(e.supernovae.published).toBe(dist('coma'));
  });

  it('redshift: v = cz at the edge of the Hubble flow, d = v / H0, against the full distance', () => {
    expect(e.redshift.z).toBe(0.0233);
    expect(e.redshift.speed).toBeCloseTo(0.0233 * SPEED_OF_LIGHT, 6);
    expect(e.redshift.h0).toBe(COSMOLOGY.h0);
    expect(e.redshift.distance).toBeCloseTo(e.redshift.speed / COSMOLOGY.h0, 3);
    expect(e.redshift.full).toBe(comovingDistance(0.0233, COSMOLOGY));
    expect(Math.abs(e.redshift.distance / e.redshift.full - 1)).toBeLessThan(0.01);
  });
});

describe('SIM-022.4 the marker on the axis, the object and the snapping', () => {
  it('a position near an object snaps to it; a free position is a distance of its own', () => {
    const near = computeState({ position: Math.log10(dist('virgo')) + SNAP / 2 });
    expect(near.objectId).toBe('virgo');
    expect(near.distance).toBe(dist('virgo'));
    const free = computeState({ position: 20 });
    expect(free.objectId).toBeNull();
    expect(free.distance).toBeCloseTo(1e20, -5);
    expect(free.panel.parsecs).toBeCloseTo(1e20 / PARSEC, 3);
  });

  it('holds a position inside the axis', () => {
    expect(computeState({ position: 0 }).position).toBe(AXIS.min);
    expect(computeState({ position: 99 }).position).toBe(AXIS.max);
  });

  it('chooses the rung without touching the object, and its example is that of the rung', () => {
    const s = computeState({ object: 'virgo', rung: 'supernovae' });
    expect(s.objectId).toBe('virgo');
    expect(s.rung).toBe('supernovae');
    expect(s.example).toEqual(examples().supernovae);
  });
});

describe('SIM-022 the session', () => {
  it('opens in the start state and reports it', () => {
    const session = createSession({ reducedMotion: false });
    expect(session.getState()).toEqual(computeState({}));
  });

  it('chooses an object, a rung and a slider, and notifies once for each', () => {
    const session = createSession({ reducedMotion: true });
    let calls = 0;
    session.subscribe(() => calls++);
    session.chooseObject('coma');
    expect(session.getState().objectId).toBe('coma');
    session.chooseRung('redshift');
    expect(session.getState().rung).toBe('redshift');
    session.setUncertainty('parallax', 2);
    expect(session.getState().sigmas[1]).toBe(2);
    expect(calls).toBe(3);
  });

  it('refuses an uncertainty out of range, an unknown rung and an unknown object', () => {
    const session = createSession({ reducedMotion: true });
    expect(() => session.setUncertainty('parallax', 50)).toThrow(RangeError);
    expect(() => session.setUncertainty('telescope', 1)).toThrow(RangeError);
    expect(() => session.chooseObject('moonbeam')).toThrow(RangeError);
    expect(() => session.chooseRung('telescope')).toThrow(RangeError);
  });

  it('moves the marker by the keys: a step, a decade, the ends; and snaps to an object', () => {
    const session = createSession({ reducedMotion: true });
    const at = () => session.getState().position;
    const p0 = at();
    session.moveBy(KEY_STEP);
    expect(at()).toBeCloseTo(p0 + KEY_STEP, 12);
    expect(session.getState().objectId).toBeNull();
    session.moveBy(-KEY_STEP);
    expect(session.getState().objectId).toBe('andromeda');
    session.moveBy(1000);
    expect(at()).toBe(AXIS.max);
    session.moveBy(-1000);
    expect(at()).toBe(AXIS.min);
  });

  it('puts the marker where a hand leaves it, and snaps it to an object near that place', () => {
    const session = createSession({ reducedMotion: true });
    session.setPosition(Math.log10(dist('virgo')) + 0.01);
    expect(session.getState().objectId).toBe('virgo');
    session.setPosition(20);
    expect(session.getState().objectId).toBeNull();
    expect(session.getState().position).toBe(20);
  });

  it('reduced motion: the marker is where it was put at once, and nothing is animating', () => {
    const session = createSession({ reducedMotion: true });
    session.chooseObject('moon');
    expect(session.getState().shown).toBe(session.getState().position);
    expect(session.getState().animating).toBe(false);
  });

  it('otherwise the marker glides: it stays near the old place, then arrives and stops', () => {
    const session = createSession({ reducedMotion: false });
    const from = session.getState().position;
    session.chooseObject('moon');
    const s0 = session.getState();
    expect(s0.shown).toBe(from);
    expect(s0.animating).toBe(true);
    session.advance(0.05);
    const s1 = session.getState();
    expect(s1.shown).toBeLessThan(from);
    expect(s1.shown).toBeGreaterThan(s1.position);
    for (let i = 0; i < 100; i++) session.advance(0.1);
    const end = session.getState();
    expect(end.shown).toBe(end.position);
    expect(end.animating).toBe(false);
    // Nothing moves by itself: with nothing to do, time passing changes nothing and tells no one.
    let calls = 0;
    session.subscribe(() => calls++);
    session.advance(1);
    expect(calls).toBe(0);
  });

  it('reset restores the exact start, sliders and rung included', () => {
    const session = createSession({ reducedMotion: true });
    session.chooseObject('coma');
    session.chooseRung('radar');
    session.setUncertainty('radar', 7);
    session.reset();
    expect(session.getState()).toEqual(computeState({}));
  });
});

describe('SIM-022 a frame for video and for the tests', () => {
  it('is a pure function of the parameters, with the marker where it belongs', () => {
    const a = frameState({ object: 'virgo', rung: 'supernovae' });
    expect(a).toEqual(frameState({ object: 'virgo', rung: 'supernovae' }));
    expect(a.shown).toBe(a.position);
    expect(a.animating).toBe(false);
  });
});

describe('SIM-022.12 the three steps', () => {
  it('are the ladder, the rungs and the errors, and the page opens on the first', () => {
    expect(STEPS).toEqual(['ladder', 'rungs', 'errors']);
    expect(DEFAULTS.step).toBe('ladder');
    expect(computeState({}).step).toBe('ladder');
  });

  it('a step changes nothing but the step: object, rung and sliders are kept', () => {
    const session = createSession({ reducedMotion: true });
    session.chooseObject('coma');
    session.chooseRung('radar');
    session.setUncertainty('parallax', 7);
    const before = session.getState();
    let calls = 0;
    session.subscribe(() => calls++);
    for (const step of STEPS) {
      session.chooseStep(step);
      expect(session.getState()).toEqual({ ...before, step });
    }
    expect(calls).toBe(3);
  });

  it('the marker keeps its place across steps', () => {
    const session = createSession({ reducedMotion: true });
    session.setPosition(20.5);
    const place = session.getState().position;
    session.chooseStep('errors');
    session.chooseStep('rungs');
    expect(session.getState().position).toBe(place);
  });

  it('refuses a step it does not know; reset goes back to the first', () => {
    const session = createSession({ reducedMotion: true });
    expect(() => session.chooseStep('quiz')).toThrow(RangeError);
    expect(() => computeState({ step: 'quiz' })).toThrow(RangeError);
    session.chooseStep('errors');
    session.reset();
    expect(session.getState().step).toBe('ladder');
  });

  it('a frame takes the step as a parameter', () => {
    expect(frameState({ object: 'virgo', step: 'errors' }).step).toBe('errors');
  });
});
