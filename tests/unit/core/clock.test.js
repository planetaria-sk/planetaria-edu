import { describe, it, expect, vi, afterEach } from 'vitest';
import { createClock } from '../../../site/lib/core/clock.js';

afterEach(() => vi.restoreAllMocks());

describe('clock: construction', () => {
  it('starts stopped at the initial time', () => {
    const c = createClock({ initialTime: 5 });
    expect(c.time).toBe(5);
    expect(c.initialTime).toBe(5);
    expect(c.state).toBe('stopped');
    expect(c.running).toBe(false);
    expect(c.finished).toBe(false);
  });

  it('defaults to initial time 0, rate 1 and no end time', () => {
    const c = createClock();
    expect(c.time).toBe(0);
    expect(c.rate).toBe(1);
    expect(c.endTime).toBe(Infinity);
  });

  it('rejects a rate that is not a positive finite number', () => {
    for (const rate of [0, -1, NaN, Infinity]) {
      expect(() => createClock({ rate })).toThrow(RangeError);
    }
  });

  it('rejects a non-finite initial time and an end time not after the initial time', () => {
    expect(() => createClock({ initialTime: NaN })).toThrow(RangeError);
    expect(() => createClock({ initialTime: 3, endTime: 3 })).toThrow(RangeError);
    expect(() => createClock({ initialTime: 3, endTime: 2 })).toThrow(RangeError);
  });
});

describe('clock: play, pause, resume', () => {
  it('advance while stopped does nothing', () => {
    const c = createClock();
    c.advance(1);
    expect(c.time).toBe(0);
  });

  it('play then advance moves time by dt x rate', () => {
    const c = createClock({ rate: 2 });
    c.play();
    expect(c.state).toBe('running');
    expect(c.running).toBe(true);
    c.advance(1.5);
    expect(c.time).toBe(3);
  });

  it('pause freezes time: advance while paused is a no-op', () => {
    const c = createClock();
    c.play();
    c.advance(1);
    c.pause();
    expect(c.state).toBe('paused');
    c.advance(10);
    expect(c.time).toBe(1);
  });

  it('resume continues from the paused time with no jump', () => {
    const c = createClock();
    c.play();
    c.advance(1);
    c.pause();
    c.resume();
    expect(c.state).toBe('running');
    c.advance(2);
    expect(c.time).toBe(3);
  });

  it('transitions that make no sense are no-ops', () => {
    const c = createClock();
    c.pause();
    expect(c.state).toBe('stopped');
    c.resume();
    expect(c.state).toBe('stopped');
    c.play();
    c.play();
    expect(c.state).toBe('running');
    c.resume();
    expect(c.state).toBe('running');
    c.pause();
    c.play();
    expect(c.state).toBe('paused');
  });

  it('advance with dt of zero changes nothing', () => {
    const c = createClock();
    c.play();
    c.advance(0);
    expect(c.time).toBe(0);
  });

  it('advance throws RangeError for a negative or non-finite dt, in any state', () => {
    const stopped = createClock();
    const running = createClock();
    running.play();
    for (const dt of [-0.001, NaN, Infinity, -Infinity]) {
      expect(() => stopped.advance(dt)).toThrow(RangeError);
      expect(() => running.advance(dt)).toThrow(RangeError);
    }
  });
});

describe('clock: rate', () => {
  it('setRate changes how fast time advances', () => {
    const c = createClock();
    c.play();
    c.setRate(10);
    expect(c.rate).toBe(10);
    c.advance(0.5);
    expect(c.time).toBe(5);
  });

  it('setRate rejects a rate that is not a positive finite number', () => {
    const c = createClock();
    for (const rate of [0, -2, NaN, Infinity]) {
      expect(() => c.setRate(rate)).toThrow(RangeError);
    }
    expect(c.rate).toBe(1);
  });
});

describe('clock: reset', () => {
  it('returns exactly to the initial time and the stopped state', () => {
    const c = createClock({ initialTime: 7.25 });
    c.play();
    c.advance(3.3);
    c.reset();
    expect(c.time).toBe(7.25);
    expect(c.state).toBe('stopped');
    expect(c.running).toBe(false);
    expect(c.finished).toBe(false);
  });

  it('works from the paused state', () => {
    const c = createClock();
    c.play();
    c.advance(1);
    c.pause();
    c.reset();
    expect(c.time).toBe(0);
    expect(c.state).toBe('stopped');
  });

  it('clears finished', () => {
    const c = createClock({ endTime: 1 });
    c.play();
    c.advance(5);
    expect(c.finished).toBe(true);
    c.reset();
    expect(c.finished).toBe(false);
    expect(c.time).toBe(0);
  });
});

