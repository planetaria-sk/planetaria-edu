import { describe, it, expect } from 'vitest';
import {
  CLASSES,
  DIP,
  DIP_LENGTH,
  DURATION,
  ELIGIBILITY,
  STAR_COUNT,
  STAR_DETECTION,
  STATUSES,
  createSceneClock,
  createSession,
  createStars,
  eligibleObjects,
  frameState,
  nextStep,
  sceneState,
  starObjects,
} from '../../../site/lib/core/star-field-state.js';

const SEED = 20261217;
const IMAGE = { width: 480, height: 480 };

/**
 * The six stars of the seed (A15, A16, A23): the first set drawn from it that meets every
 * condition, in the order of the first dips. A record of what the drawing gives, not a validation.
 */
const TIMES = [
  { number: 1, kind: 'twice', period: 214.9, first: 23.7, depth: 0.82 },
  { number: 2, kind: 'middle', period: 93.1, first: 48.2, depth: 0.86 },
  { number: 3, kind: 'middle', period: 62, first: 69.1, depth: 0.86 },
  { number: 4, kind: 'short', period: 10.5, first: 120.8, depth: 0.9 },
  { number: 5, kind: 'short', period: 12.3, first: 144.5, depth: 0.92 },
  { number: 6, kind: 'year', period: 353.8, first: 354.9, depth: 0.78 },
];
const NUMBERS = TIMES.map((star) => star.number);
/** The starts of a star's dips within the 400 days. */
const startsOf = ({ first, period }) =>
  Array.from({ length: Math.ceil((400 - first) / period) }, (_, n) => first + n * period);

/**
 * A made-up detection result in order of rank: a regular grid of well separated objects, so that
 * every rule can be broken one at a time.
 */
const grid = () =>
  Array.from({ length: 36 }, (_, i) => ({
    x: 60 + 70 * (i % 6),
    y: 60 + 70 * Math.floor(i / 6),
    area: 20,
    width: 5,
    height: 5,
    brightness: 1000 - i,
  }));

const stars = () => createStars(grid(), { ...IMAGE, seed: SEED });
const state = (time, selected) => sceneState(stars(), time, selected);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** The value of a recorded curve at a time, by straight lines between its points. */
function along(curve, t) {
  const i = curve.findIndex((point) => point.t >= t);
  if (i === 0) return curve[0].brightness;
  const [a, b] = [curve[i - 1], curve[i]];
  return a.brightness + ((b.brightness - a.brightness) * (t - a.t)) / (b.t - a.t);
}

describe('star field: the numbers of the illustration', () => {
  it('are a run of 400 days, six stars and dips two days long (A15, A23)', () => {
    expect(DURATION).toBe(400);
    expect(STAR_COUNT).toBe(6);
    expect(DIP).toEqual({ fall: 0.4, flat: 1.2, rise: 0.4 });
    expect(DIP_LENGTH).toBeCloseTo(2, 12);
    expect(ELIGIBILITY).toEqual({
      rank: 40,
      comparable: 0.25,
      clearance: 8,
      margin: 45,
      spacing: 75,
      side: 9,
    });
  });

  it('has one class of period for each kind of illustrative planet, deepest first (A16)', () => {
    expect(CLASSES).toEqual([
      { kind: 'short', period: [10, 13], apart: 1.5, first: [10, 150], depths: [0.92, 0.9] },
      { kind: 'middle', period: [20, 100], apart: 20, first: [10, 90], depths: [0.86, 0.86] },
      { kind: 'twice', period: [200, 240], apart: 0, first: [20, 50], depths: [0.82], dips: 2 },
      { kind: 'year', period: [350, 380], apart: 0, first: [300, 370], depths: [0.78], dips: 1 },
    ]);
  });

  it('draws every dip deep enough to be seen on a phone, in the order of the planets (A40)', () => {
    const depths = CLASSES.flatMap((rule) => rule.depths);
    expect(Math.min(...depths)).toBeGreaterThanOrEqual(0.75);
    expect(Math.max(...depths)).toBeLessThan(1); // the disc stays partly transparent (SIM-016.4)
    for (let i = 1; i < CLASSES.length; i++) {
      expect(Math.max(...CLASSES[i].depths)).toBeLessThan(Math.min(...CLASSES[i - 1].depths));
    }
  });

  it('calls the shared detection with the values chosen for this picture (A32)', () => {
    expect(STAR_DETECTION).toEqual({ tileSize: 64, threshold: 110, minArea: 8 });
  });
});

