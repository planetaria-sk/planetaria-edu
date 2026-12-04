import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SPEED,
  GALILEO_NIGHTS,
  MODERN_DEFAULT,
  MODERN_NIGHTS,
  NIGHT_HOUR,
  NOTEBOOK_ROWS,
  SPEEDS,
  computeState,
  createSession,
  createSimulationClock,
  daysInMonth,
  frameState,
  modernWindow,
} from '../../../site/lib/core/jupiter-state.js';
import { timeOfDate } from '../../../site/lib/core/calendar.js';
import { jupiterSystemAt } from '../../../site/lib/physics/jupiter-moons.js';

const DAY = 86400;
const HOUR = 3600;
const date = (year, month, day) => ({ year, month, day });
const night = (year, month, day) => timeOfDate(year, month, day) + 17 * HOUR;
const days = (rows) => rows.filter(Boolean).map((row) => row.date.day);

const start = (options) => {
  const clock = createSimulationClock();
  return { clock, session: createSession({ clock, ...options }) };
};

describe('core SIM-011: the two parts of the dates', () => {
  it('offers the nights of 7 to 15 January 1610, at 17:00 UT', () => {
    expect(NIGHT_HOUR).toBe(17);
    expect(GALILEO_NIGHTS).toBe(9);
    const { clock, session } = start();
    const s = session.getState();
    expect(s).toMatchObject({ part: 'galileo', date: date(1610, 1, 7), hour: 17, minute: 0 });
    expect(s.time).toBe(night(1610, 1, 7));
    expect(clock.endTime).toBe(8 * DAY);
  });

  it('knows on which of those nights Galileo had clouds', () => {
    const seen = Array.from({ length: GALILEO_NIGHTS }, (_, i) => {
      const s = computeState({ part: 'galileo', offset: i * DAY });
      return [s.date.day, s.record, s.clouded];
    });
    expect(seen.map(([day]) => day)).toEqual([7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(seen.map(([, record]) => record)).toEqual([7, 8, 9, 10, 11, 12, 13, 14, 15]);
    expect(seen.filter(([, , clouded]) => clouded).map(([day]) => day)).toEqual([9, 14]);
  });

  it('opens the second part on a fixed date, never the date of the device', () => {
    expect(MODERN_DEFAULT).toEqual(date(2027, 1, 1));
    const { clock, session } = start();
    session.setPart('modern');
    expect(session.getState()).toMatchObject({
      part: 'modern',
      date: date(2027, 1, 1),
      record: null,
      clouded: false,
    });
    expect(clock.endTime).toBe((MODERN_NIGHTS - 1) * DAY);
    session.setPart('galileo');
    expect(session.getState().date).toEqual(date(1610, 1, 7));
  });

  it('refuses a part it does not have', () => {
    expect(() => start().session.setPart(/** @type {any} */ ('x'))).toThrow(RangeError);
    expect(() => computeState({ part: /** @type {any} */ ('x'), offset: 0 })).toThrow(RangeError);
  });

  it('keeps the 30 nights of a window inside 2000 to 2050', () => {
    expect(MODERN_NIGHTS).toBe(30);
    expect(modernWindow(date(2027, 3, 5))).toEqual({ start: night(2027, 3, 5), night: 0 });
    expect(modernWindow(date(2050, 12, 31))).toEqual({ start: night(2050, 12, 2), night: 29 });
    expect(modernWindow(date(1999, 5, 1))).toEqual({ start: night(2000, 1, 1), night: 0 });
    expect(modernWindow(date(2051, 5, 1))).toEqual({ start: night(2050, 12, 2), night: 29 });
  });

  it('takes a day that a month does not have as its last day', () => {
    expect([daysInMonth(2000, 2), daysInMonth(2027, 2), daysInMonth(2050, 4)]).toEqual([
      29, 28, 30,
    ]);
    const { session } = start();
    session.chooseDate(date(2027, 2, 31));
    expect(session.getState()).toMatchObject({ part: 'modern', date: date(2027, 2, 28) });
    session.chooseDate(date(2050, 12, 31));
    expect(session.getState().date).toEqual(date(2050, 12, 31));
  });
});

describe('core SIM-011: one state for every view', () => {
  it('shows the moons of the model at the shown time', () => {
    const s = computeState({ part: 'galileo', offset: 2.25 * DAY });
    expect(s.time).toBe(night(1610, 1, 9) + 6 * HOUR);
    expect(s.system).toEqual(jupiterSystemAt(s.time));
    expect([s.date, s.hour, s.minute]).toEqual([date(1610, 1, 9), 23, 0]);
  });

  it('carries the date and the hour past midnight', () => {
    const s = computeState({ part: 'galileo', offset: 8.5 * HOUR });
    expect([s.date.day, s.hour, s.minute]).toEqual([8, 1, 30]);
  });

  it('holds the offset inside the window', () => {
    expect(computeState({ part: 'galileo', offset: -5 }).offset).toBe(0);
    expect(computeState({ part: 'galileo', offset: 99 * DAY }).offset).toBe(8 * DAY);
  });
});

describe('core SIM-011: the notebook of nights (SIM-011.5)', () => {
  it('starts with the row of the first night, in nine fixed places', () => {
    const s = start().session.getState();
    expect(NOTEBOOK_ROWS).toBe(9);
    expect(s.notebook).toHaveLength(9);
    expect(days(s.notebook)).toEqual([7]);
    expect(s.notebook[0].current).toBe(true);
    expect(s.notebook.slice(1)).toEqual(Array(8).fill(null));
  });

  it('adds one row for each night reached, computed at 17:00 UT', () => {
    const { session } = start();
    session.nextNight();
    session.nextNight();
    const { notebook } = session.getState();
    expect(days(notebook)).toEqual([7, 8, 9]);
    expect(notebook.slice(0, 3).map((r) => r.current)).toEqual([false, false, true]);
    expect(notebook[1].moons).toEqual(jupiterSystemAt(night(1610, 1, 8)).moons);
  });

  it('adds a row only when the time of the next night is reached', () => {
    const { session } = start();
    session.scrub(DAY - 60);
    expect(days(session.getState().notebook)).toEqual([7]);
    session.scrub(DAY);
    expect(days(session.getState().notebook)).toEqual([7, 8]);
    session.scrub(1.5 * DAY);
    expect(session.getState().notebook[1].moons).toEqual(jupiterSystemAt(night(1610, 1, 8)).moons);
  });

  it('starts anew at a night chosen by date', () => {
    const { session } = start();
    session.chooseDate(date(2027, 3, 5));
    session.nextNight();
    expect(days(session.getState().notebook)).toEqual([5, 6]);
  });

  it('starts anew at a night of 1610 chosen from the list', () => {
    const { clock, session } = start();
    session.chooseNight(6);
    expect(days(session.getState().notebook)).toEqual([13]);
    expect(clock.state).toBe('stopped');
    session.chooseDate(date(2027, 3, 5));
    session.chooseNight(1);
    expect(session.getState()).toMatchObject({ part: 'galileo', date: date(1610, 1, 8) });
    expect(days(session.getState().notebook)).toEqual([8]);
  });

  it('keeps the last nine nights, and starts anew before its first row', () => {
    const { session } = start();
    session.chooseDate(date(2027, 3, 1));
    for (let i = 0; i < 11; i++) session.nextNight();
    expect(days(session.getState().notebook)).toEqual([4, 5, 6, 7, 8, 9, 10, 11, 12]);
    session.previousNight();
    expect(days(session.getState().notebook)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11]);
    session.scrub(0);
    session.nextNight();
    expect(days(session.getState().notebook)).toEqual([1, 2]);
  });
});

describe('core SIM-011: steps and time', () => {
  it('steps one night forward and back, and stops at the ends', () => {
    const { session } = start();
    expect(session.getState()).toMatchObject({ canPrevious: false, canNext: true });
    session.previousNight();
    expect(session.getState().offset).toBe(0);
    session.scrub(8 * DAY);
    expect(session.getState()).toMatchObject({ canPrevious: true, canNext: false });
    session.nextNight();
    expect(session.getState().date.day).toBe(15);
  });

  it('goes back to the time of the present night first', () => {
    const { session } = start();
    session.scrub(2.5 * DAY);
    session.previousNight();
    expect(session.getState().offset).toBe(2 * DAY);
    session.previousNight();
    expect(session.getState().offset).toBe(DAY);
    session.scrub(1.5 * DAY);
    session.nextNight();
    expect(session.getState().offset).toBe(2 * DAY);
  });

  it('runs at the chosen time scale, hours of time in one second', () => {
    expect(SPEEDS).toEqual([2, 6, 12, 24]);
    expect(DEFAULT_SPEED).toBe(6);
    const { clock, session } = start();
    clock.play();
    session.advance(0.5);
    expect(session.getState().offset).toBeCloseTo(3 * HOUR, 6);
    session.setSpeed(24);
    session.advance(0.5);
    expect(session.getState().offset).toBeCloseTo(15 * HOUR, 6);
    expect(() => session.setSpeed(5)).toThrow(RangeError);
  });

  it('moves in whole nights with reduced motion, one night a second', () => {
    const { clock, session } = start({ reducedMotion: true });
    expect(session.getState().stepped).toBe(true);
    clock.play();
    session.advance(0.9);
    expect(session.getState().time).toBe(night(1610, 1, 7));
    session.advance(0.2);
    expect(session.getState().time).toBe(night(1610, 1, 8));
    session.setSpeed(2);
    session.advance(0.5);
    expect(session.getState().time).toBe(night(1610, 1, 8));
  });

  it('steps back from what is shown, with reduced motion (SIM-011.4)', () => {
    const { session } = start({ reducedMotion: true });
    session.scrub(0.5 * DAY);
    expect(session.getState().canPrevious).toBe(false);
    session.scrub(2.5 * DAY);
    expect(session.getState().canPrevious).toBe(true);
    session.previousNight();
    expect(session.getState().date.day).toBe(8);
  });

  it('computes any video frame directly', () => {
    const parameters = { part: /** @type {const} */ ('galileo'), offset: DAY, speedHours: 12 };
    expect(frameState(parameters, 90, 30).offset).toBe(DAY + 36 * HOUR);
    expect(frameState({ part: 'galileo', offset: 0 }, 30, 30).offset).toBe(6 * HOUR);
    expect(frameState({ part: 'modern', offset: 0 }, 0, 30).date).toEqual(date(2027, 1, 1));
    expect(frameState({ part: 'modern', date: date(2030, 6, 20), offset: 0 }, 0, 30).date).toEqual(
      date(2030, 6, 20),
    );
  });

  it('reset restores the start: first part, first night, speed, names off', () => {
    const { clock, session } = start();
    const initial = session.getState();
    session.setPart('modern');
    session.setNames(true);
    session.setSpeed(24);
    session.nextNight();
    clock.play();
    session.reset();
    expect(session.getState()).toEqual(initial);
    expect(initial).toMatchObject({ names: false, speedHours: 6 });
    expect([clock.time, clock.state, clock.rate]).toEqual([0, 'stopped', 6 * HOUR]);
  });

  it('tells its listeners once for each change', () => {
    const { clock, session } = start();
    let calls = 0;
    const off = session.subscribe(() => calls++);
    session.setPart('modern');
    session.setNames(true);
    clock.play();
    expect(calls).toBe(3);
    off();
    session.reset();
    expect(calls).toBe(3);
  });
});