describe('clock: seek', () => {
  it('sets time directly in the stopped, running and paused states', () => {
    const c = createClock();
    c.seek(4);
    expect(c.time).toBe(4);
    c.play();
    c.seek(6);
    expect(c.time).toBe(6);
    c.pause();
    c.seek(2);
    expect(c.time).toBe(2);
  });

  it('does not change the run state', () => {
    const c = createClock({ endTime: 100 });
    c.play();
    c.seek(5);
    expect(c.state).toBe('running');
    c.pause();
    c.seek(6);
    expect(c.state).toBe('paused');
  });

  it('clamps to the initial time at the lower end', () => {
    const c = createClock({ initialTime: 2 });
    c.seek(-50);
    expect(c.time).toBe(2);
  });

  it('clamps to the end time at the upper end', () => {
    const c = createClock({ endTime: 10 });
    c.seek(99);
    expect(c.time).toBe(10);
  });

  it('has no upper clamp without an end time', () => {
    const c = createClock();
    c.seek(1e9);
    expect(c.time).toBe(1e9);
    expect(c.finished).toBe(false);
  });

  it('seeking to the end time finishes and stops the clock', () => {
    const c = createClock({ endTime: 10 });
    c.play();
    c.seek(10);
    expect(c.finished).toBe(true);
    expect(c.running).toBe(false);
    expect(c.state).toBe('stopped');
  });

  it('seeking to a time before the end clears finished and leaves the clock not running', () => {
    const c = createClock({ endTime: 10 });
    c.play();
    c.advance(20);
    expect(c.finished).toBe(true);
    c.seek(4);
    expect(c.time).toBe(4);
    expect(c.finished).toBe(false);
    expect(c.running).toBe(false);
  });

  it('rejects a non-finite time', () => {
    const c = createClock();
    for (const t of [NaN, Infinity, -Infinity]) {
      expect(() => c.seek(t)).toThrow(RangeError);
    }
  });
});

describe('clock: end time', () => {
  it('stops and reports finished when time reaches the end time exactly', () => {
    const c = createClock({ endTime: 3 });
    c.play();
    c.advance(3);
    expect(c.time).toBe(3);
    expect(c.finished).toBe(true);
    expect(c.running).toBe(false);
    expect(c.state).toBe('stopped');
  });

  it('clamps at the end time when a step would overshoot', () => {
    const c = createClock({ endTime: 3 });
    c.play();
    c.advance(100);
    expect(c.time).toBe(3);
    expect(c.finished).toBe(true);
  });

  it('a finished clock cannot be played or advanced', () => {
    const c = createClock({ endTime: 1 });
    c.play();
    c.advance(1);
    c.play();
    expect(c.running).toBe(false);
    c.advance(1);
    expect(c.time).toBe(1);
  });
});

describe('clock: frame mode', () => {
  it('frame time is initial time + (n / fps) x rate, computed directly', () => {
    const c = createClock({ initialTime: 5, rate: 2 });
    expect(c.timeOfFrame(0, 30)).toBe(5);
    expect(c.timeOfFrame(7, 60)).toBe(5 + (7 / 60) * 2);
    expect(c.timeOfFrame(90, 30)).toBe(5 + (90 / 30) * 2);
  });

  it('is independent of how many calls preceded it', () => {
    const c = createClock({ initialTime: 1, rate: 3, endTime: 1000 });
    const expected = 1 + (12345 / 60) * 3;
    expect(c.timeOfFrame(12345, 60)).toBe(expected);
    c.play();
    for (let i = 0; i < 500; i++) c.advance(0.0166);
    c.seek(200);
    c.pause();
    c.reset();
    expect(c.timeOfFrame(12345, 60)).toBe(expected);
  });

  it('does not change the clock itself', () => {
    const c = createClock();
    c.timeOfFrame(100, 30);
    expect(c.time).toBe(0);
    expect(c.state).toBe('stopped');
  });

  it('uses the rate current at the time of the call', () => {
    const c = createClock();
    c.setRate(4);
    expect(c.timeOfFrame(30, 30)).toBe(4);
  });

  it('rejects a frame index that is not a non-negative integer and an fps that is not positive', () => {
    const c = createClock();
    for (const n of [-1, 1.5, NaN, Infinity])
      expect(() => c.timeOfFrame(n, 30)).toThrow(RangeError);
    for (const fps of [0, -30, NaN, Infinity])
      expect(() => c.timeOfFrame(1, fps)).toThrow(RangeError);
  });
});

