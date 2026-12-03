import { describe, it, expect } from 'vitest';
import {
  WINDOW_START,
  WINDOW_END,
  DEFAULT_TIME,
  ORBITAL_RATE,
  ORBITAL_STEPS,
  DEFAULT_ORBITAL_DAYS,
  SIGNAL_PLAY_SECONDS,
  REPLY_HOLD_SECONDS,
  computeState,
  createSimulationClock,
  createSession,
  frameState,
  signalRate,
  extremes,
} from '../../../site/lib/core/earth-mars-state.js';
import { elongationAt, distanceAt, isPathBlocked } from '../../../site/lib/physics/geometry.js';
import { roundTrip, analyticDelay } from '../../../site/lib/physics/light-time.js';
import { DAY, at } from '../_helpers/orbit.js';

const CLEAR = at(2027, 1, 1);
const DISRUPTED = at(2019, 9, 2); // 1.09 deg: disrupted, not blocked
const BLOCKED = at(2023, 11, 18); // 0.13 deg: inside the solar disc
const DEG = Math.PI / 180;

function setup({ time, reducedMotion = false } = {}) {
  const clock = createSimulationClock();
  const session = createSession({ clock, reducedMotion });
  if (time !== undefined) session.scrub(time);
  return { clock, session, state: () => session.getState() };
}

/** Advances in 60 fps frames until the predicate holds; returns the number of frames. */
function runUntil(clock, predicate, limit = 2000) {
  let frames = 0;
  while (!predicate() && frames < limit) {
    clock.advance(1 / 60);
    frames++;
  }
  expect(predicate()).toBe(true);
  return frames;
}

describe('state: parameters', () => {
  it('window 2000-01-01 to 2050-01-01, default 2027-01-01, 10 days per second', () => {
    expect(WINDOW_START).toBe(at(2000, 1, 1));
    expect(WINDOW_END).toBe(at(2050, 1, 1));
    expect(DEFAULT_TIME).toBe(CLEAR);
    expect(ORBITAL_RATE).toBe(10 * DAY);
    expect(SIGNAL_PLAY_SECONDS).toBe(2);
    expect(REPLY_HOLD_SECONDS).toBe(2);
  });

  it('derives the signal scale from the longest light time of the model (about 667.5 s/s)', () => {
    expect(signalRate()).toBe(extremes().longestLightTime.value / SIGNAL_PLAY_SECONDS);
    expect(signalRate()).toBeGreaterThan(667);
    expect(signalRate()).toBeLessThan(668);
  });
});

describe('state: a pure function of parameters and time', () => {
  it('same input gives deeply equal state', () => {
    const input = { time: CLEAR, sunEffects: true };
    expect(computeState(input)).toEqual(computeState({ ...input }));
  });

  it('shows the model values for the date', () => {
    const s = computeState({ time: CLEAR, sunEffects: true });
    expect(s.date).toEqual({ year: 2027, month: 1, day: 1 });
    expect(s.distance).toBe(distanceAt(CLEAR));
    expect(s.oneWay).toBe(roundTrip(CLEAR).outbound.duration);
    expect(s.roundTrip).toBe(roundTrip(CLEAR).total);
    expect(s).toMatchObject({ status: 'ready', link: 'clear', canSend: true, note: null });
  });
});

describe('session: initial state', () => {
  it('stopped at the default date, orbital scale, no signal, Sun effects on', () => {
    const { clock, state } = setup();
    expect(clock.time).toBe(DEFAULT_TIME);
    expect(clock.state).toBe('stopped');
    expect(clock.rate).toBe(ORBITAL_RATE);
    expect(state()).toMatchObject({
      phase: 'idle',
      status: 'ready',
      scale: 'orbital',
      signal: null,
      sunEffects: true,
      preset: null,
      finished: false,
      canStep: false,
    });
  });
});

describe('session: signal life cycle', () => {
  it('goes outbound, inbound and received at the model arrival times', () => {
    const { clock, session, state } = setup();
    const trip = roundTrip(CLEAR);
    expect(session.send()).toBe(true);
    expect(state()).toMatchObject({ phase: 'outbound', status: 'outbound', canSend: false });
    const rate = signalRate();
    clock.advance((trip.outbound.duration - 1) / rate);
    expect(state().phase).toBe('outbound');
    clock.advance(2 / rate);
    expect(state()).toMatchObject({ phase: 'inbound', status: 'inbound' });
    clock.advance((trip.reply.duration - 2) / rate);
    expect(state().phase).toBe('inbound');
    clock.advance(5 / rate);
    expect(state()).toMatchObject({ phase: 'received', status: 'received', signal: null });
    expect(clock.time).toBeCloseTo(trip.reply.arrival, 5);
  });

  it('keeps distance and delays of the sending instant while the signal travels', () => {
    const { clock, session, state } = setup();
    const sent = state();
    session.send();
    for (let i = 0; i < 20; i++) {
      clock.advance(1 / 60);
      expect(state().distance).toBe(sent.distance);
      expect(state().oneWay).toBe(sent.oneWay);
      expect(state().roundTrip).toBe(sent.roundTrip);
    }
  });

  it('moves the signal with the same one-way delay that is displayed, at constant speed', () => {
    const { clock, session, state } = setup();
    session.send();
    const start = clock.time;
    for (const fraction of [0.1, 0.25, 0.5, 0.9]) {
      clock.seek(start); // direct clock moves keep the signal; only session.scrub cancels it
      const { oneWay } = state();
      clock.advance((fraction * oneWay) / signalRate());
      const { signal } = state();
      expect(signal.leg).toBe('outbound');
      expect(signal.progress).toBeCloseTo(fraction, 9);
      signal.position.forEach((x, i) => {
        const linear = signal.from[i] + fraction * (signal.to[i] - signal.from[i]);
        expect(Math.abs(x - linear)).toBeLessThan(1000);
      });
    }
  });

  it('reply leg runs from Mars at arrival back to Earth at reply arrival, linearly', () => {
    const { clock, session, state } = setup();
    const trip = roundTrip(CLEAR);
    session.send();
    clock.advance((trip.outbound.duration + trip.reply.duration / 2) / signalRate());
    const { signal } = state();
    expect(signal.leg).toBe('inbound');
    expect(signal.progress).toBeCloseTo(0.5, 6);
    expect(signal.from).toEqual(trip.reply.sendPosition);
    expect(signal.to).toEqual(trip.reply.receivePosition);
  });
});