describe('star field: the objects of the detection', () => {
  it('stands every object in the middle of its box, in the same order (A12)', () => {
    const found = [
      { x: 129, y: 137, width: 10, height: 9, area: 44, brightness: 800 },
      { x: 20, y: 50, width: 13, height: 20, area: 120, brightness: 700 },
    ];
    expect(starObjects(found)).toEqual([
      { x: 134, y: 141.5, width: 10, height: 9, area: 44, brightness: 800 },
      { x: 26.5, y: 60, width: 13, height: 20, area: 120, brightness: 700 },
    ]);
    expect(found[0].x).toBe(129);
  });
});

describe('star field: which objects may dim', () => {
  it('drops an object whose box is longer than a single star on either side (A11)', () => {
    const objects = [
      { x: 100, y: 100, width: 9, height: 9, area: 50, brightness: 900 },
      { x: 200, y: 100, width: 10, height: 5, area: 40, brightness: 800 },
      { x: 300, y: 100, width: 5, height: 10, area: 40, brightness: 700 },
      { x: 400, y: 100, width: 3, height: 9, area: 20, brightness: 600 },
    ];
    expect(eligibleObjects(objects, IMAGE)).toEqual([objects[0], objects[3]]);
  });

  it('still counts a long object as a neighbour', () => {
    const objects = [
      { x: 100, y: 100, width: 12, height: 20, area: 150, brightness: 900 },
      { x: 106, y: 100, width: 5, height: 5, area: 20, brightness: 800 },
    ];
    expect(eligibleObjects(objects, IMAGE)).toEqual([]);
  });

  it('keeps objects of the first ranks only', () => {
    const many = Array.from({ length: 180 }, (_, i) => ({
      x: 60 + 25 * (i % 16),
      y: 60 + 25 * Math.floor(i / 16),
      area: 20,
      width: 5,
      height: 5,
      brightness: 1000 - i,
    }));
    expect(eligibleObjects(many, IMAGE)).toEqual(many.slice(0, 40));
  });

  it('drops an object near the edge', () => {
    const near = [
      { x: 44, y: 200, area: 20, width: 5, height: 5, brightness: 9 },
      { x: 200, y: 436, area: 20, width: 5, height: 5, brightness: 8 },
      { x: 45, y: 435, area: 20, width: 5, height: 5, brightness: 7 },
    ];
    expect(eligibleObjects(near, IMAGE)).toEqual([near[2]]);
  });

  it('drops an object with a neighbour of comparable brightness, whatever its rank', () => {
    const objects = [
      { x: 100, y: 100, area: 20, width: 5, height: 5, brightness: 1000 },
      { x: 106, y: 100, area: 20, width: 5, height: 5, brightness: 250 }, // comparable to the first, and the first to it
      { x: 300, y: 100, area: 20, width: 5, height: 5, brightness: 900 },
      { x: 306, y: 100, area: 20, width: 5, height: 5, brightness: 224 }, // too faint to disturb the third
      { x: 100, y: 300, area: 20, width: 5, height: 5, brightness: 800 },
      { x: 108, y: 300, area: 20, width: 5, height: 5, brightness: 800 }, // exactly at the clearance
    ];
    expect(eligibleObjects(objects, IMAGE)).toEqual([objects[2], objects[4], objects[5]]);
  });
});

describe('star field: the stars of the demonstration', () => {
  it('takes the first qualifying periods and first dips of the seed, numbered by first dip', () => {
    const drawn = stars().map(({ number, kind, period, first, depth }) => ({
      number,
      kind,
      period,
      first,
      depth,
    }));
    expect(drawn).toEqual(TIMES);
  });

  it('chooses six of the eligible objects, apart from one another', () => {
    const objects = grid();
    const chosen = stars();
    expect(chosen).toHaveLength(6);
    for (const star of chosen) {
      expect(objects).toContainEqual({
        x: star.x,
        y: star.y,
        area: star.area,
        width: star.width,
        height: star.height,
        brightness: star.brightness,
      });
      for (const other of chosen) {
        if (other !== star) expect(distance(star, other)).toBeGreaterThanOrEqual(75);
      }
    }
  });

  it('keeps chosen stars apart also where the eligible ones are close', () => {
    const close = Array.from({ length: 40 }, (_, i) => ({
      x: 50 + 20 * (i % 10),
      y: 50 + 90 * Math.floor(i / 10),
      area: 20,
      width: 5,
      height: 5,
      brightness: 1000 - i,
    }));
    const chosen = createStars(close, { ...IMAGE, seed: SEED });
    for (const a of chosen) {
      for (const b of chosen) if (a !== b) expect(distance(a, b)).toBeGreaterThanOrEqual(75);
    }
  });

  it('is the same on every run, and another seed gives another choice', () => {
    expect(stars()).toEqual(stars());
    expect(createStars(grid(), { ...IMAGE, seed: SEED + 7 })).not.toEqual(stars());
  });

  it('refuses a detection result that cannot give six stars', () => {
    expect(() => createStars(grid().slice(0, 5), { ...IMAGE, seed: SEED })).toThrow(RangeError);
  });
});

