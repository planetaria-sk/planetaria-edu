import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import { angleBetween, vectorOf } from '../../../site/lib/physics/directions.js';
import { DAY_STEPS, FACING, SITE, SUNSET, dayState } from '../../../site/lib/core/day-view.js';

const vec = (h) => vectorOf(h);
const between = (a, b) => angleBetween(vec(a), vec(b));
const body = (state, id) => state.bodies.find((b) => b.id === id);
const mark = (state, id) => state.marks.find((m) => m.id === id);

describe('the day view: its steps', () => {
  it('has four steps, the first the whole horizon, facing south', () => {
    expect(DAY_STEPS).toEqual(['circle', 'half', 'quarter', 'phases']);
    expect(FACING).toBeCloseTo(Math.PI, 12);
    expect(SITE.latitude).toBeCloseTo(48.7 * DEGREE, 12);
    const first = dayState({});
    expect(first.step).toBe('circle');
    expect(first.number).toBe(1);
    expect(dayState({ step: 'phases' }).number).toBe(4);
    expect(() => dayState({ step: 'night' })).toThrow(RangeError);
    expect(() => dayState({ step: 'phases', phase: 5 })).toThrow(RangeError);
  });

  it('is of the evening of the autumn equinox, 23 September 2026, at sunset', () => {
    // The day, from an independent count of days from 2000-01-01 12:00 to 2026-09-23 00:00.
    const days = 26 * 365 + 7 + 265 - 0.5;
    expect(SUNSET).toBeGreaterThan(Math.round(days * 86400) + 15 * 3600);
    expect(SUNSET).toBeLessThan(Math.round(days * 86400) + 18 * 3600);
    const sun = body(dayState({ step: 'quarter' }), 'sun');
    // The edge of the day: the Sun's middle on the horizon, to a minute of time.
    expect(Math.abs(sun.direction.altitude / DEGREE)).toBeLessThan(0.15);
  });
});

describe('step 1: 360 degrees, the whole rim of the horizon', () => {
  const state = dayState({ step: 'circle' });

  it('marks the rim all the way round, value a full turn', () => {
    expect(state.angles.map((a) => a.value)).toEqual([2 * Math.PI]);
    const ring = mark(state, 'rim');
    expect(ring.value).toBeCloseTo(2 * Math.PI, 12);
    expect(ring.points.every((p) => p.altitude === 0)).toBe(true);
    expect(ring.points.length).toBeGreaterThan(100);
    // The points go round without a gap: no step larger than 5 degrees, and a closed ring.
    for (let i = 1; i < ring.points.length; i++) {
      expect(between(ring.points[i - 1], ring.points[i])).toBeLessThan(5 * DEGREE);
    }
    expect(between(ring.points[0], ring.points.at(-1))).toBeLessThan(5 * DEGREE);
    expect(state.bodies).toEqual([]);
    expect(state.composed).toBe(false);
  });
});

describe('step 2: 180 degrees in front, and 90 degrees to the zenith', () => {
  const state = dayState({ step: 'half' });

  it('gives the two angles of the table, the half circle first', () => {
    expect(state.angles.map((a) => a.id)).toEqual(['front', 'zenith']);
    expect(state.angles[0].value).toBeCloseTo(Math.PI, 12);
    expect(state.angles[1].value).toBeCloseTo(Math.PI / 2, 12);
  });

  it('marks the front half of the rim from the east over the south to the west', () => {
    const front = mark(state, 'front');
    expect(front.points[0].azimuth).toBeCloseTo(90 * DEGREE, 12);
    expect(front.points.at(-1).azimuth).toBeCloseTo(270 * DEGREE, 12);
    expect(front.points.every((p) => p.altitude === 0)).toBe(true);
    expect(between(front.points[0], front.points.at(-1))).toBeCloseTo(Math.PI, 9);
    expect(front.points.some((p) => Math.abs(p.azimuth - Math.PI) < 1e-9)).toBe(true);
  });

  it('marks the line from the horizon in front of the observer up to the zenith', () => {
    const zenith = mark(state, 'zenith');
    expect(zenith.points[0]).toEqual({ azimuth: Math.PI, altitude: 0 });
    expect(zenith.points.at(-1).altitude).toBeCloseTo(Math.PI / 2, 12);
    expect(between(zenith.points[0], zenith.points.at(-1))).toBeCloseTo(Math.PI / 2, 9);
  });
});