describe('session: playback ratio (SIM-001.5)', () => {
  const framesOutbound = (time) => {
    const { clock, session, state } = setup({ time });
    session.setSunEffects(false);
    session.send();
    return runUntil(clock, () => state().phase !== 'outbound');
  };

  it('plays the longest one-way trip in 2.0 s at 60 fps', () => {
    expect(Math.abs(framesOutbound(extremes().longestLightTime.time) - 120)).toBeLessThanOrEqual(1);
  });

  it('plays a 55 million km trip in 55/400 of a 400 million km trip, within one frame', () => {
    // SIM-001.5: about 0.275 s for 55 million km against about 2 s for 400 million km.
    const real = (metres) => analyticDelay(metres) / signalRate();
    expect(Math.abs(real(55e9) - 0.275)).toBeLessThan(1 / 60);
    expect(Math.abs(real(400e9) - 2)).toBeLessThan(1 / 60);
    // Played frames are proportional to the path length (nearest and farthest instants).
    const { nearest, farthest } = extremes();
    const length = (t) => roundTrip(t).outbound.duration;
    const expected = framesOutbound(farthest.time) * (length(nearest.time) / length(farthest.time));
    expect(Math.abs(framesOutbound(nearest.time) - expected)).toBeLessThanOrEqual(1);
  });
});

describe('session: the two time scales', () => {
  for (const before of ['stopped', 'running', 'paused']) {
    it(`runs at the signal scale and then returns to "${before}" at the orbital scale`, () => {
      const { clock, session, state } = setup();
      if (before !== 'stopped') clock.play();
      if (before === 'paused') clock.pause();
      session.send();
      expect(clock.state).toBe('running');
      expect(clock.rate).toBe(signalRate());
      expect(state().scale).toBe('signal');
      const arrival = roundTrip(clock.time).reply.arrival;
      runUntil(clock, () => state().phase === 'received');
      expect(clock.state).toBe(before);
      expect(clock.rate).toBe(ORBITAL_RATE);
      expect(state().scale).toBe('orbital');
      expect(clock.time).toBeCloseTo(arrival, 5);
    });
  }

  it('pausing a travelling signal keeps the signal scale', () => {
    const { clock, session, state } = setup();
    session.send();
    clock.advance(0.1);
    clock.pause();
    expect(state()).toMatchObject({ phase: 'outbound', scale: 'signal' });
    clock.resume();
    expect(clock.rate).toBe(signalRate());
  });
});

