// SIM-004, Newton's cannon: the presets, the shots on the stage, time and the session.
// Reference values: see tests/unit/physics/horizontal-launch.test.js.
import { describe, it, expect } from 'vitest';
import {
  CIRCULAR_SPEED,
  DEFAULT_PRESET,
  ESCAPE_SPEED,
  FALL_TIME_SCALE,
  LAUNCH_ALTITUDE,
  LAUNCH_RADIUS,
  OPEN_END_ANGLE,
  ORBIT_TIME_SCALE,
  PRESET_IDS,
  computeState,
  createSession,
  fallOf,
  createSimulationClock,
  frameState,
  runOf,
  shotOf,
  speedOf,
} from '../../../site/lib/core/cannon-state.js';
import { launchPath } from '../../../site/lib/physics/horizontal-launch.js';

const GM = 3.98600435507e14;
const R = 6371000;

const KINDS = {
  car: 'impact',
  plane: 'impact',
  mach3: 'impact',
  mach10: 'impact',
  circular: 'circle',
  tenKm: 'ellipse',
  escape: 'parabola',
  thirteenKm: 'hyperbola',
};

describe('SIM-004.2 and .3 the launch', () => {
  it('is 2 km above the mean radius of the Earth', () => {
    expect(LAUNCH_ALTITUDE).toBe(2000);
    expect(LAUNCH_RADIUS).toBe(R + 2000);
  });

  it('has circular speed about 7.91 km/s and escape speed about 11.18 km/s there', () => {
    expect(CIRCULAR_SPEED).toBeCloseTo(Math.sqrt(GM / (R + 2000)), 6);
    expect((CIRCULAR_SPEED / 1000).toFixed(2)).toBe('7.91');
    expect((ESCAPE_SPEED / 1000).toFixed(2)).toBe('11.18');
  });
});

describe('SIM-004.7 the presets', () => {
  it('are eight, in the order of the requirement', () => {
    expect(PRESET_IDS).toEqual([
      'car',
      'plane',
      'mach3',
      'mach10',
      'circular',
      'tenKm',
      'escape',
      'thirteenKm',
    ]);
    expect(DEFAULT_PRESET).toBe('car');
  });

  it('have the speeds of the requirement, the Mach ones from 340.29 m/s', () => {
    expect(speedOf('car')).toBeCloseTo(120 / 3.6, 12);
    expect(speedOf('plane')).toBe(250);
    expect(speedOf('mach3')).toBeCloseTo(1020.87, 10);
    expect(speedOf('mach10')).toBeCloseTo(3402.9, 10);
    expect((speedOf('mach3') * 3.6).toFixed(0)).toBe('3675');
    expect((speedOf('mach10') * 3.6).toFixed(0)).toBe('12250');
    expect(speedOf('circular')).toBe(CIRCULAR_SPEED);
    expect(speedOf('tenKm')).toBe(10000);
    expect(speedOf('escape')).toBe(ESCAPE_SPEED);
    // SIM-004.5: the one speed above the escape speed.
    expect(speedOf('thirteenKm')).toBe(13000);
  });

  it.each(Object.entries(KINDS))('%s gives: %s', (preset, kind) => {
    expect(runOf(preset).path.kind).toBe(kind);
  });

  it('refuses an unknown preset', () => {
    expect(() => speedOf('rocket')).toThrow(RangeError);
    expect(() => computeState({ preset: 'rocket', time: 0 })).toThrow(RangeError);
  });
});

