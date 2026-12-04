import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SPEED,
  MARS_WINDOW_DAYS,
  OPPOSITION_DAY,
  SPEEDS,
  computeState,
  createSimulationClock,
  createSession,
  frameState,
} from '../../../site/lib/core/models-state.js';
import { backwardMotion } from '../../../site/lib/physics/circular-retrograde.js';
import {
  MARS_PAIR,
  geocentricOuter,
  heliocentric,
} from '../../../site/lib/physics/circular-models.js';
import { DAY } from '../_helpers/orbit.js';

const SPAN = 300 * DAY;
const state = (days, extra = {}) => computeState({ offset: days * DAY, ...extra });
const interval = () => {
  const b = backwardMotion(MARS_PAIR);
  return { first: 150 * DAY + b.first, second: 150 * DAY + b.second };
};

function setup(options = {}) {
  const clock = createSimulationClock();
  const session = createSession({ clock, ...options });
  return { clock, session, now: () => session.getState() };
}

describe('Mars scene: the window', () => {
  it('lasts 300 days with the opposition in the middle', () => {
    expect(MARS_WINDOW_DAYS).toBe(300);
    expect(OPPOSITION_DAY).toBe(150);
    const s = state(150);
    expect(s.time).toBe(0);
    expect(s.days).toBe(150);
    expect(s.separation).toBeCloseTo(Math.PI, 9);
    expect(s.directions.helio).toBeCloseTo(0, 12);
    expect(s.directions.geo).toBeCloseTo(0, 12);
  });

  it('holds time inside the window', () => {
    expect(state(-5).offset).toBe(0);
    expect(state(400).offset).toBe(SPAN);
  });

  it('takes the positions of both models from the model, at one time', () => {
    const s = state(100);
    expect(s.helio).toEqual(heliocentric(MARS_PAIR, -50 * DAY));
    expect(s.geo).toEqual(geocentricOuter(MARS_PAIR, -50 * DAY));
  });

  it('keeps the direction of Mars within 45 degrees of that at the opposition', () => {
    const directions = Array.from({ length: 301 }, (_, i) =>
      Object.values(state(i).directions),
    ).flat();
    expect(Math.min(...directions)).toBeLessThan(-0.6);
    expect(Math.max(...directions)).toBeGreaterThan(0.6);
    for (const d of directions) expect(Math.abs(d)).toBeLessThan(Math.PI / 4);
  });
});

// A15: each chart of the sky is computed from the positions of its own model.
describe('Mars scene: the direction of Mars as each model gives it', () => {
  const from = (observer, target) => Math.atan2(target[1] - observer[1], target[0] - observer[0]);

  it('is worked out from the positions of that model, now and at every sample', () => {
    const s = state(200);
    for (const q of [s, ...s.track, ...s.markers]) {
      expect(q.directions.helio).toBeCloseTo(from(q.helio.earth, q.helio.planet), 15);
      expect(q.directions.geo).toBeCloseTo(from([0, 0], q.geo.planet), 15);
    }
  });

  // The check that fails if the two models give different directions (SIM-009.4).
  it('is the same in both models', () => {
    for (let days = 0; days <= 300; days++) {
      const { helio, geo } = state(days).directions;
      expect(geo).toBeCloseTo(helio, 9);
    }
  });
});

describe('Mars scene: one computed backward interval', () => {
  it('is the interval of the model, offset to the window', () => {
    const { first, second } = interval();
    expect(state(0).interval).toEqual({ first, second });
    expect(first / DAY).toBeCloseTo(113.64, 1);
    expect(second / DAY).toBeCloseTo(186.36, 1);
  });

  it('is empty before the first stationary point and grows with time to the second', () => {
    expect(state(100).backward).toBe(null);
    const during = state(150).backward;
    expect(during?.from).toBe(interval().first);
    expect(during?.to).toBe(150 * DAY);
    const after = state(250).backward;
    expect(after?.to).toBe(interval().second);
  });

  it('is a part of the one track that every view draws', () => {
    const s = state(170);
    const part = s.track.filter((q) => q.offset >= interval().first);
    expect(s.backward?.track).toEqual(part);
    expect(s.backward?.track[0].offset).toBe(interval().first);
    expect(s.backward?.track.at(-1)?.offset).toBe(s.offset);
  });

  it('has a track of daily samples and the marked instants, up to the present', () => {
    const s = state(200.5);
    const offsets = s.track.map((q) => q.offset);
    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    expect(offsets[0]).toBe(0);
    expect(offsets.at(-1)).toBe(200.5 * DAY);
    for (const at of [interval().first, 150 * DAY, interval().second]) {
      expect(offsets).toContain(at);
    }
    expect(offsets).toHaveLength(201 + 2 + 1);
    const sample = s.track[10];
    expect(sample.helio).toEqual(heliocentric(MARS_PAIR, sample.offset - 150 * DAY));
    expect(sample.geo).toEqual(geocentricOuter(MARS_PAIR, sample.offset - 150 * DAY));
    expect(state(0).track).toHaveLength(1);
  });

  it('marks the stationary points and the opposition once they are reached', () => {
    expect(state(100).markers).toEqual([]);
    expect(state(130).markers.map((m) => m.kind)).toEqual(['station1']);
    expect(state(150).markers.map((m) => m.kind)).toEqual(['station1', 'opposition']);
    const all = state(300).markers;
    expect(all.map((m) => m.kind)).toEqual(['station1', 'opposition', 'station2']);
    expect(all.map((m) => m.offset)).toEqual([interval().first, 150 * DAY, interval().second]);
    expect(all[1].directions.geo).toBeCloseTo(0, 12);
  });
});

