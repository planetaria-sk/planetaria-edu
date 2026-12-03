import { describe, it, expect } from 'vitest';
import {
  WINDOW_START,
  WINDOW_END,
  DEFAULT_TIME,
  ORBITAL_STEPS,
  DEFAULT_ORBITAL_DAYS,
  WAITING_DAYS,
  DEPARTING_SECONDS,
  STATUSES,
  WINDOW_KINDS,
  planFlight,
  linkBetween,
  relativePhase,
  computeState,
  createSimulationClock,
  createSession,
  frameState,
} from '../../../site/lib/core/transfer-state.js';
import { bestTransfer } from '../../../site/lib/physics/launch-windows.js';
import { propagate } from '../../../site/lib/physics/two-body.js';
import { longitudeAhead, solarElongation } from '../../../site/lib/physics/geometry.js';
import { lightTimeBetween } from '../../../site/lib/physics/light-time.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { DAY, AU, at, norm, sub } from '../_helpers/orbit.js';

const DEFAULT = at(2026, 6, 1);
const OPENS = at(2026, 9, 15);
const CLOSES = at(2026, 12, 7);
const INSIDE = at(2026, 10, 31);
const NEXT_OPENS = at(2028, 10, 14);
const NONE = at(2048, 6, 1);
const END = at(2050, 1, 1);
const DEG = Math.PI / 180;
const RATE = 10 * DAY;

function setup({ time, reducedMotion = false } = {}) {
  const clock = createSimulationClock();
  const session = createSession({ clock, reducedMotion });
  if (time !== undefined) session.scrub(time);
  return { clock, session, state: () => session.getState() };
}

/** Advances the session in 60 fps frames until the predicate holds. */
function runUntil(session, predicate, limit = 5000) {
  let frames = 0;
  while (!predicate() && frames < limit) {
    session.advance(1 / 60);
    frames++;
  }
  expect(predicate()).toBe(true);
  return frames;
}

/** A session with a flight launched inside the 2026 window. */
function inFlight(options = {}) {
  const s = setup({ time: INSIDE, ...options });
  s.session.launch();
  const flight = planFlight(INSIDE);
  return { ...s, flight };
}

describe('transfer state: parameters', () => {
  it('window 2000 to 2050, default date 1 June 2026 (A8)', () => {
    expect(WINDOW_START).toBe(at(2000, 1, 1));
    expect(WINDOW_END).toBe(END);
    expect(DEFAULT_TIME).toBe(DEFAULT);
  });

  it('orbital steps as in SIM-001, waiting at 100 d/s (A7), departing for 2 s', () => {
    expect([...ORBITAL_STEPS]).toEqual([10, 20, 50, 100]);
    expect(DEFAULT_ORBITAL_DAYS).toBe(10);
    expect(WAITING_DAYS).toBe(100);
    expect(DEPARTING_SECONDS).toBe(2);
  });

  it('lists every status and every kind of window row', () => {
    expect([...STATUSES]).toEqual([
      'ready',
      'waiting',
      'departing',
      'flying',
      'disrupted',
      'blocked',
      'arrived',
      'noWindow',
      'ended',
    ]);
    expect([...WINDOW_KINDS]).toEqual(['opensIn', 'closesIn', 'none']);
  });
});

describe('transfer state: the plan of a flight', () => {
  const flight = () => planFlight(INSIDE);

  // A11 reading: departure at 00:00, a whole number of days.
  it('departs from the Earth at 00:00 and meets Mars a whole number of days later', () => {
    const f = flight();
    expect(f.departure).toBe(INSIDE);
    expect(f.days).toBe(Math.round(bestTransfer(INSIDE).duration / DAY));
    expect(f.arrival).toBe(INSIDE + f.days * DAY);
    expect(f.position).toEqual(positionAt('earth', INSIDE));
    const end = propagate({ position: f.position, velocity: f.velocity }, f.days * DAY);
    expect(norm(sub(end.position, positionAt('mars', f.arrival)))).toBeLessThan(100);
  });

  it('knows the phase angle at departure and the interval to the next window', () => {
    const f = flight();
    expect(f.departurePhase).toBe(
      longitudeAhead(positionAt('earth', INSIDE), positionAt('mars', INSIDE)),
    );
    expect(f.departurePhase / DEG).toBeCloseTo(62.7, 0);
    expect(f.interval).toBe((NEXT_OPENS - OPENS) / DAY);
  });

  it('has no interval in the last window', () => {
    expect(planFlight(at(2048, 3, 21)).interval).toBe(null);
  });
});