describe('session: "reply received" (amendment A4)', () => {
  it('stays until the next user action when the clock was stopped, with the signal values', () => {
    const { clock, session, state } = setup();
    const sent = state();
    session.send();
    runUntil(clock, () => state().phase === 'received');
    clock.advance(5);
    expect(state()).toMatchObject({ status: 'received', oneWay: sent.oneWay });
    expect(state().distance).toBe(sent.distance);
    clock.play();
    expect(state().status).toBe('ready');
  });

  /** Sends while the orbits run at the given speed and plays until the reply is back. */
  function receivedWhileRunning(days) {
    const made = setup();
    made.session.setOrbitalSpeed(days);
    made.clock.play();
    made.session.send();
    runUntil(made.clock, () => made.state().phase === 'received');
    return made;
  }

  // A33: the same real time at every speed, which is 20 simulated days at 10 d/s.
  for (const days of [10, 50, 100]) {
    it(`stays for 2 s of playing time at ${days} d/s when the clock was running, with live values`, () => {
      const { clock, state } = receivedWhileRunning(days);
      const arrived = clock.time;
      clock.advance(1);
      expect(state().status).toBe('received');
      expect(state().distance).toBe(distanceAt(clock.time));
      clock.advance(0.95);
      expect(state().status).toBe('received');
      clock.advance(0.1);
      expect(state().status).toBe('ready');
      expect(clock.time).toBeCloseTo(arrived + 2.05 * days * DAY, 3);
    });

    it(`counts about 120 frames of "reply received" at 60 fps and ${days} d/s`, () => {
      const { clock, state } = receivedWhileRunning(days);
      const frames = runUntil(clock, () => state().status !== 'received');
      expect(Math.abs(frames - 120)).toBeLessThanOrEqual(1);
    });
  }

  for (const [first, then] of [
    [10, 100],
    [100, 10],
  ]) {
    it(`keeps the time still to run when the speed moves from ${first} to ${then} d/s`, () => {
      const { clock, session, state } = receivedWhileRunning(first);
      clock.advance(1.5);
      session.setOrbitalSpeed(then);
      clock.advance(0.4);
      expect(state().status).toBe('received');
      clock.advance(0.2);
      expect(state().status).toBe('ready');
    });
  }

  it('does not count time spent paused', () => {
    const { clock, state } = receivedWhileRunning(50);
    clock.advance(1);
    clock.pause();
    clock.advance(10);
    clock.resume();
    clock.advance(0.9);
    expect(state().status).toBe('received');
    clock.advance(0.2);
    expect(state().status).toBe('ready');
  });

  for (const [name, act] of [
    ['scrub', (s) => s.scrub(CLEAR)],
    ['preset', (s) => s.preset('nearest')],
    ['switch', (s) => s.setSunEffects(false)],
    ['reset', (s) => s.reset()],
  ]) {
    it(`is cleared by ${name}`, () => {
      const { clock, session, state } = setup();
      session.send();
      runUntil(clock, () => state().phase === 'received');
      act(session);
      expect(state().phase).toBe('idle');
    });
  }
});

describe('session: cancelling a signal', () => {
  for (const [name, act, expected] of [
    ['scrub', (s) => s.scrub(at(2030, 5, 5)), at(2030, 5, 5)],
    ['reset', (s) => s.reset(), DEFAULT_TIME],
  ]) {
    it(`${name} ends the signal and returns to the orbital scale`, () => {
      const { clock, session, state } = setup();
      session.send();
      clock.advance(0.2);
      act(session);
      expect(state()).toMatchObject({ phase: 'idle', signal: null, scale: 'orbital' });
      expect(clock.rate).toBe(ORBITAL_RATE);
      expect(clock.state).toBe('stopped');
      expect(clock.time).toBe(expected);
    });
  }

  it('scrubbing during a signal sent while running keeps the orbit running', () => {
    const { clock, session } = setup();
    clock.play();
    session.send();
    session.scrub(at(2030, 5, 5));
    expect(clock.state).toBe('running');
    expect(clock.rate).toBe(ORBITAL_RATE);
  });
});

describe('session: presets', () => {
  for (const name of ['nearest', 'farthest']) {
    it(`${name}: pauses on the exact instant the model found, and marks itself`, () => {
      const { clock, session, state } = setup();
      session.send();
      session.preset(name);
      expect(clock.time).toBe(extremes()[name].time);
      expect(clock.state).toBe('paused');
      expect(state()).toMatchObject({ preset: name, phase: 'idle', scale: 'orbital' });
      clock.resume();
      clock.advance(0.1);
      expect(state().preset).toBe(null);
    });
  }

  it('rejects an unknown preset', () => {
    expect(() => setup().session.preset('middle')).toThrow(RangeError);
  });

  it('farthest falls on a disrupted date: sending needs the switch off (amendment A3)', () => {
    const { session, state } = setup();
    session.preset('farthest');
    expect(state()).toMatchObject({ status: 'disrupted', canSend: false });
    session.setSunEffects(false);
    expect(state().canSend).toBe(true);
  });
});

