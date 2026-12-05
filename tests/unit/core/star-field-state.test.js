import { describe, it, expect } from 'vitest';
import {
  CLASSES,
  DURATION,
  ELIGIBILITY,
  ERUPTION,
  FLICKER,
  MOON,
  SCATTER,
  SHAPES,
  STAR_COUNT,
  STAR_DETECTION,
  STATUSES,
  createSceneClock,
  createSession,
  createStars,
  dipShape,
  eligibleObjects,
  frameState,
  moonSeparation,
  moonShape,
  nextStep,
  sceneState,
  starObjects,
} from '../../../site/lib/core/star-field-state.js';

const SEED = 20261217;
const IMAGE = { width: 480, height: 480 };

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
const of = (kind, set = stars()) => set.find((star) => star.kind === kind);
/**
 * Each dip of a star: the day its planet's transit begins, its corners from that day, and the days
 * the dip itself begins and ends, which a moon ahead of its planet or behind it moves (A63).
 */
const dipsOf = (star) =>
  startsOf(star).map((at, n) => {
    const shape = dipShape(star, n);
    return { at, shape, start: at + shape[0].t, end: at + shape.at(-1).t };
  });
/** The middle of the full part of the nth dip of a star, days. */
const middleOf = (star, n = 0) => {
  const [from, to] = dipShape(star).filter((corner) => corner.level === 1);
  return startsOf(star)[n] + (from.t + to.t) / 2;
};
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** The value of a recorded curve at a time, by straight lines between its points. */
function along(curve, t, key) {
  const i = curve.findIndex((point) => point.t >= t);
  if (i === 0) return curve[0][key];
  const [a, b] = [curve[i - 1], curve[i]];
  return a[key] + ((b[key] - a[key]) * (t - a.t)) / (b.t - a.t);
}

describe('star field: the numbers of the illustration', () => {
  it('are a run of 400 days and seven stars (A15, A47)', () => {
    expect(DURATION).toBe(400);
    expect(STAR_COUNT).toBe(7);
    expect(ELIGIBILITY).toEqual({
      rank: 40,
      comparable: 0.25,
      clearance: 8,
      margin: 45,
      spacing: 75,
      side: 9,
    });
  });

  it('has classes of periods and of dip lengths that do not overlap in period (A44, A46, A47)', () => {
    expect(
      CLASSES.map(({ kind, period, length, depths }) => [kind, period, length, depths]),
    ).toEqual([
      ['short', [30, 36], [6.5, 7.5], [0.6, 0.58]],
      ['moon', [76, 100], [16, 19], [0.54]],
      ['rings', [52, 68], [12.5, 13], [0.52]],
      ['variable', [38, 46], [8, 9.5], [0.5]],
      ['twice', [200, 240], [13, 15], [0.47]],
      ['year', [350, 380], [18, 22], [0.44]],
    ]);
    const ranges = CLASSES.map((rule) => rule.period).sort(([a], [b]) => a - b);
    for (let i = 1; i < ranges.length; i++) expect(ranges[i][0]).toBeGreaterThan(ranges[i - 1][1]);
    expect(CLASSES.filter((rule) => rule.swing).map((rule) => [rule.kind, rule.swing])).toEqual([
      ['variable', { amplitude: 0.18, cycles: [6, 7] }],
    ]);
  });

  it('draws moderate dips, about half the light, in the order of the planets (A43)', () => {
    const depths = CLASSES.flatMap((rule) => rule.depths);
    expect(Math.min(...depths)).toBeGreaterThanOrEqual(0.4);
    expect(Math.max(...depths)).toBeLessThanOrEqual(0.6);
    expect(depths).toEqual([...depths].sort((a, b) => b - a));
  });

  it('states the limits against flicker and a scatter far below the shallowest dip (A44, A45)', () => {
    expect(FLICKER).toEqual({ share: 0.25, perSecond: 2 });
    expect(SCATTER).toEqual({ step: 2, most: 0.03 });
    expect(SCATTER.most * 10).toBeLessThan(Math.min(...CLASSES.flatMap((rule) => rule.depths)));
  });

  it('calls the shared detection with the values chosen for this picture (A32)', () => {
    expect(STAR_DETECTION).toEqual({ tileSize: 64, threshold: 110, minArea: 8 });
  });
});

