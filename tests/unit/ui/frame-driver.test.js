import { describe, it, expect, vi, afterEach } from 'vitest';
import { createFrameDriver, MAX_DT } from '../../../site/lib/ui/frame-driver.js';
import { createClock } from '../../../site/lib/core/clock.js';

afterEach(() => vi.restoreAllMocks());

/** A controllable stand-in for requestAnimationFrame / cancelAnimationFrame. */
function fakeRaf() {
  let next = 1;
  const pending = new Map();
  return {
    raf: (cb) => {
      const id = next++;
      pending.set(id, cb);
      return id;
    },
    caf: (id) => pending.delete(id),
    get pendingCount() {
      return pending.size;
    },
    /** Delivers one frame with the given timestamp in milliseconds. */
    tick(ts) {
      const entries = [...pending.entries()];
      pending.clear();
      for (const [, cb] of entries) cb(ts);
    },
  };
}

function setup(options = {}) {
  const r = fakeRaf();
  const clock = { advance: vi.fn() };
  const driver = createFrameDriver({ clock, raf: r.raf, caf: r.caf, ...options });
  return { r, clock, driver };
}

describe('frame driver: the dt cap', () => {
  it('the cap is exported and is 0.1 s (a frame rate below 10 fps slows the clock, never jumps it)', () => {
    expect(MAX_DT).toBe(0.1);
  });

  it('a gap of 5 s (a backgrounded tab) advances the clock by exactly the cap', () => {
    const { r, clock, driver } = setup();
    driver.start();
    r.tick(1000);
    r.tick(6000);
    expect(clock.advance).toHaveBeenLastCalledWith(MAX_DT);
  });

  it('a custom cap is respected', () => {
    const { r, clock, driver } = setup({ maxDt: 0.05 });
    driver.start();
    r.tick(0);
    r.tick(1000);
    expect(clock.advance).toHaveBeenLastCalledWith(0.05);
  });

  it('a cap that is not a positive finite number throws RangeError', () => {
    for (const maxDt of [0, -1, NaN, Infinity]) {
      expect(() => setup({ maxDt })).toThrow(RangeError);
    }
  });
});

describe('frame driver: feeding the clock', () => {
  it('the first frame after start does not advance the clock', () => {
    const { r, clock, driver } = setup();
    driver.start();
    r.tick(123456);
    expect(clock.advance.mock.calls.every(([dt]) => dt === 0)).toBe(true);
  });

  it('later frames advance by the timestamp difference in seconds', () => {
    const { r, clock, driver } = setup();
    driver.start();
    r.tick(1000);
    r.tick(1016);
    expect(clock.advance).toHaveBeenLastCalledWith(0.016);
  });

  it('a timestamp that does not increase advances by 0, never a negative dt', () => {
    const { r, clock, driver } = setup();
    driver.start();
    r.tick(2000);
    r.tick(1990);
    expect(clock.advance).toHaveBeenLastCalledWith(0);
  });

  it('keeps requesting frames while started', () => {
    const { r, driver } = setup();
    driver.start();
    r.tick(0);
    expect(r.pendingCount).toBe(1);
    r.tick(16);
    expect(r.pendingCount).toBe(1);
  });

  it('calls onFrame with the dt that was applied', () => {
    const onFrame = vi.fn();
    const { r, driver } = setup({ onFrame });
    driver.start();
    r.tick(0);
    r.tick(10);
    expect(onFrame).toHaveBeenLastCalledWith(0.01);
  });

  it('drives a real clock: 60 frames at 60 fps advance it one second within 1e-9', () => {
    const r = fakeRaf();
    const clock = createClock();
    clock.play();
    const driver = createFrameDriver({ clock, raf: r.raf, caf: r.caf });
    driver.start();
    r.tick(5000);
    for (let n = 1; n <= 60; n++) r.tick(5000 + (n * 1000) / 60);
    expect(Math.abs(clock.time - 1)).toBeLessThan(1e-9);
  });
});

describe('frame driver: start and stop', () => {
  it('stop cancels the pending frame and no further advance happens', () => {
    const { r, clock, driver } = setup();
    driver.start();
    r.tick(0);
    driver.stop();
    expect(r.pendingCount).toBe(0);
    r.tick(16);
    expect(clock.advance.mock.calls.every(([dt]) => dt === 0)).toBe(true);
    expect(driver.running).toBe(false);
  });

  it('after a restart the first frame does not use a stale timestamp', () => {
    const { r, clock, driver } = setup();
    driver.start();
    r.tick(0);
    r.tick(16);
    driver.stop();
    clock.advance.mockClear();
    driver.start();
    r.tick(90000);
    expect(clock.advance.mock.calls.every(([dt]) => dt === 0)).toBe(true);
  });

  it('starting twice does not create two loops', () => {
    const { r, driver } = setup();
    driver.start();
    driver.start();
    expect(r.pendingCount).toBe(1);
    expect(driver.running).toBe(true);
  });

  it('stop on a driver that is not running does nothing', () => {
    const { driver } = setup();
    expect(() => driver.stop()).not.toThrow();
  });
});

describe('frame driver: determinism rules', () => {
  it('reads time only from the frame timestamp, never from Date.now or performance.now', () => {
    const now = vi.spyOn(Date, 'now');
    const perf = vi.spyOn(performance, 'now');
    const { r, driver } = setup();
    driver.start();
    r.tick(0);
    r.tick(16);
    expect(now).not.toHaveBeenCalled();
    expect(perf).not.toHaveBeenCalled();
  });
});
