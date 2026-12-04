import { describe, it, expect } from 'vitest';
import {
  FIELD,
  createSkyProjection,
  skyLayout,
  drawSkyScene,
} from '../../../site/lib/render/retrograde-sky-scene.js';
import { placeFixed } from '../../../site/lib/render/fixed-label.js';
import {
  computeState,
  defaultIndex,
  oppositionList,
} from '../../../site/lib/core/retrograde-state.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { directionFrom } from '../../../site/lib/physics/geocentric.js';
import { DAY } from '../_helpers/orbit.js';
import { recorder } from '../_helpers/recorder.js';

const RAD = Math.PI / 180;
// The sky box is 4:3 at every viewport: 1440, 1024, 768 and 390 px wide.
const SIZES = [573, 480, 736, 358].map((width) => ({ width, height: (width * 3) / 4 }));
const state = (days, extra = {}) =>
  computeState({ index: defaultIndex(), offset: days * DAY, ...extra });
// The room of the labels: the date label has two lines; wider than any date at 14 px.
const DATE = { width: 84, height: 34 };
const NAME = { width: 40, height: 18 };
/** The labels that must be wholly inside the chart. */
const KEPT = ['mars', 'station1', 'opposition', 'station2'];

const draw = (s, size = SIZES[0]) => {
  const { ctx, log } = recorder();
  const stars = generateStars({ seed: 1, ...size, count: 20 });
  drawSkyScene(ctx, s, size, stars);
  return log;
};

describe('sky view: scale', () => {
  it('shows 44 deg of longitude and 11 deg of latitude: latitude stretched 3 times', () => {
    expect(FIELD.longitude).toBeCloseTo(44 * RAD, 12);
    expect(FIELD.latitude).toBeCloseTo(11 * RAD, 12);
    const centre = { longitude: 150 * RAD, latitude: 3 * RAD };
    for (const size of SIZES) {
      const p = createSkyProjection(centre, size);
      const mid = p.toScreen(centre.longitude, centre.latitude);
      expect(mid).toEqual({ x: size.width / 2, y: size.height / 2 });
      const perLongitude = mid.x - p.toScreen(centre.longitude + RAD, centre.latitude).x;
      const perLatitude = mid.y - p.toScreen(centre.longitude, centre.latitude + RAD).y;
      // Longitude grows to the left, latitude upwards.
      expect(perLongitude).toBeCloseTo(size.width / 44, 9);
      expect(perLatitude / perLongitude).toBeCloseTo(3, 9);
    }
  });

  it('has ticks every 5 deg of longitude and 2 deg of latitude', () => {
    const { ticks } = skyLayout(state(0), SIZES[0]);
    expect(ticks.longitude.length).toBeGreaterThanOrEqual(8);
    expect(ticks.latitude.length).toBeGreaterThanOrEqual(5);
    for (const t of ticks.longitude) expect(t.value % 5).toBe(0);
    for (const t of ticks.latitude) expect(Math.abs(t.value % 2)).toBe(0);
    for (const t of ticks.longitude) {
      expect(t.value).toBeGreaterThanOrEqual(0);
      expect(t.value).toBeLessThan(360);
    }
  });

  it('draws the ecliptic when it lies in the field, as it does for every opposition', () => {
    oppositionList().forEach((_, index) => {
      const { ecliptic } = skyLayout(computeState({ index, offset: 0 }), SIZES[0]);
      expect(ecliptic?.y, `${index}`).toBeGreaterThan(0);
      expect(ecliptic.y).toBeLessThan(SIZES[0].height);
    });
  });

  it('leaves the ecliptic and its name out of a field that does not reach it', () => {
    const s = state(0);
    const away = { ...s, field: { ...s.field, latitude: 8 * RAD } };
    const l = skyLayout(away, SIZES[0]);
    expect(l.ecliptic).toBe(null);
    expect(l.labels.map((x) => x.name)).not.toContain('ecliptic');
  });
});