// Chore c8: both distances of a fall come from the model.
describe('SIM-004.8 how far a fall goes', () => {
  it('gives a slow shot its fall over the round Earth and over a flat one', () => {
    const { flat, round } = fallOf('mach10');
    expect(round.time).toBe(runOf('mach10').duration);
    expect(round.distance).toBeCloseTo(runOf('mach10').path.impact.angle * R, 6);
    expect(round.distance / 1000).toBeCloseTo(76.09, 2);
    expect(flat.distance / 1000).toBeCloseTo(68.68, 2);
    expect(flat.time).toBeCloseTo(Math.sqrt((2 * 2000) / (GM / R ** 2)), 9);
  });

  // The car's fall is as long as that of a ball simply dropped.
  it('has the car down after about 20.2 s, as long as a fall from rest', () => {
    const { flat, round } = fallOf('car');
    expect(flat.time.toFixed(1)).toBe('20.2');
    expect(round.time.toFixed(1)).toBe('20.2');
  });

  it('gives none to a shot that does not land', () => {
    for (const preset of ['circular', 'tenKm', 'escape', 'thirteenKm']) {
      expect(fallOf(preset)).toBeNull();
    }
  });
});

describe('SIM-004.12 runs and time scales', () => {
  it('shows falls at 1 s = 5 s and orbits and escape at 1 s = 10 min', () => {
    expect([FALL_TIME_SCALE, ORBIT_TIME_SCALE]).toEqual([5, 600]);
    for (const preset of PRESET_IDS) {
      expect(runOf(preset).timeScale).toBe(KINDS[preset] === 'impact' ? 5 : 600);
    }
  });

  it('ends a fall at the impact, an orbit after one revolution, the escape at 115 degrees', () => {
    for (const preset of PRESET_IDS) {
      const { path, duration, endAngle } = runOf(preset);
      if (path.kind === 'impact') {
        expect(duration).toBe(path.impact.time);
        expect(endAngle).toBe(path.impact.angle);
      } else if (path.period) {
        expect(duration).toBe(path.period);
        expect(endAngle).toBeCloseTo(2 * Math.PI, 12);
      } else if (path.kind === 'parabola') {
        expect(endAngle).toBe(OPEN_END_ANGLE);
        expect(computeState({ preset, time: duration }).ball.angle).toBeCloseTo(OPEN_END_ANGLE, 9);
      }
    }
    expect(OPEN_END_ANGLE).toBeCloseTo((23 * Math.PI) / 36, 12);
  });

  // A faster path is far out sooner: its run ends where it is as far from the centre as the
  // escape path at the end of its own, so that the picture need not shrink for it.
  it('ends a hyperbola as far out as the escape path ends', () => {
    const k = (13000 ** 2 * (R + 2000)) / GM;
    const far = 2 / (1 + Math.cos((23 * Math.PI) / 36));
    const { path, endAngle, duration, points } = runOf('thirteenKm');
    expect(path.eccentricity).toBeCloseTo(k - 1, 9);
    expect(endAngle).toBeCloseTo(Math.acos((k / far - 1) / (k - 1)), 9);
    expect((endAngle * 180) / Math.PI).toBeCloseTo(97.42, 1);
    expect(points.at(-1).radius / (R + 2000)).toBeCloseTo(far, 9);
    expect(computeState({ preset: 'thirteenKm', time: duration }).ball.angle).toBeCloseTo(
      endAngle,
      9,
    );
    expect(duration).toBeLessThan(runOf('escape').duration);
  });

  // Every run takes a few seconds: none is over at once and none asks for a minute.
  it('takes between 3 and 40 seconds of real time', () => {
    for (const preset of PRESET_IDS) {
      const { duration, timeScale } = runOf(preset);
      expect(duration / timeScale, preset).toBeGreaterThan(3);
      expect(duration / timeScale, preset).toBeLessThan(40);
    }
  });
});

