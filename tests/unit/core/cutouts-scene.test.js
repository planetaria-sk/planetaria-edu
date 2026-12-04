import { describe, it, expect } from 'vitest';
import {
  MARGIN,
  SHOWN,
  TAP_RADIUS,
  TIMING,
  createSceneClock,
  createSession,
  frameState,
  nearestRectangle,
  rectangleOf,
  rove,
  sceneState,
} from '../../../site/lib/core/cutouts-scene.js';

const start = (options = {}) => {
  const clock = createSceneClock();
  return { clock, session: createSession({ clock, count: SHOWN, ...options }) };
};
const run = (clock, seconds) => {
  for (let t = 0; t < seconds - 1e-9; t += 0.05) clock.advance(0.05);
};

describe('cut-outs scene: constants', () => {
  it('are the approved ones', () => {
    expect([SHOWN, MARGIN, TAP_RADIUS]).toEqual([24, 4, 22]);
    expect(TIMING.mark).toBeCloseTo(2.4, 12);
    expect(TIMING.markStep).toBe(0.1);
    expect(TIMING.flight).toBe(1);
    expect(TIMING.stagger).toBe(0.06);
    expect(TIMING.travel).toBeCloseTo(2.38, 12);
    expect(TIMING.end).toBeCloseTo(4.78, 12);
  });
});

describe('cut-outs scene: rectangles', () => {
  it('are the bounding box with the margin', () => {
    expect(rectangleOf({ x: 20, y: 30, width: 10, height: 8 }, 100, 100)).toEqual({
      x: 16,
      y: 26,
      width: 18,
      height: 16,
    });
  });

  it('stay inside the image', () => {
    expect(rectangleOf({ x: 1, y: 2, width: 97, height: 96 }, 100, 100)).toEqual({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });
  });
});

describe('cut-outs scene: state', () => {
  const at = (step, time) => sceneState({ step, time, count: SHOWN, chosen: null });

  it('shows nothing before the first button', () => {
    const state = at('none', 3);
    expect(state.phase).toBe('ready');
    expect(state.marks).toEqual(Array(SHOWN).fill(0));
    expect(state.flights).toEqual(Array(SHOWN).fill(0));
  });

  it('lets the rectangles appear one after another, in the order of rank', () => {
    const state = at('find', 0.25);
    expect(state.phase).toBe('marking');
    expect(state.marks[0]).toBe(1);
    expect(state.marks[1]).toBe(1);
    expect(state.marks[2]).toBeCloseTo(0.5, 9);
    expect(state.marks[3]).toBe(0);
    expect(state.flights.every((f) => f === 0)).toBe(true);
  });

  it('has every rectangle when the first step ends', () => {
    const state = at('find', TIMING.mark);
    expect(state.phase).toBe('marked');
    expect(state.marks).toEqual(Array(SHOWN).fill(1));
  });

  it('sends the copies one after another, each easing from its place to the library', () => {
    const early = at('save', TIMING.mark);
    expect(early.phase).toBe('travelling');
    expect(early.flights).toEqual(Array(SHOWN).fill(0));
    const middle = at('save', TIMING.mark + 0.5);
    expect(middle.flights[0]).toBeCloseTo(0.5, 9);
    expect(middle.flights[1]).toBeLessThan(middle.flights[0]);
    expect(middle.flights[9]).toBe(0);
    const quarter = at('save', TIMING.mark + 0.25);
    expect(quarter.flights[0]).toBeGreaterThan(0);
    expect(quarter.flights[0]).toBeLessThan(0.25);
    expect(middle.marks).toEqual(Array(SHOWN).fill(1));
  });

  it('has every copy in the library at the end, exactly', () => {
    const state = at('save', TIMING.end);
    expect(state.phase).toBe('filled');
    expect(state.flights).toEqual(Array(SHOWN).fill(1));
  });
});

describe('cut-outs scene: the steps', () => {
  it('starts ready and does not run by itself', () => {
    const { clock, session } = start();
    run(clock, 1);
    expect(session.getState()).toMatchObject({ phase: 'ready', chosen: null });
  });

  it('allows saving only after the marking has ended', () => {
    const { clock, session } = start();
    session.save();
    expect(session.getState().phase).toBe('ready');
    session.find();
    expect(session.getState().phase).toBe('marking');
    run(clock, 1);
    session.save();
    expect(session.getState().phase).toBe('marking');
    run(clock, 2);
    expect(session.getState().phase).toBe('marked');
    session.save();
    expect(session.getState().phase).toBe('travelling');
    run(clock, 3);
    expect(session.getState().phase).toBe('filled');
  });

  it('ignores a second press of either button', () => {
    const { clock, session } = start();
    session.find();
    run(clock, 1);
    session.find();
    expect(clock.time).toBeGreaterThan(0.9);
    run(clock, 2);
    session.save();
    run(clock, 1);
    const time = clock.time;
    session.save();
    session.find();
    expect(clock.time).toBe(time);
  });

  it('returns to the start from every state, and can run again', () => {
    for (const seconds of [0, 1, 3]) {
      const { clock, session } = start();
      session.find();
      run(clock, seconds);
      session.choose(2);
      session.reset();
      expect(session.getState()).toEqual(
        sceneState({ step: 'none', time: 0, count: SHOWN, chosen: null }),
      );
      expect(clock.time).toBe(0);
      session.find();
      run(clock, 3);
      expect(session.getState().phase).toBe('marked');
    }
    const { clock, session } = start();
    session.find();
    run(clock, 3);
    session.save();
    run(clock, 1);
    session.reset();
    expect(session.getState().phase).toBe('ready');
  });

  it('shows each result at once with reduced motion', () => {
    const { session } = start({ reducedMotion: true });
    session.find();
    expect(session.getState().phase).toBe('marked');
    session.save();
    expect(session.getState().phase).toBe('filled');
  });

  it('tells its listeners of every change', () => {
    const { clock, session } = start({ reducedMotion: true });
    let calls = 0;
    session.subscribe(() => calls++);
    session.find();
    expect(calls).toBeGreaterThan(0);
    const before = calls;
    session.choose(1);
    expect(calls).toBe(before + 1);
    session.clearChoice();
    expect(calls).toBe(before + 2);
    session.clearChoice();
    expect(calls).toBe(before + 2);
    expect(clock.finished).toBe(true);
  });
});