describe('sky view: the path and its marking', () => {
  it('is thin where Mars moves forwards and marked where it moves backwards', () => {
    const before = skyLayout(state(30), SIZES[0]);
    expect(before.backward).toEqual([]);
    expect(before.forward).toHaveLength(1);
    const during = skyLayout(state(100), SIZES[0]);
    expect(during.forward).toHaveLength(1);
    expect(during.forward[0].at(-1)).toEqual(during.backward[0]);
    const after = skyLayout(state(200), SIZES[0]);
    expect(after.forward).toHaveLength(2);
    expect(after.forward[1][0]).toEqual(after.backward.at(-1));
    // Backwards on the sky is to the right.
    expect(after.backward.at(-1).x).toBeGreaterThan(after.backward[0].x);
  });

  it('puts Mars at the end of the path, and the reached markers on it', () => {
    const l = skyLayout(state(200), SIZES[0]);
    expect(l.mars).toMatchObject({ x: l.forward[1].at(-1).x, y: l.forward[1].at(-1).y });
    expect(l.markers.map((m) => m.kind)).toEqual(['station1', 'opposition', 'station2']);
    expect(l.markers[0]).toMatchObject({ x: l.backward[0].x, y: l.backward[0].y });
    expect(skyLayout(state(0), SIZES[0]).markers).toEqual([]);
  });

  it('keeps every whole path and the date labels inside, all oppositions and viewports', () => {
    expect(oppositionList()).toHaveLength(118);
    oppositionList().forEach((_, index) => {
      const s = computeState({ index, offset: 200 * DAY });
      for (const size of SIZES) {
        const l = skyLayout(s, size);
        const points = [...l.forward.flat(), ...l.backward];
        expect(points.length).toBeGreaterThan(200);
        // One assertion for all points: one for each makes the test too slow on a busy machine.
        const strays = points.filter(
          (q) =>
            !(q.x > 0.05 * size.width && q.x < 0.95 * size.width) ||
            !(q.y > 0.15 * size.height && q.y < 0.85 * size.height),
        );
        expect(strays, `${index}`).toEqual([]);
        // The name of a further planet is clipped at the edge of the field with its symbol.
        for (const label of l.labels.filter((x) => KEPT.includes(x.name))) {
          const box = label.name === 'mars' ? NAME : DATE;
          const at = placeFixed(label, box);
          expect(at.x, `${index} ${label.name}`).toBeGreaterThanOrEqual(0);
          expect(at.y, `${index} ${label.name}`).toBeGreaterThanOrEqual(0);
          expect(at.x + box.width).toBeLessThanOrEqual(size.width);
          expect(at.y + box.height).toBeLessThanOrEqual(size.height);
        }
      }
    });
  });
});

describe('sky view: fixed labels (label rule)', () => {
  it('Mars below, stations beside, opposition above, the ecliptic at its end; never moved', () => {
    for (const size of SIZES) {
      const seen = new Map();
      for (let days = 0; days <= 200; days++) {
        const l = skyLayout(state(days), size);
        for (const label of l.labels) {
          const anchor =
            label.name === 'mars'
              ? l.mars
              : label.name === 'ecliptic'
                ? { x: size.width, y: l.ecliptic.y }
                : [...l.markers, ...(l.planets ?? [])].find(
                    (m) => (m.kind ?? m.name) === label.name,
                  );
          const at = placeFixed(label, DATE);
          const offset = `${label.side} ${(at.x - anchor.x).toFixed(6)} ${(at.y - anchor.y).toFixed(6)}`;
          seen.set(label.name, (seen.get(label.name) ?? new Set()).add(offset));
        }
      }
      expect(seen.get('mars')?.size).toBe(1);
      for (const [name, offsets] of seen) expect(offsets.size, name).toBe(1);
      expect([...seen.keys()]).toEqual(
        expect.arrayContaining(['mars', 'station1', 'opposition', 'station2']),
      );
      const sides = new Map(skyLayout(state(200), size).labels.map((x) => [x.name, x.side]));
      expect(sides.get('mars')).toBe('below');
      // The first station lies on the side of greater longitude, which is the left (A13).
      expect(sides.get('station1')).toBe('left');
      expect(sides.get('opposition')).toBe('above');
      expect(sides.get('station2')).toBe('right');
    }
  });
});

describe('sky view: the marked segment is the state projected', () => {
  it('has the very points of the backward interval, the same the view from above marks', () => {
    for (const days of [75, 130, 200]) {
      const s = state(days);
      for (const size of SIZES) {
        const p = createSkyProjection(s.field, size);
        expect(skyLayout(s, size).backward).toEqual(
          s.backward?.track.map((q) => ({ ...p.toScreen(q.longitude, q.latitude), time: q.time })),
        );
      }
    }
  });
});

describe('sky view: fixed labels over every opposition (label rule, A13)', () => {
  it('keeps each offset over each run, and Mars and the marks inside the chart', () => {
    const shown = new Set();
    const moved = [];
    const strays = [];
    oppositionList().forEach((_, index) => {
      const seen = new Map();
      for (let days = 0; days <= 200; days += 5) {
        const s = computeState({ index, offset: days * DAY });
        for (const size of SIZES) {
          const l = skyLayout(s, size);
          for (const label of l.labels.filter((x) => x.name !== 'ecliptic')) {
            const anchor =
              label.name === 'mars'
                ? l.mars
                : [...l.markers, ...l.planets].find((m) => (m.kind ?? m.name) === label.name);
            const box =
              label.name.startsWith('station') || label.name === 'opposition' ? DATE : NAME;
            const at = placeFixed(label, box);
            const offset = `${label.side} ${(at.x - anchor.x).toFixed(6)} ${(at.y - anchor.y).toFixed(6)}`;
            const key = `${label.name} ${size.width}`;
            if (seen.has(key) && seen.get(key) !== offset) moved.push(`${index} ${key}`);
            seen.set(key, offset);
            shown.add(label.name);
            const inside =
              at.x >= 0 &&
              at.y >= 0 &&
              at.x + box.width <= size.width &&
              at.y + box.height <= size.height;
            if (KEPT.includes(label.name) && !inside) strays.push(`${index} ${days} ${key}`);
          }
        }
      }
    });
    expect([...shown].sort()).toEqual([
      'jupiter',
      'mars',
      'opposition',
      'saturn',
      'station1',
      'station2',
    ]);
    expect(moved).toEqual([]);
    expect(strays).toEqual([]);
  }, 60000);
});