describe('Mars scene: phase and motion', () => {
  it('names the phase', () => {
    expect(state(0).phase).toBe('ready');
    expect(state(50).phase).toBe('before');
    expect(state(150).phase).toBe('backward');
    expect(state(250).phase).toBe('after');
    expect(state(300).phase).toBe('finished');
  });

  // A5: stationary within 0.5 d of a stationary point.
  it('moves forwards, backwards, or is stationary within half a day of a stationary point', () => {
    const { first, second } = interval();
    const motion = (offset) => computeState({ offset }).motion;
    expect(motion(0)).toBe('direct');
    expect(motion(150 * DAY)).toBe('retrograde');
    expect(motion(SPAN)).toBe('direct');
    for (const station of [first, second]) {
      expect(motion(station)).toBe('station');
      expect(motion(station - 0.49 * DAY)).toBe('station');
      expect(motion(station + 0.49 * DAY)).toBe('station');
    }
    expect(motion(first - 0.51 * DAY)).toBe('direct');
    expect(motion(first + 0.51 * DAY)).toBe('retrograde');
    expect(motion(second - 0.51 * DAY)).toBe('retrograde');
    expect(motion(second + 0.51 * DAY)).toBe('direct');
  });
});

describe('Mars scene: what the learner has chosen', () => {
  it('starts with no trace, both models and 10 days per second', () => {
    expect(SPEEDS).toEqual([5, 10, 20, 40]);
    expect(DEFAULT_SPEED).toBe(10);
    expect(state(0)).toMatchObject({
      scene: 'mars',
      trace: false,
      shown: 'both',
      speedDays: 10,
      canStep: false,
    });
  });

  it('refuses a view that does not exist', () => {
    expect(() => state(0, { shown: 'tycho' })).toThrow(RangeError);
  });

  it('can step only with reduced motion and before the end', () => {
    expect(state(0, { reducedMotion: true }).canStep).toBe(true);
    expect(state(300, { reducedMotion: true }).canStep).toBe(false);
  });
});

describe('Mars scene: reproducible frames (PL-5.2)', () => {
  it('computes frame n directly from the parameters', () => {
    const a = frameState({ offset: 20 * DAY }, 90, 30);
    expect(a).toEqual(state(50));
    expect(frameState({ offset: 20 * DAY }, 90, 30)).toEqual(a);
    expect(frameState({ offset: 0, speedDays: 40 }, 30, 30).days).toBeCloseTo(40, 12);
  });
});

describe('session', () => {
  it('runs the clock over the window at the chosen speed', () => {
    const { clock, session, now } = setup();
    expect(now().phase).toBe('ready');
    clock.play();
    session.advance(2);
    expect(now().days).toBeCloseTo(20, 9);
    session.setSpeed(40);
    session.advance(1);
    expect(now().days).toBeCloseTo(60, 9);
    session.advance(100);
    expect(now().phase).toBe('finished');
    expect(clock.finished).toBe(true);
  });

  it('refuses a speed that is not offered', () => {
    expect(() => setup().session.setSpeed(7)).toThrow(RangeError);
  });

  it('scrubs, switches the trace and the view, and tells its listeners once per change', () => {
    const { session, now } = setup();
    let told = 0;
    const stop = session.subscribe(() => (told += 1));
    session.scrub(90 * DAY);
    expect(now().days).toBe(90);
    session.setTrace(true);
    session.setShown('geo');
    expect(now()).toMatchObject({ trace: true, shown: 'geo' });
    expect(told).toBe(3);
    expect(() => session.setShown('tycho')).toThrow(RangeError);
    stop();
    session.setTrace(false);
    expect(told).toBe(3);
  });

  it('steps through the marked instants to the end (reduced motion)', () => {
    const { session, now } = setup({ reducedMotion: true });
    const seen = [];
    while (now().canStep) {
      session.step();
      seen.push(now().offset);
    }
    expect(seen).toEqual([interval().first, 150 * DAY, interval().second, SPAN]);
    session.step();
    expect(now().offset).toBe(SPAN);
  });

  // SIM-009.12 and A7: reset restores everything.
  it('reset restores time, speed, trace and view exactly', () => {
    const { clock, session, now } = setup();
    const initial = now();
    session.setSpeed(40);
    session.setTrace(true);
    session.setShown('helio');
    clock.play();
    session.advance(3);
    session.reset();
    expect(now()).toEqual(initial);
    expect(clock.rate).toBe(10 * DAY);
    expect(clock.state).toBe('stopped');
  });
});