describe('star field: the classes, for any seed', () => {
  const seeds = Array.from({ length: 150 }, (_, i) => i);
  const many = seeds.map((seed) => createStars(grid(), { ...IMAGE, seed }));
  const range = (value, [from, to]) => {
    expect(value).toBeGreaterThanOrEqual(from);
    expect(value).toBeLessThanOrEqual(to);
  };

  it('draws two short, two middle, one that dips twice and one that dips once', () => {
    for (const set of many) {
      const of = (kind) => set.filter((star) => star.kind === kind);
      for (const rule of CLASSES) {
        expect(of(rule.kind)).toHaveLength(rule.depths.length);
        for (const star of of(rule.kind)) {
          range(star.period, rule.period);
          range(star.first, rule.first);
        }
      }
      expect(
        of('short')
          .map((star) => star.depth)
          .sort(),
      ).toEqual([0.9, 0.92]);
      expect(Math.abs(of('short')[0].period - of('short')[1].period)).toBeGreaterThanOrEqual(1.499);
      expect(Math.abs(of('middle')[0].period - of('middle')[1].period)).toBeGreaterThanOrEqual(
        19.999,
      );
      for (const star of of('short')) expect(startsOf(star).length).toBeGreaterThanOrEqual(20);
      for (const star of of('middle')) expect(startsOf(star).length).toBeGreaterThanOrEqual(3);
      expect(startsOf(of('twice')[0])).toHaveLength(2);
      expect(startsOf(of('year')[0])).toHaveLength(1);
    }
  });

  it('lets no two first dips come together, and numbers the stars by them', () => {
    for (const set of many) {
      const firsts = set.map((star) => star.first);
      expect(set.map((star) => star.number)).toEqual(NUMBERS);
      for (let i = 1; i < firsts.length; i++) {
        expect(firsts[i] - firsts[i - 1]).toBeGreaterThanOrEqual(11.999);
      }
    }
  });

  it('lets no dip overlap the last day: every star is normal when the run ends', () => {
    for (const set of many) {
      for (const star of set) {
        for (const start of startsOf(star)) expect(start + 2).toBeLessThanOrEqual(399 + 1e-9);
      }
    }
  });

  it('lets no star flicker: at 20 days a second (A23)', () => {
    for (const set of many) {
      for (const star of set) {
        expect(DIP_LENGTH / star.period).toBeLessThanOrEqual(0.25);
        expect(20 / star.period).toBeLessThanOrEqual(2);
      }
    }
  });
});

describe('star field: dips', () => {
  it('has the stated shape: falling, flat, rising, to the depth of the star', () => {
    const corners = [
      [23.7, 0],
      [23.9, 0.5],
      [24.1, 1],
      [25.3, 1],
      [25.5, 0.5],
      [25.7, 0],
      [238.6 + 1, 1],
      [100, 0],
    ];
    for (const [time, share] of corners) {
      const star = state(time).stars[0];
      expect(star.share, String(time)).toBeCloseTo(share, 9);
      expect(star.brightness, String(time)).toBeCloseTo(1 - 0.82 * share, 9);
      expect(star.dimmed, String(time)).toBe(share > 0);
    }
    expect(state(355.9).stars[5].brightness).toBeCloseTo(0.22, 9);
  });

  it('starts at first dip plus whole periods', () => {
    for (const times of TIMES) {
      for (const start of startsOf(times)) {
        expect(state(start - 0.001).stars[times.number - 1].dimmed).toBe(false);
        expect(state(start + 0.001).stars[times.number - 1].dimmed).toBe(true);
      }
    }
    expect(TIMES.map((star) => startsOf(star).length)).toEqual([2, 4, 6, 27, 21, 1]);
  });
});

