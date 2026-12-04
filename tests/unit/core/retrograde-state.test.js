import { describe, it, expect } from 'vitest';
import {
  WINDOW_DAYS,
  SPEEDS,
  DEFAULT_SPEED,
  LINE_STEP_DAYS,
  oppositionList,
  defaultIndex,
  windowOf,
  apparitionOf,
  computeState,
  frameState,
  createSimulationClock,
  createSession,
} from '../../../site/lib/core/retrograde-state.js';
import { geocentricDirection, wrapAngle } from '../../../site/lib/physics/geocentric.js';
import { apparition } from '../../../site/lib/physics/retrograde.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { DAY, at, norm, sub } from '../_helpers/orbit.js';

const SPAN = 200 * DAY;
const DEF = () => defaultIndex();
const state = (extra = {}) => computeState({ index: DEF(), offset: 0, ...extra });
const offsetOf = (time) => time - windowOf(DEF()).start;
const marks = () => apparitionOf(DEF());

function setup(options = {}) {
  const clock = createSimulationClock();
  const session = createSession({ clock, ...options });
  return { clock, session, now: () => session.getState() };
}

describe('state: the list of oppositions and their windows', () => {
  it('lists the 118 computed oppositions with their dates', () => {
    const list = oppositionList();
    expect(list).toHaveLength(118);
    expect(list[0].date).toEqual({ year: 1800, month: 11, day: 9 });
    expect(list.at(-1).date).toEqual({ year: 2050, month: 8, day: 14 });
  });

  it('starts with the opposition of 19 February 2027, the first after 1 January 2027', () => {
    expect(oppositionList()[DEF()]?.date).toEqual({ year: 2027, month: 2, day: 19 });
  });

  it('shows 100 days either side of the date of the opposition, inside the validity', () => {
    expect(WINDOW_DAYS).toBe(100);
    expect(windowOf(DEF())).toEqual({ start: at(2026, 11, 11), end: at(2027, 5, 30) });
    expect(oppositionList().length).toBe(118);
    oppositionList().forEach((_, index) => {
      const { start, end } = windowOf(index);
      expect(end - start).toBe(SPAN);
      expect(start).toBeGreaterThanOrEqual(at(1800, 1, 1));
      expect(end).toBeLessThanOrEqual(at(2051, 1, 1));
    });
  });

  it('takes the stationary points from the model', () => {
    const a = apparition(oppositionList()[DEF()]?.time);
    expect(marks()).toMatchObject({
      opposition: a.opposition,
      firstStation: a.firstStation,
      secondStation: a.secondStation,
      duration: a.duration,
      arc: a.arc,
    });
  });

  it('rejects an index outside the list', () => {
    expect(() => windowOf(-1)).toThrow(RangeError);
    expect(() => computeState({ index: 118, offset: 0 })).toThrow(RangeError);
  });
});

describe('state: every displayed value comes from the model at the time of the state', () => {
  it('date, distance, longitude and the positions', () => {
    const s = state({ offset: offsetOf(at(2027, 2, 19)) });
    const mars = geocentricDirection('mars', s.time);
    expect(s.time).toBe(at(2027, 2, 19));
    expect(s.date).toEqual({ year: 2027, month: 2, day: 19 });
    expect(s.distance).toBe(mars.distance);
    expect(s.longitude).toBe(mars.longitude);
    expect(s.latitude).toBe(mars.latitude);
    expect(s.positions.earth).toEqual(positionAt('earth', s.time));
    expect(s.positions.mars).toEqual(positionAt('mars', s.time));
    expect(norm(sub(s.positions.mars, s.positions.earth))).toBeCloseTo(s.distance, 0);
  });

  it('carries the dates of the opposition and both stationary points', () => {
    expect(state().dates).toEqual({
      opposition: { year: 2027, month: 2, day: 19 },
      firstStation: { year: 2027, month: 1, day: 10 },
      secondStation: { year: 2027, month: 4, day: 1 },
    });
  });

  it('says forwards or backwards, and the phase of the window', () => {
    const { firstStation, secondStation } = marks();
    const cases = [
      [0, 'ready', 'direct'],
      [offsetOf(firstStation) - DAY, 'before', 'direct'],
      [offsetOf(firstStation) + DAY, 'backward', 'retrograde'],
      [offsetOf(secondStation) - DAY, 'backward', 'retrograde'],
      [offsetOf(secondStation) + DAY, 'after', 'direct'],
      [SPAN, 'finished', 'direct'],
    ];
    for (const [offset, phase, motion] of cases) {
      expect(state({ offset }), `offset ${offset}`).toMatchObject({ phase, motion });
    }
  });

  it('says "station" on the whole calendar day of a stationary point, and only then (A14)', () => {
    const { firstStation, secondStation } = marks();
    // The days of the two stationary points of 2027: 10 January and 1 April.
    for (const [day, before, after] of [
      [at(2027, 1, 10), 'direct', 'retrograde'],
      [at(2027, 4, 1), 'retrograde', 'direct'],
    ]) {
      const motion = (time) => state({ offset: offsetOf(time) }).motion;
      expect(motion(day - 60)).toBe(before);
      expect(motion(day)).toBe('station');
      expect(motion(day + DAY - 60)).toBe('station');
      expect(motion(day + DAY)).toBe(after);
    }
    expect(state({ offset: offsetOf(firstStation) }).motion).toBe('station');
    expect(state({ offset: offsetOf(secondStation) }).motion).toBe('station');
    expect(state({ offset: offsetOf(marks().opposition) }).motion).toBe('retrograde');
  });

  it('clamps the offset to the window', () => {
    expect(state({ offset: -DAY }).offset).toBe(0);
    expect(state({ offset: SPAN + DAY }).offset).toBe(SPAN);
  });
});