describe('transfer state: Mars ahead of or behind the Earth, never a negative angle (A20)', () => {
  it.each([
    [0, 'ahead', 0],
    [127.6, 'ahead', 128],
    [180, 'ahead', 180],
    [-0.4, 'behind', 0],
    [-100.6, 'behind', 101],
    [-179.7, 'behind', 180],
  ])('%s deg is %s by %s deg', (angle, side, degrees) => {
    expect(relativePhase(angle * DEG)).toEqual({ side, degrees });
  });

  it('is part of the state, from the same angle that the planets show', () => {
    const s = computeState({ time: at(2027, 9, 7) });
    expect(s.phaseAngle).toBeLessThan(0);
    expect(s.marsRelative).toEqual(relativePhase(s.phaseAngle));
    expect(s.marsRelative).toEqual({ side: 'behind', degrees: 101 });
  });
});

describe('transfer state: a pure function of parameters and time', () => {
  it('same input gives deeply equal state', () => {
    const input = { time: DEFAULT };
    expect(computeState(input)).toEqual(computeState({ ...input }));
    expect(computeState(input).status).toBe('ready');
  });

  it('before a launch: planets, date and phase angle, and no ship', () => {
    const s = computeState({ time: DEFAULT });
    expect(s.date).toEqual({ year: 2026, month: 6, day: 1 });
    expect(s.positions.earth).toEqual(positionAt('earth', DEFAULT));
    expect(s.positions.ship).toBe(null);
    expect(s.phaseAngle / DEG).toBeCloseTo(127.6, 0);
    expect(s.marsRelative).toEqual({ side: 'ahead', degrees: 128 });
    expect(s).toMatchObject({
      phase: 'idle',
      elapsed: null,
      total: null,
      distance: null,
      oneWay: null,
      roundTrip: null,
      link: null,
      departurePhase: null,
      interval: null,
      canLaunch: true,
      canCancel: false,
      canStep: false,
      finished: false,
      scale: 'orbital',
      orbitalDays: 10,
    });
  });

  it.each([
    ['at the default date', DEFAULT, 'opensIn', 106],
    ['the day before opening', OPENS - DAY, 'opensIn', 1],
    ['half a day before opening', OPENS - DAY / 2, 'opensIn', 1],
    ['on the opening date', OPENS, 'closesIn', 84],
    ['on the closing date', CLOSES, 'closesIn', 1],
    ['the day after closing', CLOSES + DAY, 'opensIn', (NEXT_OPENS - CLOSES) / DAY - 1],
    ['after the last window', NONE, 'none', null],
  ])('window row %s', (_name, time, kind, days) => {
    expect(computeState({ time }).window).toEqual({ kind, days });
  });

  it('says that there is no window left, and refuses to launch', () => {
    expect(computeState({ time: NONE })).toMatchObject({ status: 'noWindow', canLaunch: false });
  });

  it('at the end of the date range', () => {
    expect(computeState({ time: END })).toMatchObject({
      status: 'ended',
      finished: true,
      canLaunch: false,
    });
  });

  it('in flight: ship, distance, delays and times from the same orbit', () => {
    const flight = planFlight(INSIDE);
    const time = INSIDE + 100 * DAY;
    const s = computeState({ time, flight });
    const ship = (t) =>
      propagate({ position: flight.position, velocity: flight.velocity }, t - INSIDE).position;
    const earth = (t) => positionAt('earth', t);
    expect(s.positions.ship).toEqual(ship(time));
    expect(s.distance).toBeCloseTo(norm(sub(ship(time), earth(time))), 3);
    const out = lightTimeBetween({ from: earth, to: ship, departure: time });
    const back = lightTimeBetween({ from: ship, to: earth, departure: out.arrival });
    expect(s.oneWay).toBe(out.duration);
    expect(s.roundTrip).toBe(out.duration + back.duration);
    expect(s).toMatchObject({
      phase: 'flying',
      status: 'flying',
      link: 'clear',
      elapsed: 100 * DAY,
      total: flight.days * DAY,
      departurePhase: flight.departurePhase,
      interval: flight.interval,
      canLaunch: false,
    });
  });

  it('at departure the distance and the delays are zero', () => {
    const s = computeState({ time: INSIDE, flight: planFlight(INSIDE) });
    expect(s).toMatchObject({ phase: 'departing', elapsed: 0 });
    expect(s.distance).toBeCloseTo(0, 0);
    expect(s.oneWay).toBeCloseTo(0, 6);
  });

  it('a signal that arrives after the ship does goes to Mars', () => {
    const flight = planFlight(INSIDE);
    const time = flight.arrival - 60;
    const s = computeState({ time, flight });
    const mars = (t) => positionAt('mars', t);
    const earth = (t) => positionAt('earth', t);
    const toMars = lightTimeBetween({ from: earth, to: mars, departure: time });
    expect(s.oneWay).toBeCloseTo(toMars.duration, 3);
  });

  it('departing lasts 2 s of playing time at the chosen speed', () => {
    const flight = planFlight(INSIDE);
    for (const days of ORBITAL_STEPS) {
      const state = (after) => computeState({ time: INSIDE + after, flight, orbitalDays: days });
      expect(state(2 * days * DAY - 60).status).toBe('departing');
      expect(state(2 * days * DAY).status).toBe('flying');
    }
  });

  it('arrived: the ship is at Mars and a new launch is offered', () => {
    const flight = planFlight(INSIDE);
    const s = computeState({ time: flight.arrival, flight });
    expect(s).toMatchObject({ phase: 'arrived', status: 'arrived', canLaunch: true });
    expect(norm(sub(s.positions.ship, positionAt('mars', flight.arrival)))).toBeLessThan(100);
  });

  // A11: the flight exists while the date is within departure and arrival, inclusive.
  it('has no flight outside its dates, even when one is handed in', () => {
    const flight = planFlight(INSIDE);
    for (const time of [INSIDE - DAY, flight.arrival + DAY]) {
      expect(computeState({ time, flight }).positions.ship).toBe(null);
    }
    expect(computeState({ time: flight.arrival, flight }).positions.ship).toHaveLength(3);
  });
});