describe('clock: frame-rate independence', () => {
  it('advancing one second in 30 steps or in 60 steps gives the same time within 1e-9', () => {
    const a = createClock();
    const b = createClock();
    a.play();
    b.play();
    for (let i = 0; i < 30; i++) a.advance(1 / 30);
    for (let i = 0; i < 60; i++) b.advance(1 / 60);
    // Tolerance 1e-9 s: accumulation of at most 60 additions of doubles, each error ~1e-16 s.
    expect(Math.abs(a.time - b.time)).toBeLessThan(1e-9);
    expect(Math.abs(a.time - 1)).toBeLessThan(1e-9);
  });
});

describe('clock: subscription', () => {
  it('notifies on play, pause, resume, reset, seek, advance and setRate, once per change', () => {
    const c = createClock({ endTime: 100 });
    const fn = vi.fn();
    c.subscribe(fn);
    c.play();
    expect(fn).toHaveBeenCalledTimes(1);
    c.advance(1);
    expect(fn).toHaveBeenCalledTimes(2);
    c.pause();
    expect(fn).toHaveBeenCalledTimes(3);
    c.resume();
    expect(fn).toHaveBeenCalledTimes(4);
    c.seek(5);
    expect(fn).toHaveBeenCalledTimes(5);
    c.setRate(2);
    expect(fn).toHaveBeenCalledTimes(6);
    c.reset();
    expect(fn).toHaveBeenCalledTimes(7);
    expect(fn).toHaveBeenLastCalledWith(c);
  });

  it('does not notify for a no-op', () => {
    const c = createClock();
    const fn = vi.fn();
    c.subscribe(fn);
    c.pause();
    c.resume();
    c.advance(1);
    expect(fn).not.toHaveBeenCalled();
  });

  it('unsubscribe stops notifications and other subscribers are unaffected', () => {
    const c = createClock();
    const a = vi.fn();
    const b = vi.fn();
    const stopA = c.subscribe(a);
    c.subscribe(b);
    stopA();
    c.play();
    expect(a).not.toHaveBeenCalled();
    expect(b).toHaveBeenCalledTimes(1);
  });
});

describe('clock: determinism', () => {
  it('never reads wall-clock time', () => {
    const now = vi.spyOn(Date, 'now');
    const perf = vi.spyOn(performance, 'now');
    const c = createClock({ endTime: 5 });
    c.play();
    c.advance(1);
    c.pause();
    c.resume();
    c.seek(2);
    c.timeOfFrame(10, 30);
    c.advance(10);
    c.reset();
    expect(now).not.toHaveBeenCalled();
    expect(perf).not.toHaveBeenCalled();
  });
});

describe('clock: start time inside the range', () => {
  const make = () => createClock({ initialTime: 0, startTime: 40, endTime: 100, rate: 2 });

  it('starts and resets at the start time', () => {
    const c = make();
    expect(c.time).toBe(40);
    expect(c.startTime).toBe(40);
    c.play();
    c.advance(5);
    c.reset();
    expect(c.time).toBe(40);
    expect(c.state).toBe('stopped');
  });

  it('can still seek before the start time, down to the initial time', () => {
    const c = make();
    c.seek(10);
    expect(c.time).toBe(10);
    c.seek(-5);
    expect(c.time).toBe(0);
  });

  it('counts frames from the start time', () => {
    expect(make().timeOfFrame(30, 60)).toBe(41);
  });

  it('defaults to the initial time and rejects a start outside the range', () => {
    expect(createClock({ initialTime: 5 }).startTime).toBe(5);
    for (const startTime of [-1, 100, 101, NaN]) {
      expect(() => createClock({ initialTime: 0, startTime, endTime: 100 })).toThrow(RangeError);
    }
  });
});

describe('clock: moving the end time', () => {
  it('lets time run past the old end and finishes at the new one', () => {
    const c = createClock({ endTime: 10 });
    c.seek(9);
    c.play();
    c.setEndTime(20);
    expect(c.endTime).toBe(20);
    c.advance(5);
    expect(c.time).toBe(14);
    expect(c.finished).toBe(false);
  });

  it('shortening the end below the current time clamps and finishes', () => {
    const c = createClock({ endTime: 20 });
    c.seek(15);
    c.setEndTime(10);
    expect(c.time).toBe(10);
    expect(c.finished).toBe(true);
    c.setEndTime(30);
    expect(c.finished).toBe(false);
  });

  it('notifies subscribers and rejects an end not after the initial time', () => {
    const c = createClock({ initialTime: 5, endTime: 10 });
    const seen = vi.fn();
    c.subscribe(seen);
    c.setEndTime(12);
    expect(seen).toHaveBeenCalled();
    for (const t of [5, 4, NaN]) expect(() => c.setEndTime(t)).toThrow(RangeError);
  });
});