describe('state: the path and the marking grow with time (A6)', () => {
  it('the track runs from the start of the window to now, through the model', () => {
    expect(state().track).toHaveLength(1);
    const s = state({ offset: 50.5 * DAY });
    expect(s.track[0].time).toBe(windowOf(DEF()).start);
    expect(s.track.at(-1).time).toBe(s.time);
    expect(s.track.length).toBeGreaterThan(50);
    for (let i = 0; i < s.track.length; i++) {
      const p = s.track[i];
      if (i) expect(p.time).toBeGreaterThan(s.track[i - 1].time);
      expect(p.time - (s.track[i - 1]?.time ?? p.time)).toBeLessThanOrEqual(DAY);
      const model = geocentricDirection('mars', p.time);
      expect(Math.abs(wrapAngle(p.longitude - model.longitude))).toBeLessThan(1e-12);
      expect(p.latitude).toBe(model.latitude);
      expect(p.mars).toEqual(positionAt('mars', p.time));
      expect(p.earth).toEqual(positionAt('earth', p.time));
    }
  });

  it('one interval marks the backward motion: from the first stationary point to now', () => {
    const { firstStation, secondStation } = marks();
    expect(state({ offset: offsetOf(firstStation) - DAY }).backward).toBe(null);
    const during = state({ offset: offsetOf(firstStation) + 10 * DAY });
    expect(during.backward?.from).toBe(firstStation);
    expect(during.backward?.to).toBe(during.time);
    const later = state({ offset: SPAN });
    expect(later.backward?.to).toBe(secondStation);
    for (const s of [during, later]) {
      const { from, to, track } = s.backward;
      expect(track[0].time).toBe(from);
      expect(track.at(-1).time).toBe(to);
      expect(track).toEqual(s.track.filter((p) => p.time >= from && p.time <= to));
    }
  });

  it('the longitude falls all along the marked interval and rises outside it', () => {
    const s = state({ offset: SPAN });
    const { from, to } = s.backward;
    for (let i = 1; i < s.track.length; i++) {
      const a = s.track[i - 1];
      const b = s.track[i];
      const marked = a.time >= from && b.time <= to;
      expect(Math.sign(b.longitude - a.longitude), `${b.time}`).toBe(marked ? -1 : 1);
    }
  });

  it('a marker appears when its instant is reached, where the model puts the planets', () => {
    const { firstStation, opposition, secondStation } = marks();
    const kinds = (offset) => state({ offset }).markers.map((m) => m.kind);
    expect(kinds(0)).toEqual([]);
    expect(kinds(offsetOf(firstStation))).toEqual(['station1']);
    expect(kinds(offsetOf(opposition))).toEqual(['station1', 'opposition']);
    expect(kinds(SPAN)).toEqual(['station1', 'opposition', 'station2']);
    const [, middle, last] = state({ offset: SPAN }).markers;
    expect(middle.time).toBe(opposition);
    expect(last.time).toBe(secondStation);
    expect(middle.date).toEqual({ year: 2027, month: 2, day: 19 });
    expect(middle.earth).toEqual(positionAt('earth', opposition));
    expect(middle.mars).toEqual(positionAt('mars', opposition));
    expect(middle.latitude).toBe(geocentricDirection('mars', opposition).latitude);
  });

  it('centres the field on the whole path of the window, whatever the time', () => {
    const whole = state({ offset: SPAN });
    const mid = (values) => (Math.min(...values) + Math.max(...values)) / 2;
    expect(whole.field.longitude).toBeCloseTo(mid(whole.track.map((p) => p.longitude)), 4);
    expect(whole.field.latitude).toBeCloseTo(mid(whole.track.map((p) => p.latitude)), 4);
    expect(state().field).toEqual(whole.field);
  });
});

describe('state: kept lines of sight (SIM-010.6)', () => {
  it('none unless the switch is on', () => {
    expect(state({ offset: SPAN }).sightLines).toEqual([]);
  });

  it('one every 10 days from the start of the window, up to now', () => {
    expect(LINE_STEP_DAYS).toBe(10);
    const s = state({ offset: 35 * DAY, lines: true });
    expect(s.sightLines.map((l) => (l.time - windowOf(DEF()).start) / DAY)).toEqual([
      0, 10, 20, 30,
    ]);
    expect(s.sightLines[2].mars).toEqual(positionAt('mars', s.sightLines[2].time));
    expect(state({ offset: SPAN, lines: true }).sightLines).toHaveLength(21);
  });
});

