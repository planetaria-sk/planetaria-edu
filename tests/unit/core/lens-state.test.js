// SIM-008: the presets, the sweep of the source and the session. Published values were opened on
// 2026-12-04.
import { describe, it, expect } from 'vitest';
import {
  DEFAULT_PRESET,
  MASS_FACTOR_RANGE,
  PRESETS,
  PRESET_IDS,
  SOURCE_RADIUS,
  START_TIME,
  STEP_OFFSETS,
  SWEEP_DURATION,
  SWEEP_HALF,
  computeState,
  createSession,
  createSimulationClock,
  frameState,
  offsetAt,
  timeOfOffset,
} from '../../../site/lib/core/lens-state.js';
import { PARSEC } from '../../../site/lib/physics/constants.js';
import { imageAngles, sourceBrightening } from '../../../site/lib/physics/point-lens.js';

const ARCSEC = Math.PI / 648000;
const MPC = 1e6 * PARSEC;
const close = (value, reference, relative) =>
  expect(Math.abs(value / reference - 1), `${value} against ${reference}`).toBeLessThanOrEqual(
    relative,
  );
const session = (reducedMotion = false) => {
  const clock = createSimulationClock();
  return { clock, session: createSession({ clock, reducedMotion }) };
};

describe('SIM-008.8 the presets', () => {
  it('are a star, a galaxy and a cluster', () => {
    expect(PRESET_IDS).toEqual(['star', 'galaxy', 'cluster']);
    expect(DEFAULT_PRESET).toBe('galaxy');
  });

  // Gaudi, Exoplanetary Microlensing (arXiv:1002.0332), eq. 2: 550 uas for 0.3 solar masses and
  // a relative parallax of 125 uas, which a lens at 4 kpc and a source at 8 kpc have. 1 %: two
  // figures.
  it('gives the star the Einstein radius of a typical microlensing event', () => {
    expect(PRESETS.star.mass).toBe(0.3);
    close(PRESETS.star.dl / (1000 * PARSEC), 4, 1e-12);
    close(PRESETS.star.ds / (1000 * PARSEC), 8, 1e-12);
    close(PRESETS.star.dls / (1000 * PARSEC), 4, 1e-12);
    close(PRESETS.star.einstein / ARCSEC, 550e-6, 0.01);
  });

  // Bettinelli et al. 2016 (arXiv:1605.03938): ring IAC J010127-334319, measured radius
  // 2.16 +- 0.13 arcsec, mass inside it 1.86e12 solar masses. 0.5 %: the mass was derived from
  // this radius, so only the rounding of the two may differ.
  it('gives the galaxy the radius of the ring its mass comes from', () => {
    expect(PRESETS.galaxy).toMatchObject({ mass: 1.86e12, zLens: 0.581, zSource: 1.165 });
    close(PRESETS.galaxy.einstein / ARCSEC, 2.16, 5e-3);
  });

  // Mass of Abell 1689 inside 45 arcsec, 1.91e14 solar masses (Limousin et al. 2007,
  // arXiv:astro-ph/0612165), against the Einstein radius for a source at z = 2 found by an
  // independent analysis, 47.0 +- 1.2 arcsec (Coe et al. 2010, arXiv:1005.0398). 3 %: the
  // published uncertainty of the radius (2.6 %); a cluster is no point mass.
  it('gives the cluster the Einstein radius measured for Abell 1689', () => {
    expect(PRESETS.cluster).toMatchObject({ mass: 1.91e14, zLens: 0.18, zSource: 2 });
    close(PRESETS.cluster.einstein / ARCSEC, 47.0, 0.03);
  });

  it('takes the distances of the far presets from their redshifts', () => {
    close(PRESETS.galaxy.dl / MPC, 951 / 0.7, 2e-3);
    close(PRESETS.galaxy.dls / MPC, 498 / 0.7, 2e-3);
    expect(PRESETS.cluster.dls).not.toBeCloseTo(PRESETS.cluster.ds - PRESETS.cluster.dl, -22);
  });
});

describe('SIM-008.11 the sweep', () => {
  it('carries the source at a steady rate from one side to the other, behind the lens', () => {
    expect(offsetAt(0)).toBe(-SWEEP_HALF);
    expect(offsetAt(SWEEP_DURATION / 2)).toBe(0);
    expect(offsetAt(SWEEP_DURATION)).toBe(SWEEP_HALF);
    expect(offsetAt(7) - offsetAt(6)).toBeCloseTo(offsetAt(15) - offsetAt(14), 12);
    for (const offset of [-2, -1, 0, 0.37, 2])
      expect(offsetAt(timeOfOffset(offset))).toBeCloseTo(offset, 12);
  });

  it('starts one Einstein radius to one side, and runs to the far side', () => {
    const { clock, session: s } = session();
    expect(clock.time).toBe(START_TIME);
    expect(s.getState().offset).toBeCloseTo(-1, 12);
    clock.play();
    s.advance(SWEEP_DURATION);
    expect(clock.finished).toBe(true);
    expect(s.getState().offset).toBe(SWEEP_HALF);
  });

  it('gives frame n the same state every time', () => {
    const a = frameState({ preset: 'cluster', time: 3 }, 90, 30);
    expect(frameState({ preset: 'cluster', time: 3 }, 90, 30)).toEqual(a);
    expect(a.time).toBe(6);
    expect(frameState({}, 0, 60).time).toBe(START_TIME);
  });
});

