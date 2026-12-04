import { describe, it, expect } from 'vitest';
import {
  VENUS_DEFAULT_SPEED,
  VENUS_SCRUB_STEPS,
  VENUS_WINDOW,
  computeVenusState,
} from '../../../site/lib/core/models-venus-state.js';
import {
  createSession,
  createSimulationClock,
  frameState,
} from '../../../site/lib/core/models-state.js';
import {
  VENUS_PAIR,
  heliocentricInner,
  ptolemaicInner,
} from '../../../site/lib/physics/venus-phase.js';
import { synodicPeriod } from '../../../site/lib/physics/circular-retrograde.js';
import { DAY } from '../_helpers/orbit.js';

const state = (days, extra = {}) => computeVenusState({ offset: days * DAY, ...extra });
const percent = (list, key) => list?.map((disc) => Math.round(disc[key] * 100));

function setup(options = {}) {
  const clock = createSimulationClock();
  const session = createSession({ clock, ...options });
  return { clock, session, now: () => session.getState() };
}

describe('Venus scene: the window', () => {
  it('lasts one synodic period, from a superior conjunction to the next', () => {
    expect(VENUS_WINDOW).toBe(synodicPeriod(VENUS_PAIR.earth, VENUS_PAIR.planet));
    expect(VENUS_WINDOW / DAY).toBeCloseTo(583.92, 1);
    // One step of the scrub is nearly a day, and the middle step is the inferior conjunction.
    expect(VENUS_SCRUB_STEPS).toBe(584);
    expect(VENUS_DEFAULT_SPEED).toBe(20);
    expect(state(-1).offset).toBe(0);
    expect(state(900).offset).toBe(VENUS_WINDOW);
  });

  it('takes the positions of both models from the model, at one time', () => {
    const s = state(100);
    expect(s.scene).toBe('venus');
    expect(s.days).toBe(100);
    expect(s.helio).toEqual(heliocentricInner(VENUS_PAIR, 100 * DAY));
    expect(s.geo).toEqual(ptolemaicInner(VENUS_PAIR, 100 * DAY));
  });

  it('names the phase of the run', () => {
    expect(state(0).phase).toBe('ready');
    expect(state(100).phase).toBe('cycle');
    expect(state(900).phase).toBe('finished');
  });
});

describe('Venus scene: what each model predicts (SIM-009.14, .16)', () => {
  it('has the same angle from the Sun and the same relative size in both', () => {
    for (let days = 0; days <= 583; days += 7) {
      const s = state(days);
      expect(s.models.geo.size).toBeCloseTo(s.models.helio.size, 9);
      expect(s.models.geo.east).toBe(s.models.helio.east);
      expect(s.separation).toBeGreaterThanOrEqual(0);
      expect(s.separation).toBeLessThan(0.81);
    }
  });

  it('is largest, size one, at the inferior conjunction', () => {
    const s = computeVenusState({ offset: VENUS_WINDOW / 2 });
    expect(s.models.helio.size).toBeCloseTo(1, 12);
    expect(s.models.helio.lit).toBeCloseTo(0, 9);
    expect(s.separation).toBeCloseTo(0, 9);
    expect(state(100).models.helio.east).toBe(true);
    expect(state(500).models.helio.east).toBe(false);
  });

  // The values of the strip approved at STOP 1.
  it('shows the phases over one cycle as nine discs at eighths of it, computed', () => {
    const { strip } = state(0);
    expect(strip.helio.map((d) => Math.round(d.days))).toEqual([
      0, 73, 146, 219, 292, 365, 438, 511, 584,
    ]);
    expect(percent(strip.helio, 'lit')).toEqual([100, 95, 79, 51, 0, 51, 79, 95, 100]);
    expect(percent(strip.geo, 'lit')).toEqual([0, 29, 34, 29, 0, 29, 34, 29, 0]);
    expect(percent(strip.helio, 'size')).toEqual([16, 17, 22, 39, 100, 39, 22, 17, 16]);
    expect(percent(strip.geo, 'size')).toEqual(percent(strip.helio, 'size'));
    const disc = strip.geo[2];
    expect(disc.lit).toBe(computeVenusState({ offset: disc.offset }).models.geo.lit);
    expect(disc.east).toBe(true);
  });

  it('marks the disc of the strip nearest to the present', () => {
    expect(state(0).nearest).toBe(0);
    expect(state(36).nearest).toBe(0);
    expect(state(37).nearest).toBe(1);
    expect(state(292).nearest).toBe(4);
    expect(state(900).nearest).toBe(8);
  });
});

describe('the session with two scenes (SIM-009.12, A7)', () => {
  it('starts with Mars, and the scene switch starts the chosen scene at day 0', () => {
    const { clock, session, now } = setup();
    expect(now().scene).toBe('mars');
    session.setTrace(true);
    session.setShown('geo');
    session.setSpeed(40);
    clock.play();
    clock.advance(1);
    session.setScene('venus');
    expect(now()).toMatchObject({ scene: 'venus', offset: 0, speedDays: 20, phase: 'ready' });
    expect(clock).toMatchObject({ time: 0, state: 'stopped', endTime: VENUS_WINDOW });
    expect(clock.rate).toBe(20 * DAY);
    session.scrub(500 * DAY);
    session.setScene('mars');
    expect(now()).toMatchObject({
      scene: 'mars',
      offset: 0,
      speedDays: 10,
      trace: false,
      shown: 'both',
    });
    expect(clock.endTime).toBe(300 * DAY);
  });

  it('refuses a scene it does not have', () => {
    const { session } = setup();
    expect(() => session.setScene('jupiter')).toThrow(RangeError);
  });

  it('resets from the Venus scene to the Mars scene with everything restored', () => {
    const { clock, session, now } = setup();
    const initial = now();
    session.setScene('venus');
    session.setSpeed(5);
    session.scrub(400 * DAY);
    session.reset();
    expect(now()).toEqual(initial);
    expect(clock.endTime).toBe(300 * DAY);
  });

  it('plays the cycle to its end', () => {
    const { clock, session, now } = setup();
    session.setScene('venus');
    clock.play();
    for (let i = 0; i < 400; i++) session.advance(0.1);
    expect(clock.finished).toBe(true);
    expect(now()).toMatchObject({ offset: VENUS_WINDOW, phase: 'finished' });
  });

  // Reduced-motion steps approved at STOP 1: 221.1, 292.0, 362.8 and 583.9 d.
  it('steps to the greatest angles, the inferior conjunction and the end', () => {
    const { session, now } = setup({ reducedMotion: true });
    session.setScene('venus');
    for (const days of [221.1, 292.0, 362.8, 583.9]) {
      expect(now().canStep).toBe(true);
      session.step();
      expect(now().days).toBeCloseTo(days, 1);
    }
    expect(now().canStep).toBe(false);
    session.step();
    expect(now().days).toBeCloseTo(583.9, 1);
  });

  it('gives a video frame of either scene from its parameters alone', () => {
    expect(frameState({ scene: 'venus', offset: 10 * DAY }, 120, 60)).toEqual(state(50));
    expect(frameState({ scene: 'venus', offset: 0, speedDays: 5 }, 60, 60)).toEqual(
      state(5, { speedDays: 5 }),
    );
    expect(frameState({ offset: 0 }, 60, 60).scene).toBe('mars');
  });
});