describe('star field: the shapes of a dip', () => {
  const corners = (kind) =>
    dipShape({ kind, length: 100 }).map(({ t: day, level }) => [day, level]);
  const rounded = (list) => list.map((pair) => pair.map((v) => Math.round(v * 1e9) / 1e9));

  it('is sloping down, a flat bottom, sloping up (A44)', () => {
    for (const kind of ['short', 'variable', 'twice', 'year']) {
      expect(rounded(corners(kind)), kind).toEqual([
        [0, 0],
        [27, 1],
        [73, 1],
        [100, 0],
      ]);
    }
  });

  it('keeps no fixed shape for the planet with a moon (A63)', () => {
    expect(Object.keys(SHAPES)).toEqual(['plain', 'rings']);
  });

  it('has a shallow shoulder before and after the full dip of the planet with rings (A59)', () => {
    expect(rounded(corners('rings'))).toEqual([
      [0, 0],
      [5, 0.35],
      [29, 0.35],
      [36, 1],
      [64, 1],
      [71, 0.35],
      [95, 0.35],
      [100, 0],
    ]);
  });
});

describe('star field: the planet with a large moon (A63)', () => {
  /** A dip of a plain planet with the moon's ramps, in shares of the planet's crossing. */
  const crossing = (x) => Math.max(0, Math.min(1, x / MOON.ramp, (1 - x) / MOON.ramp));
  /** The planet's dip, and the moon's small one where it reaches beyond it. */
  const expected = (x, separation) =>
    Math.max(crossing(x), MOON.step * crossing(x - separation * MOON.reach));
  const levelAt = (shape, x) => {
    const i = shape.findIndex(([at]) => at >= x);
    if (i <= 0) return 0;
    const [[a, low], [b, high]] = [shape[i - 1], shape[i]];
    return low + ((high - low) * (x - a)) / (b - a);
  };

  it('has a moon on a stated illustrative orbit, its period no part of the planet’s', () => {
    expect(MOON).toEqual({ orbits: 2.4, phase: 0.4, reach: 0.75, ramp: 0.12, step: 1 / 3 });
    expect(Number.isInteger(MOON.orbits)).toBe(false);
    [0.5878, -0.9511, 0.9511, -0.5878, 0].forEach((separation, n) => {
      expect(moonSeparation(n)).toBeCloseTo(separation, 4);
    });
    expect(moonSeparation(4)).toBe(0);
  });

  it('adds the moon’s dip to the planet’s where they do not overlap, whatever the separation', () => {
    for (const separation of [0, 0.02, -0.02, 0.1, 0.3, -0.59, 0.59, 0.95, -0.95, 1, -1]) {
      const shape = moonShape(separation);
      const days = shape.map(([x]) => x);
      expect(days).toEqual([...days].sort((a, b) => a - b));
      for (let x = -1; x <= 2; x += 0.001) {
        expect(levelAt(shape, x), `${separation} ${x}`).toBeCloseTo(expected(x, separation), 9);
      }
      // One dip: between its beginning and its end the star never has all its light.
      for (let i = 1; i < shape.length - 1; i++) expect(shape[i][1]).toBeGreaterThan(0);
    }
    expect(moonShape(0)).toEqual([
      [0, 0],
      [0.12, 1],
      [0.88, 1],
      [1, 0],
    ]);
  });

  /** On which side of the planet's dip the step stands, and how long it holds, days. */
  const stepOf = (shape) => {
    const flat = shape.findIndex(
      (c, i) =>
        i > 0 && Math.abs(c.level - 1 / 3) < 1e-9 && Math.abs(shape[i - 1].level - 1 / 3) < 1e-9,
    );
    if (flat < 0) return { side: 'none', days: 0 };
    const full = shape.findIndex((corner) => corner.level === 1);
    return { side: flat < full ? 'before' : 'after', days: shape[flat].t - shape[flat - 1].t };
  };

  it('shows a step after, one before, none, and two clearly different lengths in the run', () => {
    const star = of('moon');
    const steps = dipsOf(star).map(({ shape }) => stepOf(shape));
    expect(steps.map((step) => step.side)).toEqual(['after', 'before', 'after', 'before', 'none']);
    const days = steps.map((step) => step.days);
    expect(days[2]).toBeGreaterThan(1.5 * days[0]);
    expect(days[1]).toBeCloseTo(days[2], 9);
    expect(days[0]).toBeGreaterThan(2);
  });

  it('keeps the planet’s transits strictly periodic and its crossing the same', () => {
    const star = of('moon');
    const crossingDays = star.length / (1 + MOON.reach);
    for (const [n, { at, shape }] of dipsOf(star).entries()) {
      expect(at).toBeCloseTo(star.first + n * star.period, 9);
      const full = shape.filter((corner) => corner.level === 1);
      expect(full.map((corner) => corner.t)).toEqual([
        MOON.ramp * crossingDays,
        (1 - MOON.ramp) * crossingDays,
      ]);
      const middle = state(at + crossingDays / 2).stars[star.number - 1];
      expect(middle.brightness).toBeCloseTo(1 - star.depth, 9);
      expect(shape.at(-1).t - shape[0].t).toBeLessThanOrEqual(star.length + 1e-9);
    }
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
  it('keeps the accepted values of the seed, with a plain star dipping first (A52, A53)', () => {
    const all = stars();
    expect(all.map(({ kind, period, depth }) => [kind, period, depth])).toEqual([
      ['twice', 230, 0.47],
      ['variable', 44.9, 0.5],
      ['moon', 77.1, 0.54],
      ['year', 357.7, 0.44],
      ['rings', 58.6, 0.52],
      ['short', 30, 0.6],
      ['short', 33.2, 0.58],
    ]);
    expect(all.map((star) => star.first)).toEqual([10.6, 25.1, 47.8, 60.7, 75.6, 108.5, 121.6]);
    expect(all.map((star) => star.length)).toEqual([13.1, 9.2, 16.7, 19.3, 12.6, 7.3, 7.3]);
    expect(all[3].eruption).toEqual({ at: 249.3, length: 30.4, height: 0.15 });
    expect(of('variable').swing).toEqual({ amplitude: 0.18, period: 400 / 6 });
  });

  it('numbers the seven stars in the order of their discovery (A64)', () => {
    const drawn = stars();
    expect(drawn.map((star) => star.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const firsts = drawn.map((star) => star.first);
    expect(firsts).toEqual([...firsts].sort((a, b) => a - b));
    expect(of('year', drawn).first).toBeLessThan(DURATION / 3);
  });

  it('chooses seven of the eligible objects, apart from one another', () => {
    const objects = grid();
    const chosen = stars();
    expect(chosen).toHaveLength(7);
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
    const places = (set) => set.map(({ x, y }) => [x, y]);
    expect(places(createStars(grid(), { ...IMAGE, seed: SEED + 7 }))).not.toEqual(places(stars()));
  });

  it('refuses a detection result that cannot give seven stars', () => {
    expect(() => createStars(grid().slice(0, 6), { ...IMAGE, seed: SEED })).toThrow(RangeError);
  });
});

describe('star field: the classes, for any seed', () => {
  const seeds = Array.from({ length: 150 }, (_, i) => i);
  const many = seeds.map((seed) => createStars(grid(), { ...IMAGE, seed }));
  const range = (value, [from, to]) => {
    expect(value).toBeGreaterThanOrEqual(from);
    expect(value).toBeLessThanOrEqual(to);
  };

  it('draws the stars of each class within its ranges, each with a length of its own (A44)', () => {
    for (const set of many) {
      for (const rule of CLASSES) {
        const mine = set.filter((star) => star.kind === rule.kind);
        expect(mine).toHaveLength(rule.depths.length);
        expect(mine.map((star) => star.depth).sort()).toEqual([...rule.depths].sort());
        for (const star of mine) {
          range(star.period, rule.period);
          // A first dip may have been exchanged with that of a plain star (A52).
          range(star.first, rule.kind === 'year' ? rule.first : [10, 150]);
          range(star.length, rule.length);
        }
      }
      const [a, b] = set.filter((star) => star.kind === 'short');
      expect(Math.abs(a.period - b.period)).toBeGreaterThanOrEqual(2.999);
      expect(new Set(set.map((star) => star.length)).size).toBeGreaterThanOrEqual(5);
      for (const star of set.filter((s) => s.kind === 'short')) {
        expect(startsOf(star).length).toBeGreaterThanOrEqual(7);
      }
      for (const kind of ['moon', 'rings', 'variable']) {
        expect(startsOf(of(kind, set)).length).toBeGreaterThanOrEqual(3);
      }
      expect(startsOf(of('twice', set))).toHaveLength(2);
      expect(startsOf(of('year', set))).toHaveLength(1);
    }
  });

  it('gives only the variable star a variation, whole cycles of it in the run (A47)', () => {
    for (const set of many) {
      for (const star of set) {
        if (star.kind !== 'variable') {
          expect(star.swing).toBeNull();
          continue;
        }
        expect(star.swing.amplitude).toBe(0.18);
        expect([6, 7].map((n) => 400 / n)).toContain(star.swing.period);
        // Its own period is far from a whole multiple of the planet's: the two repeat differently.
        const over = (star.swing.period / star.period) % 1;
        range(over, [0.25, 0.75]);
      }
    }
  });

  it('lets a plain star be the first to dip, for any seed (A52)', () => {
    for (const set of many) expect(['moon', 'variable', 'rings']).not.toContain(set[0].kind);
  });

  it('lets no two first dips come together, and numbers the stars by them (A64)', () => {
    for (const set of many) {
      expect(set.map((star) => star.number)).toEqual([1, 2, 3, 4, 5, 6, 7]);
      const firsts = set.map((star) => star.first);
      for (let i = 1; i < firsts.length; i++) {
        expect(firsts[i] - firsts[i - 1]).toBeGreaterThanOrEqual(11.999);
      }
      // The star that dims once dims early, but not before the plain first star (A60).
      expect(of('year', set).first).toBeLessThanOrEqual(DURATION / 3);
      expect(of('year', set).first).toBeGreaterThan(set[0].first);
    }
  });

  it('gives only the star that dims once an eruption, long after its dip, over before the end (A61)', () => {
    for (const set of many) {
      for (const star of set) {
        if (star.kind !== 'year') {
          expect(star.eruption).toBeNull();
          continue;
        }
        const { at, length, height } = star.eruption;
        range(at, ERUPTION.at);
        range(length, ERUPTION.length);
        expect(height).toBe(ERUPTION.height);
        expect(at - (star.first + star.length)).toBeGreaterThanOrEqual(100);
        expect(at + length).toBeLessThanOrEqual(399);
      }
    }
  });

  it('lets no dip overlap the last day: every dip is over when the run ends', () => {
    for (const set of many) {
      for (const star of set) {
        for (const { at, end } of dipsOf(star)) {
          expect(Math.max(end, at + star.length * 0.5)).toBeLessThanOrEqual(399 + 1e-9);
        }
      }
    }
  });

  it('lets no star flicker: at 20 days a second (A23, A44)', () => {
    for (const set of many) {
      for (const star of set) {
        expect(star.length / star.period).toBeLessThanOrEqual(FLICKER.share + 1e-9);
        expect(20 / star.period).toBeLessThanOrEqual(FLICKER.perSecond);
      }
    }
  });
});

describe('star field: dips', () => {
  it('follows the shape of its kind, to the depth of the star, at every dip', () => {
    for (const star of stars()) {
      for (const { at, shape, start, end } of dipsOf(star)) {
        for (let i = 1; i < shape.length; i++) {
          const day = at + (shape[i - 1].t + shape[i].t) / 2;
          const share = (shape[i - 1].level + shape[i].level) / 2;
          const now = state(day).stars[star.number - 1];
          expect(now.share, `${star.kind} ${day}`).toBeCloseTo(share, 9);
          expect(now.dimmed).toBe(true);
          expect(now.brightness).toBeCloseTo(1 - now.variation - star.depth * share, 9);
        }
        expect(state(start - 0.001).stars[star.number - 1].dimmed).toBe(false);
        expect(state(end + 0.001).stars[star.number - 1].dimmed).toBe(false);
      }
    }
  });

  it('holds the shoulders of the rings before and after the full dip (A59)', () => {
    const star = of('rings');
    const shape = dipShape(star);
    const at = (day) => state(startsOf(star)[0] + day).stars[star.number - 1].brightness;
    for (const i of [1, 5]) {
      expect(at((shape[i].t + shape[i + 1].t) / 2)).toBeCloseTo(1 - star.depth * 0.35, 9);
    }
    expect(at((shape[3].t + shape[4].t) / 2)).toBeCloseTo(1 - star.depth, 9);
  });

  it('brightens suddenly and returns slowly in the eruption, which is no dip (A61)', () => {
    expect(ERUPTION).toEqual({
      at: [200, 260],
      length: [28, 34],
      height: 0.15,
      shape: [
        [0, 0],
        [0.06, 1],
        [0.2, 0.55],
        [0.4, 0.28],
        [0.65, 0.1],
        [1, 0],
      ],
    });
    const star = of('year');
    const { at, length, height } = star.eruption;
    const now = (time) => state(time).stars[star.number - 1];
    expect(now(at - 0.01)).toMatchObject({ flare: 0, brightness: 1, erupted: false });
    const peak = now(at + 0.06 * length);
    expect(peak.flare).toBeCloseTo(height, 9);
    expect(peak.brightness).toBeCloseTo(1 + height, 9);
    // A fast rise, a slow decline, back at the level.
    let last = peak.brightness;
    for (let day = 0.07; day <= 1.0001; day += 0.01) {
      const { brightness } = now(at + day * length);
      expect(brightness).toBeLessThanOrEqual(last + 1e-12);
      last = brightness;
    }
    expect(now(at + length + 0.01)).toMatchObject({ flare: 0, brightness: 1, erupted: true });
    // No dip: no change of state, nothing discovered, nothing dimmed.
    for (const time of [at - 1, at + 1, at + length / 2, 400]) {
      expect(now(time)).toMatchObject({ status: 'one', dimmed: false, share: 0 });
      expect(state(time).discovered).toBe(7);
    }
    expect(state(400).stars.filter((one) => one.flare !== 0)).toEqual([]);
  });

  it('varies the variable star smoothly on its own period, and adds the dips to it (A47)', () => {
    // Several hundred whole scenes: the stars are chosen once and each sample is computed once,
    // and the test has more than the usual time, which a busy machine has needed.
    const set = stars();
    const star = of('variable', set);
    const at = (time) => sceneState(set, time).stars[star.number - 1];
    const { amplitude, period } = star.swing;
    expect(at(0).brightness).toBe(1);
    expect(at(400).brightness).toBeCloseTo(1, 9);
    for (let time = 0.37; time < 400; time += 1.9) {
      const own = (amplitude * (1 - Math.cos((2 * Math.PI * time) / period))) / 2;
      const now = at(time);
      expect(now.variation).toBeCloseTo(own, 9);
      expect(now.brightness).toBeCloseTo(1 - own - star.depth * now.share, 9);
    }
    // A variation alone is no dip: it changes neither the state of the star nor its discovery.
    expect(at(star.first - 0.5)).toMatchObject({ dimmed: false, discovered: false, status: null });
    expect(at(star.first - 0.5).variation).toBeGreaterThanOrEqual(0);
    for (const other of sceneState(set, 100).stars) {
      if (other.kind !== 'variable') expect(other.variation).toBe(0);
    }
  }, 30_000);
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

  it('discovers a star when its first dip has begun, in the order of the numbers (A64)', () => {
    for (const star of stars()) {
      expect(state(star.first).discovered).toBe(star.number - 1);
      expect(state(star.first + 0.001).discovered).toBe(star.number);
    }
    expect(state(400).discovered).toBe(7);
  });

  it('records a curve from the moment of discovery up to now', () => {
    const [first] = stars();
    const star = state(100).stars[0];
    // At the start of its first dip a star has lost nothing but what its own variation takes.
    const atStart = 1 - state(first.first).stars[0].variation;
    expect(star.curve[0]).toMatchObject({ t: first.first, brightness: atStart });
    expect(star.curve.at(-1)).toMatchObject({ t: 100, brightness: star.brightness });
    const times = star.curve.map((point) => point.t);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    for (let i = 1; i < times.length; i++) expect(times[i] - times[i - 1]).toBeLessThanOrEqual(2);
  });

  it('dims a star on the image exactly as its curve says, dip for dip (SIM-016.8)', () => {
    const chosen = stars();
    const whole = sceneState(chosen, DURATION).stars;
    for (let i = 0; i <= 2000; i++) {
      const time = i / 5 + 0.03;
      if (time > DURATION) break;
      for (const [index, star] of sceneState(chosen, time).stars.entries()) {
        if (!star.discovered) continue;
        const model = along(whole[index].curve, time, 'brightness');
        // Straight lines between points two days apart follow the smooth variation this closely.
        expect(Math.abs(model - star.brightness)).toBeLessThan(0.002);
        // What the curve loses beyond the star's own variation is a dip, and the picture shows it.
        const dip = 1 - star.variation + star.flare - model;
        if (dip > 0.004) expect(star.dimmed).toBe(true);
        if (!star.dimmed) expect(dip).toBeLessThan(0.002);
        expect(star.curve.at(-1).brightness).toBeCloseTo(star.brightness, 9);
      }
    }
  });

  it('scatters the recorded curve a little, the same on every run, and nothing else (A45)', () => {
    const whole = state(400).stars;
    for (const star of whole) {
      const off = star.curve.map((point) => point.recorded - point.brightness);
      expect(Math.max(...off.map(Math.abs))).toBeLessThanOrEqual(SCATTER.most);
      expect(Math.max(...off.map(Math.abs))).toBeGreaterThan(SCATTER.most / 2);
      // A point once recorded stays as it is while the run goes on.
      const earlier = state(250).stars[star.number - 1].curve.slice(0, -1);
      expect(earlier).toEqual(star.curve.slice(0, earlier.length));
    }
    expect(state(400)).toEqual(state(400));
    const scatters = whole.map((star) => JSON.stringify(star.scatter));
    expect(new Set(scatters).size).toBe(7);
    // The brightness that drives the picture carries no scatter.
    for (const star of state(399.5).stars) {
      if (star.kind !== 'variable') expect(star.brightness).toBe(1);
    }
  });

  it('selects a discovered star only', () => {
    expect(state(stars()[1].first + 1, 2).selected).toBe(2);
    expect(state(stars()[2].first, 3).selected).toBeNull();
  });
});

describe('star field: the three states (A17)', () => {
  it('are one dip, candidate and confirmed repetition', () => {
    expect(STATUSES).toEqual(['one', 'candidate', 'repeated']);
  });

  it('change at the start of the first, second and third dip, and stay', () => {
    for (const star of stars()) {
      const starts = dipsOf(star).map((dip) => dip.start);
      const at = (time) => state(time).stars[star.number - 1].status;
      expect(at(starts[0])).toBeNull();
      starts.slice(0, 3).forEach((start, i) => {
        expect(at(start + 0.001), `star ${star.number} dip ${i + 1}`).toBe(STATUSES[i]);
        if (i) expect(at(start - 0.001)).toBe(STATUSES[i - 1]);
      });
      expect(at(400)).toBe(STATUSES[Math.min(starts.length, 3) - 1]);
    }
  });
});

describe('star field: time', () => {
  it('runs twenty days in a second and finishes after the run', () => {
    const clock = createSceneClock();
    expect([clock.initialTime, clock.endTime, clock.rate]).toEqual([0, 400, 20]);
  });

  it('steps to the next change of state of any star, then to the end (A19)', () => {
    const chosen = stars();
    const shown = (time) => sceneState(chosen, time).stars.map((star) => star.status);
    const seen = [shown(0)];
    let time = 0;
    for (let i = 0; time < 400 && i < 40; i++) {
      const next = nextStep(chosen, time);
      expect(next).toBeGreaterThan(time);
      if (next < 400) expect(shown(next), String(next)).not.toEqual(shown(time));
      time = next;
      seen.push(shown(time));
    }
    expect(time).toBe(400);
    // No change of state is passed over.
    for (const star of chosen) {
      const states = [...new Set(seen.map((row) => row[star.number - 1]))];
      expect(states).toEqual([null, ...STATUSES.slice(0, Math.min(startsOf(star).length, 3))]);
    }
    expect(nextStep(chosen, 0)).toBeCloseTo(middleOf(chosen[0]), 9);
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
    expect(session.getState().stars[0].share).toBeCloseTo(1, 9); // the middle of its full part
    session.select(1);
    expect(session.getState().selected).toBeNull();
    session.select(1);
    session.reset();
    expect(session.getState()).toEqual(state(0));
    expect(told).toBeGreaterThanOrEqual(5);
  });

  it('forgets the open star when time goes back before its discovery (A51)', () => {
    const chosen = stars();
    const clock = createSceneClock();
    const session = createSession({ stars: chosen, clock });
    clock.seek(100);
    session.select(3);
    expect(session.getState().selected).toBe(3);
    clock.seek(20);
    expect(session.getState().selected).toBeNull();
    // It stays closed when the run reaches the star again: only the learner opens a row.
    clock.seek(100);
    expect(session.getState().selected).toBeNull();
  });

  it('reproduces video frame n exactly, without a live clock', () => {
    const chosen = stars();
    expect(frameState(chosen, {}, 90, 30)).toEqual(sceneState(chosen, 60));
    expect(frameState(chosen, { time: 390 }, 90, 30)).toEqual(sceneState(chosen, 400));
  });
});