// A3: no real flight reaches these states, so the geometry is constructed.
describe('transfer state: the Sun and the Earth to ship path, constructed geometry', () => {
  const time = at(2027, 3, 1);
  const earth = positionAt('earth', time);
  /** A point 1.3 au beyond the Sun, turned by an angle seen from the Earth. */
  const behind = (angle) => {
    const from = earth.map((x) => -x);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const toTarget = [c * from[0] - s * from[1], s * from[0] + c * from[1], from[2]];
    return toTarget.map((x, i) => earth[i] + 2.3 * x);
  };
  /** A flight of 200 days that is at the given place on this date, on a bound orbit. */
  const flightThrough = (place) => {
    const speed = 20000 / AU;
    const velocity = [-speed * place[1], speed * place[0], 0];
    return {
      departure: time - 100 * DAY,
      arrival: time + 100 * DAY,
      days: 200,
      departurePhase: 0,
      interval: null,
      ...propagate({ position: place, velocity }, -100 * DAY),
    };
  };

  it.each([
    [0, 'blocked'],
    [1.5, 'disrupted'],
    [2.5, 'clear'],
  ])('a ship %f deg from the Sun is %s', (deg, link) => {
    const ship = behind(deg * DEG);
    expect(solarElongation(earth, ship) / DEG).toBeCloseTo(deg, 6);
    expect(linkBetween(earth, ship)).toBe(link);
  });

  it('a ship in front of the Sun is disrupted, not blocked; one away from it is clear', () => {
    expect(
      linkBetween(
        earth,
        earth.map((x) => 0.5 * x),
      ),
    ).toBe('disrupted');
    expect(
      linkBetween(
        earth,
        earth.map((x) => 1.5 * x),
      ),
    ).toBe('clear');
  });

  it.each([
    [0, 'blocked'],
    [1.5, 'disrupted'],
  ])('the state of a flight %f deg from the Sun says %s', (deg, status) => {
    const s = computeState({ time, flight: flightThrough(behind(deg * DEG)) });
    expect(s).toMatchObject({ phase: 'flying', status, link: status });
  });
});