describe('star field: the state', () => {
  it('is untouched at time 0: nothing discovered, nothing dimmed, no curve', () => {
    const start = state(0);
    expect(start.discovered).toBe(0);
    expect(start.selected).toBeNull();
    for (const star of start.stars) {
      expect(star).toMatchObject({ discovered: false, dimmed: false, share: 0, brightness: 1 });
      expect(star.curve).toEqual([]);
    }
  });

  it('refuses a time outside the run', () => {
    for (const time of [-0.001, 400.001, Number.NaN]) {
      expect(() => state(time)).toThrow(RangeError);
    }
  });

  it('discovers a star when its first dip has begun, in the order of the numbers', () => {
    for (const [time, count] of [
      [23.7, 0],
      [23.701, 1],
      [50, 2],
      [70, 3],
      [121, 4],
      [145, 5],
      [354.9, 5],
      [400, 6],
    ]) {
      const now = state(time);
      expect(now.discovered, String(time)).toBe(count);
      expect(now.stars.map((star) => star.discovered)).toEqual(NUMBERS.map((n) => n <= count));
    }
  });

  it('records a curve from the moment of discovery up to now', () => {
    const star = state(100).stars[0];
    expect(star.curve[0]).toEqual({ t: 23.7, brightness: 1 });
    expect(star.curve.at(-1)).toEqual({ t: 100, brightness: 1 });
    const times = star.curve.map((point) => point.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });

  it('dims a star on the image exactly while its curve is below normal', () => {
    const chosen = stars();
    const whole = sceneState(chosen, DURATION).stars;
    for (let i = 0; i <= 2000; i++) {
      const time = i / 5 + 0.03;
      if (time > DURATION) break;
      for (const [index, star] of sceneState(chosen, time).stars.entries()) {
        if (!star.discovered) continue;
        const recorded = along(whole[index].curve, time);
        expect(recorded).toBeCloseTo(star.brightness, 9);
        expect(star.dimmed).toBe(recorded < 1 - 1e-9);
        expect(star.curve.at(-1).brightness).toBeCloseTo(star.brightness, 9);
      }
    }
  });

  it('selects a discovered star only', () => {
    expect(state(50, 2).selected).toBe(2);
    expect(state(50, 3).selected).toBeNull();
  });
});

describe('star field: the three states (A17)', () => {
  const statuses = (time) => state(time).stars.map((star) => star.status);

  it('are one dip, candidate and confirmed repetition', () => {
    expect(STATUSES).toEqual(['one', 'candidate', 'repeated']);
  });

  it('change at the start of the first, second and third dip, and stay', () => {
    for (const times of TIMES) {
      const starts = startsOf(times);
      const at = (time) => statuses(time)[times.number - 1];
      expect(at(starts[0])).toBeNull();
      starts.slice(0, 3).forEach((start, i) => {
        expect(at(start + 0.001), `star ${times.number} dip ${i + 1}`).toBe(STATUSES[i]);
        if (i) expect(at(start - 0.001)).toBe(STATUSES[i - 1]);
      });
      expect(at(400)).toBe(STATUSES[Math.min(starts.length, 3) - 1]);
    }
  });

  it('show one star red early, one amber among green later, and so on to the end', () => {
    expect(statuses(30)).toEqual(['one', null, null, null, null, null]);
    expect(statuses(300)).toEqual([
      'candidate',
      'repeated',
      'repeated',
      'repeated',
      'repeated',
      null,
    ]);
    expect(statuses(400)).toEqual([
      'candidate',
      'repeated',
      'repeated',
      'repeated',
      'repeated',
      'one',
    ]);
  });
});

describe('star field: time', () => {
  it('runs twenty days in a second and finishes after the run', () => {
    const clock = createSceneClock();
    expect([clock.initialTime, clock.endTime, clock.rate]).toEqual([0, 400, 20]);
  });

  it('steps to the next change of state of any star, then to the end (A19)', () => {
    const chosen = stars();
    const steps = [];
    for (let time = 0; time < 400;) {
      const next = nextStep(chosen, time);
      const before = sceneState(chosen, time).stars.map((star) => star.status);
      const after = sceneState(chosen, next).stars.map((star) => star.status);
      expect(next).toBeGreaterThan(time);
      if (next < 400) expect(after, String(next)).not.toEqual(before);
      steps.push(next);
      time = next;
    }
    // Fifteen changes of state (2 + 3 + 3 + 3 + 3 + 1). Two pairs begin within a day of each
    // other and are shown by one step each: thirteen steps, and the end.
    expect(steps).toHaveLength(14);
    expect(steps[0]).toBeCloseTo(24.7, 9);
    expect(steps[1]).toBeCloseTo(49.2, 9);
    expect(steps.at(-2)).toBeCloseTo(355.9, 9);
    expect(steps.at(-1)).toBe(400);
    expect(nextStep(chosen, 400)).toBe(400);
  });

  it('keeps a session: step, choose, and reset to the initial state exactly', () => {
    const clock = createSceneClock();
    const session = createSession({ stars: stars(), clock });
    let told = 0;
    session.subscribe(() => (told += 1));
    session.select(1);
    expect(session.getState().selected).toBeNull();
    session.step();
    session.select(1);
    expect(session.getState().selected).toBe(1);
    expect(session.getState().stars[0].share).toBeCloseTo(1, 9);
    session.select(1);
    expect(session.getState().selected).toBeNull();
    session.select(1);
    session.reset();
    expect(session.getState()).toEqual(state(0));
    expect(told).toBeGreaterThanOrEqual(5);
  });

  it('reproduces video frame n exactly, without a live clock', () => {
    const chosen = stars();
    expect(frameState(chosen, {}, 90, 30)).toEqual(sceneState(chosen, 60));
    expect(frameState(chosen, { time: 390 }, 90, 30)).toEqual(sceneState(chosen, 400));
  });
});