describe('SIM-004.4 the shot on the stage', () => {
  it('traces the path as far as the ball has flown, the ball at its end', () => {
    const state = computeState({ preset: 'tenKm', time: 5000 });
    const [shot] = state.shots;
    expect(shot).toMatchObject({ preset: 'tenKm', current: true, kind: 'ellipse' });
    expect(shot.trail[0]).toEqual({ angle: 0, radius: LAUNCH_RADIUS });
    const end = shot.trail.at(-1);
    expect(end.angle).toBe(state.ball.angle);
    expect(end.radius).toBeCloseTo(state.ball.radius, 3);
    expect(shot.points.at(-1).angle).toBeCloseTo(2 * Math.PI, 9);
    expect(shot.points.length).toBeGreaterThan(200);
  });

  it('has no trail before the launch and the whole path at the end', () => {
    expect(computeState({ preset: 'mach10', time: 0 }).shots[0].trail).toHaveLength(1);
    const done = computeState({ preset: 'mach10', time: runOf('mach10').duration });
    expect(done.shots[0].trail).toEqual(done.shots[0].points);
    expect(done).toMatchObject({ finished: true, launched: true });
  });

  it('never goes below the ground', () => {
    for (const preset of PRESET_IDS) {
      for (const point of computeState({ preset, time: 0 }).shots[0].points) {
        expect(point.radius).toBeGreaterThanOrEqual(R - 1e-3);
      }
    }
  });

  it('continues an open path beyond the end of the run, and no other', () => {
    for (const preset of PRESET_IDS) {
      const shot = computeState({ preset, time: 0 }).shots[0];
      if (!['parabola', 'hyperbola'].includes(shot.kind)) {
        expect(shot.beyond, preset).toBeNull();
        continue;
      }
      expect(shot.beyond[0].angle).toBeCloseTo(shot.endAngle, 12);
      expect(shot.beyond.at(-1).angle).toBeGreaterThan(shot.endAngle + 0.2);
    }
  });

  // SIM-004.5: the model covers every speed, not only that of the preset.
  it('takes any hyperbola', () => {
    const shot = shotOf(
      launchPath({ radius: LAUNCH_RADIUS, speed: 12000, mu: GM, surfaceRadius: R }),
    );
    expect(shot.kind).toBe('hyperbola');
    expect(shot.endAngle).toBeLessThan(OPEN_END_ANGLE);
    expect(shot.beyond.at(-1).radius).toBeGreaterThan(shot.points.at(-1).radius);
    const fast = shotOf(
      launchPath({ radius: LAUNCH_RADIUS, speed: 20000, mu: GM, surfaceRadius: R }),
    );
    // Its limit lies below 120 degrees: the run ends short of it.
    expect(fast.endAngle).toBeLessThan(Math.acos(-1 / ((20000 / CIRCULAR_SPEED) ** 2 - 1)));
    expect(fast.beyond.at(-1).angle).toBeGreaterThan(fast.endAngle);
  });
});

describe('SIM-004.11 shots that stay', () => {
  it('lists the fired shots and the current one in the order of the presets', () => {
    const state = computeState({ preset: 'plane', time: 0, fired: ['escape', 'car'] });
    expect(state.shots.map((s) => [s.preset, s.current])).toEqual([
      ['car', false],
      ['plane', true],
      ['escape', false],
    ]);
    expect(state.shots[0].trail).toEqual(state.shots[0].points);
    expect(state.fired).toEqual(['car', 'escape']);
  });

  it('lists a fired current shot once', () => {
    const state = computeState({ preset: 'car', time: 3, fired: ['car'] });
    expect(state.shots).toHaveLength(1);
  });
});

describe('SIM-004.12 frames', () => {
  it('computes frame n from the parameters alone', () => {
    expect(frameState({ preset: 'circular' }, 120, 60)).toEqual(
      computeState({ preset: 'circular', time: 1200 }),
    );
    expect(frameState({ preset: 'car', time: 10 }, 60, 60).time).toBe(15);
    expect(frameState({ preset: 'car', fired: ['tenKm'] }, 100000, 60)).toMatchObject({
      finished: true,
      fired: ['car', 'tenKm'],
    });
    expect(frameState({}, 0, 60)).toMatchObject({ preset: 'car', time: 0, fired: [] });
  });
});