describe('session: initial state, speed and reset', () => {
  it('stopped at the default date, no ship', () => {
    const { clock, state } = setup();
    expect(clock).toMatchObject({ time: DEFAULT, state: 'stopped', rate: RATE });
    expect(state()).toMatchObject({ phase: 'idle', status: 'ready', orbitalDays: 10 });
  });

  it('changes the orbital speed and refuses an unknown one', () => {
    const { clock, session, state } = setup();
    session.setOrbitalSpeed(50);
    expect(clock.rate).toBe(50 * DAY);
    expect(state().orbitalDays).toBe(50);
    expect(() => session.setOrbitalSpeed(30)).toThrow(RangeError);
  });

  it('tells its subscribers once for each action', () => {
    const { session } = setup({ time: INSIDE });
    let calls = 0;
    const stop = session.subscribe(() => calls++);
    session.launch();
    expect(calls).toBe(1);
    session.reset();
    expect(calls).toBe(2);
    stop();
    session.reset();
    expect(calls).toBe(2);
  });

  it('reset restores everything', () => {
    const { clock, session, state } = setup();
    const first = state();
    session.setOrbitalSpeed(100);
    session.launch();
    runUntil(session, () => state().phase === 'flying');
    session.reset();
    expect(state()).toEqual(first);
    expect(clock).toMatchObject({ time: DEFAULT, state: 'stopped', rate: RATE });
  });
});

describe('session: waiting for a window', () => {
  const waiting = (options) => {
    const s = setup(options);
    s.session.launch();
    return s;
  };

  it('runs time forward at 100 d/s', () => {
    const { clock, state, session } = waiting();
    expect(state()).toMatchObject({
      phase: 'waiting',
      status: 'waiting',
      scale: 'waiting',
      canLaunch: false,
      canCancel: true,
    });
    expect(clock).toMatchObject({ state: 'running', rate: 100 * DAY });
    session.advance(0.5);
    expect(clock.time).toBe(DEFAULT + 50 * DAY);
    expect(state().window).toEqual({ kind: 'opensIn', days: 56 });
  });

  it.each([1 / 60, 0.1])('departs on the opening date exactly (frames of %f s)', (dt) => {
    const { clock, session, state } = waiting();
    let frames = 0;
    while (state().phase === 'waiting' && frames++ < 200) session.advance(dt);
    expect(clock.time).toBe(OPENS);
    expect(clock).toMatchObject({ state: 'running', rate: RATE });
    expect(state()).toMatchObject({ phase: 'departing', scale: 'orbital', elapsed: 0 });
    expect(norm(sub(state().positions.ship, positionAt('earth', OPENS)))).toBeLessThan(1);
  });

  it('departs exactly even when the clock itself is advanced past the opening', () => {
    const { clock, state } = waiting();
    clock.advance(5);
    expect(clock.time).toBe(OPENS);
    expect(state().phase).toBe('departing');
  });

  it('the longest wait plays in about 7.2 s', () => {
    const { session, state } = setup({ time: at(2018, 6, 24) });
    session.launch();
    let seconds = 0;
    while (state().phase === 'waiting' && seconds < 20) {
      session.advance(0.1);
      seconds += 0.1;
    }
    expect(seconds).toBeLessThan(8);
    expect(seconds).toBeGreaterThan(6.5);
  });

  it('can be paused and resumed', () => {
    const { clock, session, state } = waiting();
    session.advance(0.2);
    clock.pause();
    const held = clock.time;
    session.advance(1);
    expect(clock.time).toBe(held);
    expect(state().phase).toBe('waiting');
    clock.resume();
    session.advance(0.1);
    expect(clock.time).toBe(held + 10 * DAY);
  });

  it.each(['stopped', 'running', 'paused'])(
    'cancel keeps the date reached and returns to the %s clock and orbital speed',
    (before) => {
      const s = setup();
      s.session.setOrbitalSpeed(20);
      if (before !== 'stopped') s.clock.play();
      if (before === 'paused') s.clock.pause();
      s.session.launch();
      s.session.advance(0.3);
      s.session.cancel();
      expect(s.clock).toMatchObject({ time: DEFAULT + 30 * DAY, state: before, rate: 20 * DAY });
      expect(s.state()).toMatchObject({ phase: 'idle', canLaunch: true, canCancel: false });
    },
  );

  it('scrubbing cancels the wait', () => {
    const { clock, session, state } = waiting();
    session.scrub(at(2027, 5, 5));
    expect(clock).toMatchObject({ time: at(2027, 5, 5), state: 'stopped', rate: RATE });
    expect(state().phase).toBe('idle');
  });

  it('reset cancels the wait', () => {
    const { session, state } = waiting();
    session.reset();
    session.advance(5);
    expect(state()).toMatchObject({ phase: 'idle', time: DEFAULT });
  });

  it('a speed chosen during the wait applies after it', () => {
    const { clock, session } = waiting();
    session.setOrbitalSpeed(50);
    expect(clock.rate).toBe(100 * DAY);
    runUntil(session, () => session.getState().phase !== 'waiting');
    expect(clock.rate).toBe(50 * DAY);
  });

  it('cannot be started twice, and cancel does nothing without one', () => {
    const { session, state } = waiting();
    expect(session.launch()).toBe(false);
    session.cancel();
    const idle = state();
    session.cancel();
    expect(state()).toEqual(idle);
  });
});