describe('session: Sun effects on (amendment A3)', () => {
  for (const [name, time] of [
    ['disrupted', DISRUPTED],
    ['blocked', BLOCKED],
  ]) {
    it(`${name}: sending is refused and the status and note say so`, () => {
      const { clock, session, state } = setup({ time });
      expect(state()).toMatchObject({
        link: name,
        status: name,
        canSend: false,
        note: 'switchOff',
      });
      expect(session.send()).toBe(false);
      expect(state().signal).toBe(null);
      expect(clock.rate).toBe(ORBITAL_RATE);
    });
  }

  /** The first instant after `from` at which `test` changes its answer, to the millisecond. */
  function changeAfter(from, test) {
    const before = test(from);
    let t = from;
    while (test(t) === before) t += 600;
    let lo = t - 600;
    while (t - lo > 0.001) {
      const mid = (lo + t) / 2;
      if (test(mid) === before) lo = mid;
      else t = mid;
    }
    return t;
  }
  const near = (t) => elongationAt(t) < 2 * DEG;
  /** Which of departure, reply departure from Mars and reply arrival at Earth are disrupted. */
  const disruptedAt = (departure) => {
    const trip = roundTrip(departure);
    return [departure, trip.reply.departure, trip.reply.arrival].map(near);
  };
  const link = (time) => computeState({ time, sunEffects: true });

  it('judges the reply when it reaches Earth, not when it leaves Mars (A21)', () => {
    const edge = changeAfter(at(2019, 8, 1), near);
    const departure = edge - 2000; // the reply leaves Mars before the edge, arrives after it
    expect(disruptedAt(departure)).toEqual([false, false, true]);
    expect(link(departure)).toMatchObject({ link: 'disrupted', canSend: false });
    expect(link(edge - 7200)).toMatchObject({ link: 'clear', canSend: true });
  });

  it('judges the outbound leg at departure: disrupted then, though clear on reply', () => {
    const exit = changeAfter(at(2019, 9, 2), near);
    const departure = exit - 600;
    expect(disruptedAt(departure)).toEqual([true, false, false]);
    expect(link(departure)).toMatchObject({ link: 'disrupted', canSend: false });
  });

  it('refuses when only the reply path is blocked', () => {
    const blocked = (leg) => isPathBlocked(leg.sendPosition, leg.receivePosition);
    const replyBlocked = (t) => blocked(roundTrip(t).reply);
    const departure = changeAfter(at(2023, 11, 15), replyBlocked) + 1;
    const trip = roundTrip(departure);
    expect([blocked(trip.outbound), blocked(trip.reply)]).toEqual([false, true]);
    expect(link(departure)).toMatchObject({ link: 'blocked', canSend: false });
  });

  it('refuses when only the outbound path is blocked', () => {
    const blocked = (leg) => isPathBlocked(leg.sendPosition, leg.receivePosition);
    const replyBlocked = (t) => blocked(roundTrip(t).reply);
    // Late in the blocking of November 2023: the reply, sent later, is already clear.
    const departure = changeAfter(at(2023, 11, 18), replyBlocked) + 1;
    const trip = roundTrip(departure);
    expect([blocked(trip.outbound), blocked(trip.reply)]).toEqual([true, false]);
    expect(link(departure)).toMatchObject({ link: 'blocked', canSend: false });
  });
});

describe('session: Sun effects off', () => {
  for (const [name, time] of [
    ['disrupted', DISRUPTED],
    ['blocked', BLOCKED],
  ]) {
    it(`${name}: sending is allowed, the case is called idealised, values are unchanged`, () => {
      const { session, state } = setup({ time });
      const on = state();
      session.setSunEffects(false);
      expect(state()).toMatchObject({ status: 'ignored', note: 'idealised', canSend: true });
      for (const key of ['distance', 'oneWay', 'roundTrip']) expect(state()[key]).toBe(on[key]);
      expect(session.send()).toBe(true);
      expect(state()).toMatchObject({ status: 'outbound', note: 'idealised' });
    });
  }

  it('keeps the note on a clear date, where the status stays "ready"', () => {
    const { session, state } = setup();
    session.setSunEffects(false);
    expect(state()).toMatchObject({ status: 'ready', note: 'idealised' });
  });

  it('switching the effects back on cancels a signal whose path is blocked', () => {
    const { clock, session, state } = setup({ time: BLOCKED });
    session.setSunEffects(false);
    session.send();
    clock.advance(0.2);
    session.setSunEffects(true);
    expect(state()).toMatchObject({ phase: 'idle', signal: null, status: 'blocked' });
    expect(clock.rate).toBe(ORBITAL_RATE);
  });

  it('switching the effects back on cancels a signal on a disrupted date (A18)', () => {
    const { clock, session, state } = setup({ time: DISRUPTED });
    session.setSunEffects(false);
    session.send();
    clock.advance(0.2);
    session.setSunEffects(true);
    expect(state()).toMatchObject({ phase: 'idle', signal: null, status: 'disrupted' });
    expect(clock.rate).toBe(ORBITAL_RATE);
  });

  it('switching the effects back on keeps a signal that could be sent', () => {
    const { session, state } = setup();
    session.setSunEffects(false);
    session.send();
    session.setSunEffects(true);
    expect(state().phase).toBe('outbound');
  });

  it('never offers a blocked leg while the effects are on, around all three blockings', () => {
    const blocked = (leg) => isPathBlocked(leg.sendPosition, leg.receivePosition);
    const seen = { sendable: 0, blocked: 0 };
    for (const from of [at(2023, 11, 1), at(2038, 10, 15), at(2045, 4, 15)]) {
      for (let t = from; t < from + 40 * DAY; t += 3600) {
        const trip = roundTrip(t);
        const any = blocked(trip.outbound) || blocked(trip.reply);
        if (any) seen.blocked++;
        if (computeState({ time: t, sunEffects: true }).canSend) {
          seen.sendable++;
          expect(any).toBe(false);
        }
      }
    }
    expect(seen.blocked).toBeGreaterThan(50);
    expect(seen.sendable).toBeGreaterThan(500);
  });
});