describe('state: frames (PL-5.2)', () => {
  it('frame n is computed directly from the parameters, at the stated time scale', () => {
    const parameters = { index: DEF(), offset: 20 * DAY, speedDays: 20, lines: true };
    const s = frameState(parameters, 90, 60);
    expect(s.offset).toBeCloseTo(50 * DAY, 6);
    expect(frameState(parameters, 90, 60)).toEqual(s);
    expect(frameState(parameters, 100000, 60).offset).toBe(SPAN);
  });
});

describe('session', () => {
  it('starts ready at 2027, 10 days per second, no kept lines', () => {
    expect(SPEEDS).toEqual([2, 5, 10, 20]);
    expect(DEFAULT_SPEED).toBe(10);
    const { clock, now } = setup();
    expect(clock.state).toBe('stopped');
    expect(clock.rate).toBe(10 * DAY);
    expect(clock.endTime).toBe(SPAN);
    expect(now()).toMatchObject({
      index: DEF(),
      offset: 0,
      phase: 'ready',
      speedDays: 10,
      linesKept: false,
    });
  });

  it('plays, pauses, resumes and finishes at the end of the window', () => {
    const { clock, session, now } = setup();
    clock.play();
    session.advance(1);
    expect(now().offset).toBeCloseTo(10 * DAY, 6);
    clock.pause();
    session.advance(1);
    expect(now().offset).toBeCloseTo(10 * DAY, 6);
    clock.resume();
    session.advance(100);
    expect(now()).toMatchObject({ offset: SPAN, phase: 'finished' });
    expect(clock.finished).toBe(true);
  });

  it('scrubs inside the window only (A3)', () => {
    const { session, now } = setup();
    session.scrub(42 * DAY);
    expect(now().offset).toBe(42 * DAY);
    session.scrub(10 * SPAN);
    expect(now().offset).toBe(SPAN);
  });

  it('another opposition starts its window, stopped, keeping speed and the lines switch', () => {
    const { clock, session, now } = setup();
    session.setSpeed(5);
    session.setLines(true);
    clock.play();
    session.advance(3);
    session.choose(DEF() + 1);
    expect(clock.state).toBe('stopped');
    expect(now()).toMatchObject({ index: DEF() + 1, offset: 0, speedDays: 5, linesKept: true });
    expect(now().sightLines).toHaveLength(1);
    expect(now().dates.opposition).toEqual({ year: 2029, month: 3, day: 25 });
    expect(() => session.choose(500)).toThrow(RangeError);
  });

  it('the speed is one of the stated steps', () => {
    const { clock, session } = setup();
    session.setSpeed(20);
    expect(clock.rate).toBe(20 * DAY);
    expect(() => session.setSpeed(7)).toThrow(RangeError);
  });

  it('reset restores the initial state exactly', () => {
    const { clock, session, now } = setup();
    const initial = now();
    session.choose(3);
    session.setSpeed(2);
    session.setLines(true);
    clock.play();
    session.advance(5);
    session.reset();
    expect(now()).toEqual(initial);
    expect(clock.state).toBe('stopped');
    expect(clock.rate).toBe(10 * DAY);
  });

  it('with reduced motion, steps visit the stationary points, the opposition and the end', () => {
    const { session, now } = setup({ reducedMotion: true });
    expect(now().canStep).toBe(true);
    const { firstStation, opposition, secondStation, window } = {
      ...marks(),
      window: windowOf(DEF()),
    };
    for (const time of [firstStation, opposition, secondStation, window.end]) {
      session.step();
      expect(now().time).toBeCloseTo(time, 3);
    }
    expect(now()).toMatchObject({ phase: 'finished', canStep: false });
    session.step();
    expect(now().offset).toBe(SPAN);
  });

  it('without reduced motion there is no step', () => {
    expect(setup().now().canStep).toBe(false);
  });

  it('tells its subscribers once per change, and no longer after unsubscribing', () => {
    const { clock, session } = setup();
    let calls = 0;
    const stop = session.subscribe(() => calls++);
    session.choose(5);
    expect(calls).toBe(1);
    session.setLines(true);
    expect(calls).toBe(2);
    clock.play();
    expect(calls).toBe(3);
    stop();
    session.reset();
    expect(calls).toBe(3);
  });
});

describe('state: Jupiter and Saturn move with the date (SIM-010.11)', () => {
  it('carries both directions of the model at the time of the state', () => {
    const seen = [0, 37.5 * DAY, SPAN].map((offset) => {
      const s = state({ offset });
      expect(s.others.map((o) => o.name)).toEqual(['jupiter', 'saturn']);
      for (const other of s.others) {
        const model = geocentricDirection(other.name, s.time);
        expect(Math.abs(wrapAngle(other.longitude - model.longitude))).toBeLessThan(1e-12);
        expect(other.latitude).toBe(model.latitude);
        // Continuous near the opposition, so that the chart needs no turn added.
        expect(Math.abs(other.longitude - s.apparition.longitude)).toBeLessThanOrEqual(Math.PI);
      }
      return s.others[0].longitude;
    });
    expect(new Set(seen).size).toBe(3);
  });
});