describe('SIM-004.11 and .12 the session', () => {
  const open = (options = {}) => {
    const clock = createSimulationClock();
    const session = createSession({ clock, ...options });
    let told = 0;
    session.subscribe(() => (told += 1));
    return { clock, session, told: () => told };
  };

  it('starts stopped with the car, nothing fired', () => {
    const { clock, session } = open();
    expect(clock).toMatchObject({ time: 0, state: 'stopped', rate: 5 });
    expect(clock.endTime).toBe(runOf('car').duration);
    expect(session.getState()).toMatchObject({ preset: 'car', fired: [], launched: false });
  });

  it('keeps a shot once it has been fired, and not one that was only chosen', () => {
    const { clock, session } = open();
    session.choose('plane');
    session.choose('tenKm');
    expect(session.getState().fired).toEqual([]);
    clock.play();
    session.advance(1);
    expect(session.getState().fired).toEqual(['tenKm']);
    session.choose('car');
    expect(session.getState().shots.map((s) => s.preset)).toEqual(['car', 'tenKm']);
    expect(clock).toMatchObject({ time: 0, state: 'stopped', rate: 5 });
    expect(clock.endTime).toBe(runOf('car').duration);
  });

  it('keeps a shot reached by dragging through time', () => {
    const { session } = open();
    session.scrub(10);
    session.scrub(0);
    expect(session.getState().fired).toEqual(['car']);
  });

  it('tells of one change once', () => {
    const { session, told } = open();
    session.choose('tenKm');
    expect(told()).toBe(1);
    session.choose('tenKm');
    expect(told()).toBe(1);
    session.scrub(100);
    expect(told()).toBe(2);
    session.clearShots();
    expect(told()).toBe(3);
    session.reset();
    expect(told()).toBe(4);
  });

  it('goes on from the shortest run to the longest and back', () => {
    const { clock, session } = open();
    session.choose('tenKm');
    session.scrub(runOf('tenKm').duration);
    expect(clock.finished).toBe(true);
    session.choose('car');
    expect(clock).toMatchObject({ time: 0, finished: false });
    session.choose('tenKm');
    expect(clock).toMatchObject({ time: 0, finished: false, rate: 600 });
    expect(clock.endTime).toBe(runOf('tenKm').duration);
  });

  it('clears every shot and goes back to the cannon, keeping the speed chosen', () => {
    const { clock, session } = open();
    session.scrub(20);
    session.choose('tenKm');
    session.scrub(900);
    session.clearShots();
    expect(session.getState()).toMatchObject({ preset: 'tenKm', time: 0, fired: [] });
    expect(session.getState().shots).toHaveLength(1);
    expect(clock.state).toBe('stopped');
  });

  it('reset restores the initial state exactly', () => {
    const { clock, session } = open();
    const first = session.getState();
    session.choose('escape');
    clock.play();
    session.advance(2);
    session.reset();
    expect(session.getState()).toEqual(first);
    expect(clock).toMatchObject({ time: 0, state: 'stopped', rate: 5 });
    expect(clock.endTime).toBe(runOf('car').duration);
  });

  it('refuses an unknown preset and changes nothing', () => {
    const { session, told } = open();
    expect(() => session.choose('rocket')).toThrow(RangeError);
    expect(told()).toBe(0);
    expect(session.getState().preset).toBe('car');
  });

  it('with reduced motion steps through the quarters of a run', () => {
    const { clock, session } = open({ reducedMotion: true });
    const { duration } = runOf('car');
    for (const quarter of [1, 2, 3, 4]) {
      expect(session.getState().canStep).toBe(true);
      session.step();
      expect(clock.time).toBeCloseTo((quarter * duration) / 4, 9);
      expect(clock.state).toBe('stopped');
    }
    expect(session.getState()).toMatchObject({ canStep: false, finished: true, fired: ['car'] });
    session.step();
    expect(clock.time).toBe(duration);
  });

  it('offers no step without reduced motion', () => {
    const { clock, session } = open();
    expect(session.getState().canStep).toBe(false);
    session.step();
    expect(clock.time).toBe(0);
  });

  it('stops telling a listener that left', () => {
    const { session } = open();
    let told = 0;
    const leave = session.subscribe(() => (told += 1));
    leave();
    session.scrub(1);
    expect(told).toBe(0);
  });
});