describe('session: end of the date window', () => {
  it('is finished at 2050-01-01: the status says so and sending is unavailable (A17)', () => {
    const { clock, session, state } = setup({ time: WINDOW_END });
    expect(clock.finished).toBe(true);
    expect(state()).toMatchObject({ finished: true, canSend: false, status: 'ended' });
    session.setSunEffects(false);
    expect(state().status).toBe('ended');
    session.setSunEffects(true);
    expect(session.send()).toBe(false);
  });

  it('lets a signal sent just before the end finish past it, then returns to finished', () => {
    const { clock, session, state } = setup({ time: WINDOW_END - 300 });
    expect(session.send()).toBe(true);
    let latest = 0;
    runUntil(clock, () => {
      latest = Math.max(latest, clock.time);
      return state().phase === 'received';
    });
    expect(latest).toBeGreaterThan(WINDOW_END);
    expect(clock.time).toBe(WINDOW_END);
    expect(clock.endTime).toBe(WINDOW_END);
    expect(clock.finished).toBe(true);
    expect(state().canSend).toBe(false);
  });

  it('restores the end of the window when such a signal is cancelled', () => {
    const { clock, session } = setup({ time: WINDOW_END - 300 });
    session.send();
    session.reset();
    expect(clock.endTime).toBe(WINDOW_END);
    expect(clock.time).toBe(DEFAULT_TIME);
  });
});

describe('session: reduced motion (amendment A6)', () => {
  it('send places the signal paused at departure', () => {
    const { clock, session, state } = setup({ reducedMotion: true });
    session.send();
    expect(clock.state).toBe('paused');
    expect(clock.time).toBe(CLEAR);
    expect(state()).toMatchObject({ phase: 'outbound', canStep: true });
    expect(state().signal.progress).toBe(0);
  });

  it('each step advances a quarter of a leg, through to the received reply', () => {
    const { clock, session, state } = setup({ reducedMotion: true });
    session.send();
    const seen = [];
    for (let i = 0; i < 8; i++) {
      session.step();
      const s = state();
      seen.push(s.signal ? `${s.signal.leg} ${s.signal.progress.toFixed(2)}` : s.phase);
    }
    expect(seen).toEqual([
      'outbound 0.25',
      'outbound 0.50',
      'outbound 0.75',
      'inbound 0.00',
      'inbound 0.25',
      'inbound 0.50',
      'inbound 0.75',
      'received',
    ]);
    expect(clock.state).toBe('stopped');
    expect(state().canStep).toBe(false);
  });

  it('step does nothing without a signal', () => {
    const { clock, session } = setup({ reducedMotion: true });
    session.step();
    expect(clock.time).toBe(CLEAR);
  });
});

describe('session: reset', () => {
  it('returns every field to the initial state (PL-4.2)', () => {
    const { clock, session, state } = setup();
    const initial = state();
    session.preset('farthest');
    session.setSunEffects(false);
    session.send();
    clock.advance(0.3);
    session.reset();
    expect(state()).toEqual(initial);
    expect(clock).toMatchObject({ time: DEFAULT_TIME, state: 'stopped', rate: ORBITAL_RATE });
  });

  it('tells subscribers about changes made by the session or the clock', () => {
    const { clock, session } = setup();
    let calls = 0;
    const off = session.subscribe(() => calls++);
    session.setSunEffects(false);
    clock.seek(at(2030, 1, 1));
    expect(calls).toBeGreaterThanOrEqual(2);
    off();
    const before = calls;
    session.reset();
    expect(calls).toBe(before);
  });
});

describe('state: reproducible frames (PL-5.2)', () => {
  const parameters = { time: CLEAR, sunEffects: true, send: true };

  it('frame N is computed directly and identically', () => {
    for (const n of [0, 1, 37, 119]) {
      expect(frameState(parameters, n, 60)).toEqual(frameState(parameters, n, 60));
    }
    expect(frameState(parameters, 0, 60).signal.progress).toBe(0);
    const s = frameState(parameters, 30, 60);
    expect(s.time).toBe(CLEAR + (30 / 60) * signalRate());
  });

  it('shows the received state once the reply has arrived', () => {
    const s = frameState(parameters, 600, 60);
    expect(s.phase).toBe('received');
    expect(s.time).toBe(roundTrip(CLEAR).reply.arrival);
  });

  it('without a signal, frames follow the orbital scale and stop at the window end', () => {
    expect(frameState({ time: CLEAR, sunEffects: true }, 60, 60).time).toBe(CLEAR + ORBITAL_RATE);
    expect(frameState({ time: WINDOW_END, sunEffects: true }, 60, 60).time).toBe(WINDOW_END);
  });

  it('ignores a send request the Sun does not allow', () => {
    expect(frameState({ time: BLOCKED, sunEffects: true, send: true }, 5, 60).signal).toBe(null);
    expect(frameState({ time: BLOCKED, sunEffects: false, send: true }, 5, 60).signal).not.toBe(
      null,
    );
  });
});