describe('step 3: the Sun on the western horizon, the first quarter Moon in the south', () => {
  const state = dayState({ step: 'quarter' });
  const sun = body(state, 'sun');
  const moon = body(state, 'moon');

  it('has the Sun due west on the horizon and the Moon a right angle from it', () => {
    // At the equinox the Sun sets due west, azimuth 270 degrees, to a degree (the owner's date).
    expect(sun.direction.azimuth / DEGREE).toBeGreaterThan(269);
    expect(sun.direction.azimuth / DEGREE).toBeLessThan(271);
    expect(between(sun.direction, moon.direction)).toBeCloseTo(Math.PI / 2, 9);
    expect(moon.fromSun).toBeCloseTo(Math.PI / 2, 12);
  });

  it('has the Moon at the height the ecliptic gives at the equinox sunset: 18 degrees', () => {
    expect(moon.direction.azimuth / DEGREE).toBeGreaterThan(177);
    expect(moon.direction.azimuth / DEGREE).toBeLessThan(183);
    expect(moon.direction.altitude / DEGREE).toBeGreaterThan(17);
    expect(moon.direction.altitude / DEGREE).toBeLessThan(19);
  });

  it('marks the right angle between them, the arc starting at the Sun and ending at the Moon', () => {
    const arc = mark(state, 'sunMoon');
    expect(arc.value).toBeCloseTo(Math.PI / 2, 12);
    expect(arc.points[0]).toEqual(sun.direction);
    expect(arc.points.at(-1)).toEqual(moon.direction);
    expect(state.angles.map((a) => a.value)).toEqual([Math.PI / 2]);
  });
});

describe('step 4: the phases of the Moon, four Moons of four days at sunset', () => {
  const state = dayState({ step: 'phases' });

  it('has the four Moons 45, 90, 135 and 180 degrees from the Sun, all above the ground', () => {
    const sun = body(state, 'sun');
    const moons = state.bodies.filter((b) => b.id.startsWith('moon'));
    expect(moons.map((m) => m.fromSun / DEGREE)).toEqual([45, 90, 135, 180]);
    for (const m of moons) {
      expect(between(sun.direction, m.direction), m.id).toBeCloseTo(m.fromSun, 9);
      expect(m.direction.altitude / DEGREE, m.id).toBeGreaterThan(-1);
    }
    // The architect's figures for the equinox evening: altitude and azimuth, degrees. The full
    // Moon stands due east on the horizon.
    const expected = [
      [12.5, 226],
      [17.9, 180],
      [12.5, 134],
      [0, 90],
    ];
    moons.forEach((m, i) => {
      expect(Math.abs(m.direction.altitude / DEGREE - expected[i][0]), m.id).toBeLessThan(0.6);
      expect(Math.abs(m.direction.azimuth / DEGREE - expected[i][1]), m.id).toBeLessThan(2);
    });
    expect(state.composed).toBe(true);
  });

  it('puts them in order along the sky from the south-west over the south to the east', () => {
    const [a, b, c, d] = state.bodies.filter((m) => m.id.startsWith('moon'));
    expect(a.direction.azimuth).toBeGreaterThan(b.direction.azimuth);
    expect(b.direction.azimuth).toBeGreaterThan(c.direction.azimuth);
    expect(c.direction.azimuth).toBeGreaterThan(d.direction.azimuth);
  });

  it('shows the angle of the Moon chosen, 90 degrees at first, and marks its arc from the Sun', () => {
    expect(state.phase).toBe(2);
    expect(state.angles[0].value).toBeCloseTo(Math.PI / 2, 12);
    const first = dayState({ step: 'phases', phase: 1 });
    expect(first.angles[0].value).toBeCloseTo(Math.PI / 4, 12);
    expect(mark(first, 'sunMoon').value).toBeCloseTo(Math.PI / 4, 12);
    const none = dayState({ step: 'phases', phase: 0 });
    expect(none.angles[0].value).toBe(0);
    expect(mark(none, 'sunMoon')).toBeUndefined();
  });

  it('has the row of five phases, each with its angle, its name and its age in days', () => {
    expect(state.row.map((r) => r.fromSun / DEGREE)).toEqual([0, 45, 90, 135, 180]);
    expect(state.row.map((r) => r.name)).toEqual([0, 1, 2, 3, 4]);
    expect(state.row.map((r) => r.age)).toEqual([0, 4, 7, 11, 15]);
    // The same row at every step.
    expect(dayState({ step: 'circle' }).row).toEqual(state.row);
  });

  it('draws the way of the Moon along the ecliptic from the Sun to the opposite point', () => {
    expect(state.path.length).toBeGreaterThan(40);
    expect(state.path[0]).toEqual(body(state, 'sun').direction);
    expect(between(state.path[0], state.path.at(-1))).toBeCloseTo(Math.PI, 6);
  });
});