describe('session: launch inside a window and the life of a flight', () => {
  it('departs at once on the date shown, and the clock runs', () => {
    const s = setup({ time: INSIDE + 0.4 * DAY });
    expect(s.session.launch()).toBe(true);
    expect(s.clock).toMatchObject({ time: INSIDE, state: 'running', rate: RATE });
    expect(s.state()).toMatchObject({ phase: 'departing', elapsed: 0, canLaunch: false });
  });

  it.each([...ORBITAL_STEPS])('stops exactly at arrival at %i d/s', (days) => {
    const { clock, session, state, flight } = inFlight();
    session.setOrbitalSpeed(days);
    runUntil(session, () => state().phase === 'arrived');
    expect(clock).toMatchObject({ time: flight.arrival, state: 'paused' });
    session.advance(1);
    expect(clock.time).toBe(flight.arrival);
  });

  it('playing on from arrival removes the flight for good', () => {
    const { clock, session, state, flight } = inFlight();
    runUntil(session, () => state().phase === 'arrived');
    clock.resume();
    session.advance(0.1);
    expect(clock.time).toBe(flight.arrival + DAY);
    expect(state()).toMatchObject({ phase: 'idle', elapsed: null });
    expect(state().positions.ship).toBe(null);
    session.scrub(flight.departure + 50 * DAY);
    expect(state().positions.ship).toBe(null);
  });

  it('scrubbing inside the flight dates moves along it, both ways and to both ends', () => {
    const { session, state, flight } = inFlight();
    for (const time of [flight.departure + 200 * DAY, flight.departure, flight.arrival]) {
      session.scrub(time);
      expect(state().elapsed).toBe(time - flight.departure);
    }
    expect(state().phase).toBe('arrived');
    session.scrub(flight.departure + 10 * DAY);
    expect(state().phase).toBe('departing');
  });

  it('scrubbing keeps the playback state', () => {
    const { clock, session, flight } = inFlight();
    session.scrub(flight.departure + 100 * DAY);
    expect(clock.state).toBe('running');
    clock.pause();
    session.scrub(flight.departure + 120 * DAY);
    expect(clock.state).toBe('paused');
  });

  it.each([-1, 1])('scrubbing one day outside (%i) removes the flight for good', (side) => {
    const { session, state, flight } = inFlight();
    session.scrub(side < 0 ? flight.departure - DAY : flight.arrival + DAY);
    expect(state().positions.ship).toBe(null);
    session.scrub(flight.departure + 50 * DAY);
    expect(state()).toMatchObject({ phase: 'idle', elapsed: null });
  });

  it('a clock moved outside the flight dates also removes it', () => {
    const { clock, state, flight } = inFlight();
    clock.seek(flight.arrival + 5 * DAY);
    clock.seek(flight.departure + 5 * DAY);
    expect(state().phase).toBe('idle');
  });

  it('refuses a second launch in flight, and starts a new one after arrival', () => {
    const { session, state, flight } = inFlight();
    expect(session.launch()).toBe(false);
    session.scrub(flight.arrival);
    expect(session.launch()).toBe(true);
    expect(state()).toMatchObject({ phase: 'waiting', elapsed: null });
    expect(state().positions.ship).toBe(null);
  });

  it('refuses to launch with no window left and at the end of the range', () => {
    for (const time of [NONE, END]) {
      const { session, state } = setup({ time });
      expect(session.launch()).toBe(false);
      expect(state().phase).toBe('idle');
    }
  });
});