// Amendments A27 and A32, SIM-001.14: the learner changes the orbital time scale in fixed steps.
describe('session: orbital speed (A27)', () => {
  it('offers 10, 20, 50 and 100 days per second, 10 by default', () => {
    expect(ORBITAL_STEPS).toEqual([10, 20, 50, 100]);
    expect(DEFAULT_ORBITAL_DAYS).toBe(10);
    expect(ORBITAL_RATE).toBe(DEFAULT_ORBITAL_DAYS * DAY);
    expect(setup().state().orbitalDays).toBe(10);
  });

  for (const days of [10, 20, 50, 100]) {
    it(`${days} d/s: one real second of running orbits moves the date by ${days} days`, () => {
      const { clock, session, state } = setup();
      session.setOrbitalSpeed(days);
      expect(state().orbitalDays).toBe(days);
      clock.play();
      clock.advance(1);
      expect(clock.time).toBe(CLEAR + days * DAY);
    });
  }

  it('rejects a speed that is not one of the steps', () => {
    const { session, state } = setup();
    for (const days of [0, 1, 5, 30, 200, -10, NaN]) {
      expect(() => session.setOrbitalSpeed(days)).toThrow(RangeError);
    }
    expect(state().orbitalDays).toBe(10);
  });

  it('changes no computed value at a fixed date, with the Sun effects on or off', () => {
    for (const time of [CLEAR, DISRUPTED, BLOCKED]) {
      for (const sunEffects of [true, false]) {
        const { session, state } = setup({ time });
        session.setSunEffects(sunEffects);
        const initial = state();
        for (const days of ORBITAL_STEPS) {
          session.setOrbitalSpeed(days);
          expect(state()).toEqual({ ...initial, orbitalDays: days });
        }
      }
    }
  });

  for (const before of ['stopped', 'running', 'paused']) {
    it(`leaves a ${before} clock ${before}, at the same date`, () => {
      const { clock, session } = setup();
      if (before !== 'stopped') clock.play();
      if (before === 'paused') clock.pause();
      session.setOrbitalSpeed(100);
      expect(clock).toMatchObject({ state: before, time: CLEAR, rate: 100 * DAY });
    });
  }

  it('keeps "reply received", with its values, and a preset marker', () => {
    const { clock, session, state } = setup();
    session.send();
    runUntil(clock, () => state().phase === 'received');
    const arrived = state();
    session.setOrbitalSpeed(50);
    expect(state()).toEqual({ ...arrived, orbitalDays: 50 });
    session.preset('nearest');
    session.setOrbitalSpeed(20);
    expect(state().preset).toBe('nearest');
  });

  for (const days of [10, 100]) {
    it(`does not change the signal scale: at ${days} d/s the longest trip still takes 2.0 s`, () => {
      const { clock, session, state } = setup({ time: extremes().longestLightTime.time });
      session.setSunEffects(false);
      session.setOrbitalSpeed(days);
      session.send();
      expect(clock.rate).toBe(signalRate());
      const frames = runUntil(clock, () => state().phase !== 'outbound');
      expect(Math.abs(frames - 120)).toBeLessThanOrEqual(1);
    });
  }

  for (const before of ['stopped', 'running', 'paused']) {
    it(`moved while a signal travels (sent when ${before}), it waits for the orbital scale`, () => {
      const { clock, session, state } = setup();
      if (before !== 'stopped') clock.play();
      if (before === 'paused') clock.pause();
      session.send();
      clock.advance(0.1);
      const { time } = clock;
      session.setOrbitalSpeed(100);
      expect(clock).toMatchObject({ rate: signalRate(), state: 'running', time });
      expect(state()).toMatchObject({ phase: 'outbound', scale: 'signal', orbitalDays: 100 });
      runUntil(clock, () => state().phase === 'received');
      expect(clock).toMatchObject({ rate: 100 * DAY, state: before });
    });
  }

  for (const [name, act] of [
    ['scrub', (s) => s.scrub(at(2030, 5, 5))],
    ['preset', (s) => s.preset('farthest')],
  ]) {
    it(`is kept by ${name}, also when that cancels a signal`, () => {
      const { clock, session, state } = setup();
      session.setOrbitalSpeed(50);
      act(session);
      expect(state().orbitalDays).toBe(50);
      session.setSunEffects(false);
      session.send();
      act(session);
      expect(state()).toMatchObject({ signal: null, orbitalDays: 50 });
      expect(clock.rate).toBe(50 * DAY);
    });
  }

  it('is kept when switching the Sun effects back on cancels a signal', () => {
    const { clock, session, state } = setup({ time: DISRUPTED });
    session.setOrbitalSpeed(20);
    session.setSunEffects(false);
    session.send();
    session.setSunEffects(true);
    expect(state()).toMatchObject({ signal: null, orbitalDays: 20 });
    expect(clock.rate).toBe(20 * DAY);
  });

  it('reset returns it to 10, also during a signal', () => {
    const { clock, session, state } = setup();
    const initial = state();
    session.setOrbitalSpeed(20);
    session.send();
    session.setOrbitalSpeed(100);
    session.reset();
    expect(state()).toEqual(initial);
    expect(clock.rate).toBe(ORBITAL_RATE);
  });

  it('tells subscribers once per change', () => {
    const { session } = setup();
    let calls = 0;
    session.subscribe(() => calls++);
    session.setOrbitalSpeed(20);
    expect(calls).toBe(1);
  });
});