describe('sky view: drawing', () => {
  it('same state, same calls, and never any text', () => {
    const s = state(150);
    const log = draw(s);
    expect(log.length).toBeGreaterThan(300);
    expect(draw(s)).toEqual(log);
    expect(log.filter(([name]) => /Text|font/.test(name))).toEqual([]);
  });

  it('marks the backward segment dashed and thick', () => {
    const dashes = (log) => log.filter(([n, v]) => n === 'setLineDash' && v.length > 0);
    expect(dashes(draw(state(30)))).toEqual([]);
    const log = draw(state(150));
    expect(dashes(log)).toHaveLength(1);
    expect(log.some(([n, v]) => n === 'set lineWidth' && v >= 4)).toBe(true);
  });
});

describe('sky view: Jupiter and Saturn (SIM-010.11)', () => {
  const inField = (l, size) =>
    l.planets.every((q) => q.x >= 0 && q.x <= size.width && q.y >= 0 && q.y <= size.height);

  it('has Jupiter in the field of the default state, at the direction of the model', () => {
    for (const size of SIZES) {
      const s = state(0);
      const l = skyLayout(s, size);
      expect(l.planets.map((q) => q.name)).toEqual(['jupiter']);
      const seen = directionFrom('earth', 'jupiter', s.time);
      const p = createSkyProjection(s.field, size);
      expect(l.planets[0]).toMatchObject(p.toScreen(seen.longitude, seen.latitude));
      expect(l.labels.find((x) => x.name === 'jupiter')?.side).toBe('below');
    }
  });

  it('shows each planet only while it lies inside the field, over all windows', () => {
    const windows = { jupiter: 0, saturn: 0 };
    oppositionList().forEach((_, index) => {
      const shown = new Set();
      for (let days = 0; days <= 200; days += 10) {
        const l = skyLayout(computeState({ index, offset: days * DAY }), SIZES[0]);
        expect(inField(l, SIZES[0])).toBe(true);
        for (const q of l.planets) shown.add(q.name);
        expect(l.labels.filter((x) => x.name in windows).map((x) => x.name)).toEqual(
          l.planets.map((q) => q.name),
        );
      }
      for (const name of shown) windows[name] += 1;
    });
    // Counted with the same model in a separate scan of all windows, day by day.
    expect(windows).toEqual({ jupiter: 10, saturn: 16 });
  });

  it('keeps their labels at one offset below them', () => {
    const seen = new Set();
    for (let days = 0; days <= 200; days++) {
      const l = skyLayout(state(days), SIZES[0]);
      const label = l.labels.find((x) => x.name === 'jupiter');
      if (!label) continue;
      const at = placeFixed(label, NAME);
      seen.add(`${(at.x - l.planets[0].x).toFixed(6)} ${(at.y - l.planets[0].y).toFixed(6)}`);
    }
    expect(seen.size).toBe(1);
  });

  it('draws Jupiter 18 px wide with its bands and the Great Red Spot, smaller on a phone', () => {
    expect(skyLayout(state(0), SIZES[0]).planets[0].radius).toBe(9);
    expect(skyLayout(state(0), SIZES[3]).planets[0].radius).toBe(6.75);
    const log = draw(state(0));
    expect(log.filter(([n]) => n === 'clip')).toHaveLength(1);
    // Two broad and two faint bands.
    expect(log.filter(([n]) => n === 'fillRect').length).toBeGreaterThanOrEqual(4);
    const spot = log.filter(([n]) => n === 'ellipse');
    expect(spot).toHaveLength(1);
    expect(spot[0][3]).toBeGreaterThan(spot[0][4]);
  });

  it('draws Saturn 12 px wide with a ring of 24 by 8 px, tilted by 20 deg', () => {
    const base = state(0);
    const saturn = { name: 'saturn', ...base.field };
    const only = { ...base, others: [saturn] };
    const [shown] = skyLayout(only, SIZES[0]).planets;
    expect(shown).toMatchObject({ name: 'saturn', radius: 6 });
    const log = draw(only);
    expect(log.filter(([n]) => n === 'clip')).toEqual([]);
    const rings = log.filter(([n]) => n === 'ellipse');
    // The far half behind the globe, the near half in front of it.
    expect(rings).toHaveLength(2);
    for (const ring of rings) {
      expect(ring.slice(3, 5)).toEqual([12, 4]);
      expect(Math.abs(ring[5])).toBeCloseTo(20 * RAD, 12);
    }
  });
});