describe('cut-outs scene: choosing', () => {
  it('is possible once the rectangles are marked, and while the library is full', () => {
    const { clock, session } = start();
    session.choose(1);
    expect(session.getState().chosen).toBeNull();
    session.find();
    session.choose(1);
    expect(session.getState().chosen).toBeNull();
    run(clock, 3);
    session.choose(1);
    expect(session.getState().chosen).toBe(1);
    session.save();
    session.choose(5);
    expect(session.getState().chosen).toBeNull();
    run(clock, 3);
    session.choose(5);
    expect(session.getState().chosen).toBe(5);
  });

  it('lets go of the chosen object when the cut-outs are sent to the library (A6)', () => {
    for (const reducedMotion of [false, true]) {
      const { clock, session } = start({ reducedMotion });
      session.find();
      if (!reducedMotion) run(clock, 3);
      session.choose(2);
      session.save();
      expect(session.getState().chosen).toBeNull();
      if (!reducedMotion) run(clock, 3);
      expect(session.getState()).toMatchObject({ phase: 'filled', chosen: null });
    }
  });

  it('keeps the choice when the second button is not yet possible', () => {
    const { session } = start({ reducedMotion: true });
    session.find();
    session.save();
    session.choose(2);
    session.save();
    expect(session.getState().chosen).toBe(2);
  });

  it('clears when the same one is chosen again, and ignores numbers that do not exist', () => {
    const { session } = start({ reducedMotion: true });
    session.find();
    session.choose(0);
    session.choose(0);
    expect(session.getState().chosen).toBeNull();
    for (const bad of [-1, SHOWN, 1.5]) {
      session.choose(bad);
      expect(session.getState().chosen).toBeNull();
    }
  });

  const rects = [
    { x: 10, y: 10, width: 20, height: 20 },
    { x: 50, y: 10, width: 10, height: 10 },
    { x: 15, y: 15, width: 40, height: 40 },
  ];

  it('takes the rectangle under the pointer whose centre is nearest', () => {
    expect(nearestRectangle({ x: 18, y: 18 }, rects)).toBe(0);
    expect(nearestRectangle({ x: 34, y: 34 }, rects)).toBe(2);
  });

  it('takes a rectangle within the tap radius, and none farther away', () => {
    const one = [{ x: 100, y: 100, width: 8, height: 8 }];
    expect(nearestRectangle({ x: 104 + TAP_RADIUS, y: 104 }, one)).toBe(0);
    expect(nearestRectangle({ x: 105 + TAP_RADIUS, y: 104 }, one)).toBeNull();
    expect(nearestRectangle({ x: 0, y: 0 }, [])).toBeNull();
  });

  it('moves within a group by the arrow keys, Home and End, stopping at the ends', () => {
    expect(rove(3, 'ArrowRight', 24)).toBe(4);
    expect(rove(3, 'ArrowDown', 24)).toBe(4);
    expect(rove(3, 'ArrowLeft', 24)).toBe(2);
    expect(rove(3, 'ArrowUp', 24)).toBe(2);
    expect(rove(0, 'ArrowLeft', 24)).toBe(0);
    expect(rove(23, 'ArrowRight', 24)).toBe(23);
    expect(rove(7, 'Home', 24)).toBe(0);
    expect(rove(7, 'End', 24)).toBe(23);
    expect(rove(7, 'a', 24)).toBeNull();
  });
});

describe('cut-outs scene: video frames', () => {
  it('computes frame n of either step directly, reproducibly', () => {
    expect(frameState({ step: 'find' }, 15, 60)).toEqual(
      sceneState({ step: 'find', time: 0.25, count: SHOWN, chosen: null }),
    );
    expect(frameState({ step: 'save', chosen: 3 }, 30, 60)).toEqual(
      sceneState({ step: 'save', time: TIMING.mark + 0.5, count: SHOWN, chosen: 3 }),
    );
    expect(frameState({}, 100000, 30).phase).toBe('marked');
    expect(frameState({ step: 'save' }, 100000, 30).phase).toBe('filled');
    expect(frameState({ step: 'none' }, 5, 30).phase).toBe('ready');
  });
});