describe('state: reproducible frames at a chosen orbital speed (A27, PL-5.2)', () => {
  const fast = { time: CLEAR, sunEffects: true, orbitalDays: 100 };

  it('frame N depends on the speed parameter and is computed identically', () => {
    const s = frameState(fast, 90, 60);
    expect(s.time).toBe(CLEAR + 1.5 * 100 * DAY);
    expect(s.orbitalDays).toBe(100);
    expect(frameState(fast, 90, 60)).toEqual(s);
    expect(frameState({ time: CLEAR, sunEffects: true }, 90, 60).time).toBe(CLEAR + 15 * DAY);
  });

  it('a signal plays the same at every orbital speed', () => {
    const { orbitalDays, ...sent } = frameState({ ...fast, send: true }, 30, 60);
    const { orbitalDays: usual, ...base } = frameState(
      { time: CLEAR, sunEffects: true, send: true },
      30,
      60,
    );
    expect([orbitalDays, usual]).toEqual([100, 10]);
    expect(sent).toEqual(base);
  });

  it('rejects a speed that is not one of the steps', () => {
    expect(() => frameState({ ...fast, orbitalDays: 7 }, 1, 60)).toThrow(RangeError);
  });
});

// A32: what happens at the fastest step, frame by frame.
describe('session: orbits running at 100 d/s (A32)', () => {
  /** Runs the orbits at 100 d/s and 60 fps and returns the status of each frame. */
  function statuses(from, frames) {
    const { clock, session, state } = setup({ time: from });
    session.setOrbitalSpeed(100);
    clock.play();
    const moment = () => {
      const { time, status, canSend } = state();
      return { time, status, canSend };
    };
    const shown = [moment()];
    for (let i = 0; i < frames && !clock.finished; i++) {
      clock.advance(1 / 60);
      shown.push(moment());
    }
    return { seen: shown.map((f) => f.status), shown, clock, state };
  }
  const refused = (status) => status === 'disrupted' || status === 'blocked';

  it('shows all 24 refused periods of the window, each for 6 frames to under 2 s', () => {
    const { seen, clock } = statuses(WINDOW_START, 20000);
    expect(clock.finished).toBe(true);
    const lengths = [];
    seen.forEach((status, i) => {
      if (!refused(status)) return;
      if (i > 0 && refused(seen[i - 1])) lengths[lengths.length - 1]++;
      else lengths.push(1);
    });
    expect(lengths).toHaveLength(24);
    expect(Math.min(...lengths)).toBeGreaterThanOrEqual(6);
    expect(Math.max(...lengths)).toBeLessThan(120);
  });

  // The blockings of 2023 and 2045 last longer than one frame (1.67 d), so a frame must fall
  // inside them. That of 2038 lasts about 1.08 d, so it can fall between two frames.
  for (const [year, from] of [
    [2023, at(2023, 11, 1)],
    [2045, at(2045, 4, 15)],
  ]) {
    it(`always meets the blocking of ${year} with at least one frame`, () => {
      for (let k = 0; k < 10; k++) {
        const { seen } = statuses(from + (k / 10) * (100 / 60) * DAY, 30);
        expect(seen, `phase ${k}`).toContain('blocked');
      }
    });
  }

  const blockedAt = (time) => computeState({ time, sunEffects: true }).link === 'blocked';
  /** The instant after `from` at which the path becomes, or stops being, blocked. */
  function blockingEdge(from) {
    const before = blockedAt(from);
    let hi = from;
    while (blockedAt(hi) === before) hi += 600;
    let lo = hi - 600;
    while (hi - lo > 1) {
      const mid = (lo + hi) / 2;
      if (blockedAt(mid) === before) lo = mid;
      else hi = mid;
    }
    return hi;
  }

  it('on a frame that skips the blocking of 2038, says disrupted and refuses sending', () => {
    const begins = blockingEdge(at(2038, 10, 30));
    const ends = blockingEdge(at(2038, 11, 1));
    expect((ends - begins) / DAY).toBeCloseTo(1.08, 2);
    const outcomes = { met: 0, skipped: 0 };
    for (let k = 0; k < 20; k++) {
      const { shown } = statuses(at(2038, 10, 20) + (k / 20) * (100 / 60) * DAY, 20);
      // One unbroken refused period, and sending is refused on every frame of it.
      const inside = shown.map((f, i) => (refused(f.status) ? i : -1)).filter((i) => i >= 0);
      expect(inside.at(-1) - inside[0], `phase ${k}`).toBe(inside.length - 1);
      for (const i of inside) expect(shown[i].canSend).toBe(false);
      if (shown.some((f) => f.status === 'blocked')) {
        outcomes.met++;
        continue;
      }
      outcomes.skipped++;
      // The two frames on either side of the blocking.
      const after = shown.findIndex((f) => f.time >= ends);
      expect(shown[after - 1].time).toBeLessThan(begins);
      for (const frame of [shown[after - 1], shown[after]]) {
        expect(frame, `phase ${k}`).toMatchObject({ status: 'disrupted', canSend: false });
      }
    }
    expect(outcomes.met).toBeGreaterThan(0);
    expect(outcomes.skipped).toBeGreaterThan(0);
  });

  it('shows the blocking of 2038 when the learner scrubs to 1 November', () => {
    const { session, state } = setup();
    session.scrub(at(2038, 11, 1));
    expect(state()).toMatchObject({ status: 'blocked', link: 'blocked', canSend: false });
  });

  it('finishes exactly at the end of the date window', () => {
    const { clock, state } = statuses(WINDOW_END - 123.456 * DAY, 200);
    expect(clock).toMatchObject({ time: WINDOW_END, finished: true, state: 'stopped' });
    expect(state()).toMatchObject({ status: 'ended', date: { year: 2050, month: 1, day: 1 } });
  });
});