describe('session: reduced motion', () => {
  const reduced = (time) => {
    const s = setup({ time, reducedMotion: true });
    s.session.launch();
    return s;
  };

  it('a launch outside a window starts no motion', () => {
    const { clock, state } = reduced(DEFAULT);
    expect(clock.state).toBe('paused');
    expect(clock.time).toBe(DEFAULT);
    expect(state()).toMatchObject({ phase: 'waiting', canStep: true });
  });

  it('steps through the wait in quarters and departs on the opening date', () => {
    const { clock, session, state } = reduced(DEFAULT);
    for (const k of [1, 2, 3]) {
      session.step();
      expect(clock.time).toBeCloseTo(DEFAULT + (k / 4) * (OPENS - DEFAULT), 3);
    }
    session.step();
    expect(clock).toMatchObject({ time: OPENS, state: 'paused', rate: RATE });
    expect(state()).toMatchObject({ phase: 'departing', canStep: true });
  });

  it('steps through the flight in quarters and ends exactly at arrival', () => {
    const { clock, session, state } = reduced(INSIDE);
    const flight = planFlight(INSIDE);
    expect(clock.state).toBe('paused');
    for (const k of [1, 2, 3, 4]) {
      session.step();
      expect(clock.time).toBeCloseTo(
        flight.departure + (k / 4) * (flight.arrival - flight.departure),
        3,
      );
    }
    expect(state()).toMatchObject({ phase: 'arrived', canStep: false });
    const done = state();
    session.step();
    expect(state()).toEqual(done);
  });

  it('offers no step without the preference, or with nothing to step', () => {
    expect(inFlight().state().canStep).toBe(false);
    expect(setup({ reducedMotion: true }).state().canStep).toBe(false);
  });
});

describe('frames: computed directly from the parameters', () => {
  const frame = (parameters, n) => frameState(parameters, n, 60);

  it('without a launch the orbits run at the chosen speed, to the end of the range', () => {
    expect(frame({ time: DEFAULT }, 120).time).toBe(DEFAULT + 20 * DAY);
    expect(frame({ time: DEFAULT, orbitalDays: 100 }, 60).time).toBe(DEFAULT + 100 * DAY);
    expect(frame({ time: END - DAY }, 600).time).toBe(END);
  });

  it('a waiting frame', () => {
    const s = frame({ time: DEFAULT, launch: true }, 30);
    expect(s).toMatchObject({ phase: 'waiting', time: DEFAULT + 50 * DAY });
  });

  it('an in-flight frame after the wait', () => {
    const s = frame({ time: DEFAULT, launch: true }, 600);
    const waited = (OPENS - DEFAULT) / (100 * DAY);
    expect(s.phase).toBe('flying');
    expect(s.time).toBeCloseTo(OPENS + (10 - waited) * RATE, 3);
  });

  it('an arrived frame stays at arrival', () => {
    const flight = planFlight(INSIDE);
    const s = frame({ time: INSIDE, launch: true }, 6000);
    expect(s).toMatchObject({ phase: 'arrived', time: flight.arrival });
    expect(frame({ time: INSIDE, launch: true }, 7000)).toEqual(s);
  });

  it('matches the live session', () => {
    const { session, state } = setup();
    session.launch();
    for (let i = 0; i < 6; i++) session.advance(0.1);
    expect(state().time).toBeCloseTo(frame({ time: DEFAULT, launch: true }, 36).time, 3);
    expect(state().phase).toBe('waiting');
  });

  it('a launch that is not possible is ignored; an unknown speed is rejected', () => {
    expect(frame({ time: NONE, launch: true }, 60)).toMatchObject({ phase: 'idle' });
    expect(() => frame({ time: DEFAULT, orbitalDays: 15 }, 1)).toThrow(RangeError);
  });
});