describe('SIM-008.3 and .7 the state', () => {
  it('has the offset in angle and in Einstein radii of the present mass', () => {
    const state = computeState({ preset: 'galaxy', time: timeOfOffset(1) });
    close(state.beta, PRESETS.galaxy.einstein, 1e-12);
    close(state.thetaE, PRESETS.galaxy.einstein, 1e-12);
    expect(state.u).toBeCloseTo(1, 12);
    const heavy = computeState({ preset: 'galaxy', time: timeOfOffset(1), massFactor: 4 });
    close(heavy.thetaE, 2 * state.thetaE, 1e-12);
    close(heavy.beta, state.beta, 1e-12);
    expect(heavy.u).toBeCloseTo(0.5, 12);
    close(heavy.mass, 4 * 1.86e12, 1e-12);
  });

  it('has the images of the centre of the source from the lens equation', () => {
    const state = computeState({ preset: 'star', time: timeOfOffset(-0.7), massFactor: 0.5 });
    expect(state.images).toEqual(imageAngles(state.beta, state.thetaE));
  });

  it('has the outlines and the brightening of the source, whose size the mass does not change', () => {
    for (const massFactor of [0.25, 1, 4]) {
      const state = computeState({ preset: 'cluster', time: timeOfOffset(0.5), massFactor });
      const source = { beta: 0.5, radius: SOURCE_RADIUS, thetaE: Math.sqrt(massFactor) };
      close(state.brightening, sourceBrightening(source), 1e-12);
      expect(state.thetaRatio).toBeCloseTo(Math.sqrt(massFactor), 12);
      expect(state.outlines.upper.length).toBeGreaterThan(100);
    }
  });

  it('joins the images into a ring with the source behind the lens', () => {
    expect(computeState({ time: timeOfOffset(0) }).outlines.ring).toBe(true);
    expect(computeState({ time: timeOfOffset(0.5) }).outlines.ring).toBe(false);
  });

  it('refuses what it does not know', () => {
    expect(() => computeState({ preset: 'planet' })).toThrow(RangeError);
    expect(() => computeState({ massFactor: 5 })).toThrow(RangeError);
    expect(() => computeState({ massFactor: 0.2 })).toThrow(RangeError);
    expect(MASS_FACTOR_RANGE).toEqual({ min: 0.25, max: 4 });
  });
});

describe('SIM-008 the session', () => {
  it('moves the source where the learner puts it, and stops the sweep', () => {
    const { clock, session: s } = session();
    clock.play();
    s.setOffset(0.25);
    expect(clock.running).toBe(false);
    expect(s.getState().offset).toBeCloseTo(0.25, 12);
    s.setOffset(9);
    expect(s.getState().offset).toBe(SWEEP_HALF);
    s.setOffset(-9);
    expect(s.getState().offset).toBe(-SWEEP_HALF);
    expect(() => s.setOffset(NaN)).toThrow(RangeError);
  });

  it('changes preset and mass, keeping the source and returning to the mass of the preset', () => {
    const { session: s } = session();
    s.setOffset(0.5);
    s.setMass(2);
    s.choose('cluster');
    expect(s.getState()).toMatchObject({ preset: 'cluster', massFactor: 1 });
    expect(s.getState().offset).toBeCloseTo(0.5, 12);
    s.setMass(9);
    expect(s.getState().massFactor).toBe(4);
    expect(() => s.setMass(0)).toThrow(RangeError);
    expect(() => s.choose('planet')).toThrow(RangeError);
  });

  it('steps from far to the ring and back out in reduced motion', () => {
    const { session: s } = session(true);
    expect(STEP_OFFSETS).toEqual([-2, -0.4, 0, 0.4, 2]);
    const seen = [];
    while (s.getState().canStep) {
      s.step();
      seen.push(Number(s.getState().offset.toFixed(6)));
    }
    expect(seen).toEqual([-0.4, 0, 0.4, 2]);
    s.step();
    expect(s.getState().offset).toBe(2);
    s.setOffset(-2);
    s.step();
    expect(s.getState().offset).toBeCloseTo(-0.4, 12);
  });

  it('offers no step without reduced motion', () => {
    const { session: s } = session();
    expect(s.getState().canStep).toBe(false);
    s.step();
    expect(s.getState().offset).toBeCloseTo(-1, 12);
  });

  it('shows or hides the source without the lens, and reset restores everything', () => {
    const { session: s } = session();
    const initial = s.getState();
    expect(initial.undeflected).toBe(true);
    s.setUndeflected(false);
    s.choose('star');
    s.setMass(0.5);
    s.setOffset(1.5);
    expect(s.getState().undeflected).toBe(false);
    s.reset();
    expect(s.getState()).toEqual(initial);
  });

  it('tells its subscribers once of each change, until they leave', () => {
    const { session: s } = session();
    let told = 0;
    const leave = s.subscribe(() => told++);
    s.setOffset(1);
    s.choose('star');
    s.reset();
    expect(told).toBe(3);
    s.choose('galaxy');
    expect(told).toBe(3);
    leave();
    s.setMass(2);
    expect(told).toBe(3);
  });
});