// A36a: the clock stops at the end of the window, but the reply is still held for about 2 s of
// real time. Time reaches the session through `advance`, as the frame driver feeds it.
describe('session: "reply received" at the end of the date window (A36a)', () => {
  /** Feeds 60 fps frames to the session until the predicate holds; returns their number. */
  function play(session, predicate, limit = 1000) {
    let frames = 0;
    while (!predicate() && frames < limit) {
      session.advance(1 / 60);
      frames++;
    }
    expect(predicate()).toBe(true);
    return frames;
  }

  /** Sends with the orbits running at `days` d/s, `before` seconds short of the window end. */
  function sendRunning(days, before) {
    const made = setup({ time: WINDOW_END - before });
    made.session.setOrbitalSpeed(days);
    made.clock.play();
    expect(made.session.send()).toBe(true);
    play(made.session, () => made.state().phase === 'received');
    return made;
  }

  for (const days of [10, 100]) {
    it(`at ${days} d/s, reached during the hold: it ends after about 2 s, then "ended"`, () => {
      // One second of orbits is left when the reply arrives.
      const { clock, session, state } = sendRunning(days, days * DAY);
      expect(clock.finished).toBe(false);
      const toEnd = play(session, () => clock.finished);
      expect(state()).toMatchObject({ status: 'received', finished: true });
      expect(state().distance).toBe(distanceAt(WINDOW_END));
      const rest = play(session, () => state().status !== 'received');
      expect(Math.abs(toEnd + rest - 120)).toBeLessThanOrEqual(2);
      expect(state()).toMatchObject({ status: 'ended', phase: 'idle', canSend: false });
      expect(clock.time).toBe(WINDOW_END);
    });

    it(`at ${days} d/s, a reply arriving past the end is held about 2 s, then "ended"`, () => {
      const { clock, session, state } = sendRunning(days, 300);
      expect(clock).toMatchObject({ time: WINDOW_END, finished: true });
      expect(state().status).toBe('received');
      const frames = play(session, () => state().status !== 'received');
      expect(Math.abs(frames - 120)).toBeLessThanOrEqual(2);
      expect(state().status).toBe('ended');
    });
  }

  for (const before of ['stopped', 'paused']) {
    it(`sent while ${before}, it stays until the next user action, then "ended"`, () => {
      const { clock, session, state } = setup({ time: WINDOW_END - 300 });
      if (before === 'paused') {
        clock.play();
        clock.pause();
      }
      session.send();
      play(session, () => state().phase === 'received');
      for (let i = 0; i < 600; i++) session.advance(1 / 60);
      expect(state().status).toBe('received');
      session.setSunEffects(false);
      expect(state().status).toBe('ended');
    });
  }

  it('with reduced motion it stays until the next user action, then "ended"', () => {
    const { session, state } = setup({ time: WINDOW_END - 300, reducedMotion: true });
    session.send();
    for (let i = 0; i < 8; i++) session.step();
    expect(state()).toMatchObject({ status: 'received', finished: true });
    for (let i = 0; i < 600; i++) session.advance(1 / 60);
    expect(state().status).toBe('received');
    session.setSunEffects(false);
    expect(state().status).toBe('ended');
  });

  it('the time left to hold is real time: changing the speed does not change it', () => {
    const { session, state } = sendRunning(10, 300);
    session.advance(1);
    session.setOrbitalSpeed(100);
    session.advance(0.9);
    expect(state().status).toBe('received');
    session.advance(0.2);
    expect(state().status).toBe('ended');
  });

  for (const [name, act, expected] of [
    ['scrub', (s) => s.scrub(CLEAR), 'ready'],
    ['reset', (s) => s.reset(), 'ready'],
    ['the Sun switch', (s) => s.setSunEffects(false), 'ended'],
  ]) {
    it(`${name} ends the hold at once, and nothing of it comes back`, () => {
      const { session, state } = sendRunning(10, 300);
      session.advance(0.5);
      act(session);
      expect(state().status).toBe(expected);
      for (let i = 0; i < 300; i++) session.advance(1 / 60);
      expect(state().status).toBe(expected);
    });
  }

  it('a clock moved off the end of the window ends the hold', () => {
    const { clock, session, state } = sendRunning(10, 300);
    expect(state().status).toBe('received');
    clock.seek(CLEAR);
    expect(state()).toMatchObject({ status: 'ready', phase: 'idle' });
    clock.seek(WINDOW_END);
    expect(state().status).toBe('ended');
  });

  it('tells subscribers once, when the hold ends', () => {
    const { session, state } = sendRunning(10, 300);
    let calls = 0;
    session.subscribe(() => calls++);
    play(session, () => state().status === 'ended');
    session.advance(1);
    expect(calls).toBe(1);
  });

  it('otherwise passes time to the clock', () => {
    const { clock, session } = setup();
    clock.play();
    session.advance(0.05);
    expect(clock.time).toBe(CLEAR + 0.05 * ORBITAL_RATE);
  });
});
