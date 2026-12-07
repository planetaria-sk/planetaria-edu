import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';
import { ARCSECOND, DEGREE } from '../../../site/lib/physics/angles.js';
import { angleBetween, vectorOf } from '../../../site/lib/physics/directions.js';
import { chartOffsets } from '../../../site/lib/physics/sky-chart.js';
import { starHorizontal, zenithAngleOf } from '../../../site/lib/physics/night-sky.js';
import { readCatalogue } from '../../../site/lib/physics/star-catalogue.js';
import {
  eclipticDirection,
  horizontalAt,
  sunLongitude,
} from '../../../site/lib/physics/sky-position.js';
import { dateOfTime, timeOfDate } from '../../../site/lib/core/calendar.js';
import { LOCAL_OFFSET, SITE } from '../../../site/lib/core/day-view.js';
import {
  ALCOR_DRAWN,
  EPSILON_HALF_GAP,
  NIGHT_FACING,
  NIGHT_TIME,
  PLEIADES_NAMES,
  PLEIADES_SCALE,
  REGIONS,
  nightState,
} from '../../../site/lib/core/night-view.js';

const catalogue = readCatalogue(
  JSON.parse(readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8')),
);
const state = nightState({ catalogue });
const night = state.night;
const hip = (n) => catalogue.byHip.get(n);
const here = (n, time = NIGHT_TIME) => starHorizontal(hip(n), time, SITE);
const point = (list, id) => list.find((s) => s.id === id);
const dipper = night.chart.dipper;
const at = (id) => point(dipper.stars, id);

describe('the night picture: its own date and hour', () => {
  it('is the night of 23 September 2026, in the dark of astronomical night, facing north', () => {
    expect(NIGHT_FACING).toBe(0);
    const date = dateOfTime(NIGHT_TIME);
    expect([date.year, date.month, date.day]).toEqual([2026, 9, 23]);
    const sun = horizontalAt(
      SITE.latitude,
      SITE.longitude,
      eclipticDirection(sunLongitude(NIGHT_TIME), NIGHT_TIME),
      NIGHT_TIME,
    );
    expect(sun.altitude / DEGREE).toBeLessThan(-18);
    expect(state.time).toBe(NIGHT_TIME);
    expect(state.theme).toBe('night');
    expect(state.facing).toBe(0);
  });

  it('is the minute at which the pointers lean 17 degrees to the right on the real sky', () => {
    // Owner, stage three: the line from Dubhe to Polaris leans 17 degrees from the vertical, as in
    // the sketch. The lean on the real sky is the angle at Dubhe between the zenith and Polaris.
    // Every minute of the evening from 17:00 UT to midnight is tried: none leans closer to 17
    // degrees than the page does, and it is within a twentieth of a degree.
    const lean = (time) => zenithAngleOf(here(54061, time), here(11767, time)) / DEGREE;
    const start = timeOfDate(2026, 9, 23);
    const miss = (time) => Math.abs(lean(time) - 17);
    for (let minute = 17 * 60; minute <= 24 * 60; minute += 1) {
      expect(miss(start + minute * 60) + 1e-9, `minute ${minute}`).toBeGreaterThanOrEqual(
        miss(NIGHT_TIME),
      );
    }
    expect(miss(NIGHT_TIME)).toBeLessThan(0.05);
    expect(night.pointer.lean / DEGREE).toBeCloseTo(lean(NIGHT_TIME), 9);
    const hours = (NIGHT_TIME - start) / 3600;
    expect(hours).toBeCloseTo(20 + 6 / 60, 6);
  });

  it('is stated in local time: summer time, two hours ahead of universal time, on that date', () => {
    expect(LOCAL_OFFSET).toBe(7200);
  });
});

describe('the pole and Polaris', () => {
  it('has the celestial pole due north at the altitude of the latitude, and Polaris within a degree', () => {
    const pole = night.pole;
    expect(pole.altitude / DEGREE).toBeCloseTo(48.7, 12);
    expect(pole.polarisFromPole / DEGREE).toBeGreaterThan(0.5);
    expect(pole.polarisFromPole).toBeLessThan(DEGREE);
    expect(Math.abs(night.polarisAltitude - pole.altitude)).toBeLessThan(DEGREE);
  });
});

describe('the Dippers as one flat chart (owner, stage three)', () => {
  it('puts Polaris at the origin of the chart, the pole point of the dome', () => {
    expect(at('polaris').x).toBeCloseTo(0, 12);
    expect(at('polaris').y).toBeCloseTo(0, 12);
  });

  it('turns the chart so that the line from Dubhe to Polaris leans 17 degrees to the right of the vertical', () => {
    const d = at('dubhe');
    const lean = Math.atan2(at('polaris').x - d.x, at('polaris').y - d.y);
    expect(lean / DEGREE).toBeCloseTo(night.pointer.lean / DEGREE, 9);
    expect(lean / DEGREE).toBeGreaterThan(16.9);
    expect(lean / DEGREE).toBeLessThan(17.1);
  });

  it('keeps the distances from Polaris and the measures of the bowl true', () => {
    const dist = (a, b) => Math.hypot(at(a).x - at(b).x, at(a).y - at(b).y);
    const real = (a, b) => angleBetween(vectorOf(here(a)), vectorOf(here(b))) / DEGREE;
    // The distance of every star from Polaris is its true angle (the chart is equidistant).
    expect(dist('dubhe', 'polaris')).toBeCloseTo(real(54061, 11767), 2);
    expect(dist('mizar', 'polaris')).toBeGreaterThan(real(65378, 11767) * 0.95);
    expect(dist('mizar', 'polaris')).toBeLessThan(real(65378, 11767) * 1.05);
    // The measures between the stars of the bowl are true to within three per cent.
    expect(dist('megrez', 'dubhe')).toBeGreaterThan(real(59774, 54061) * 0.97);
    expect(dist('megrez', 'dubhe')).toBeLessThan(real(59774, 54061) * 1.03);
    expect(dist('dubhe', 'merak')).toBeGreaterThan(real(54061, 53910) * 0.97);
    expect(dist('dubhe', 'merak')).toBeLessThan(real(54061, 53910) * 1.03);
  });

  it('draws the Big Dipper with its bowl on the right and its handle on the left, below Polaris', () => {
    const [dubhe, merak, phecda, megrez, alioth, mizar, alkaid, polaris] = [
      'dubhe',
      'merak',
      'phecda',
      'megrez',
      'alioth',
      'mizar',
      'alkaid',
      'polaris',
    ].map(at);
    expect((dubhe.x + merak.x) / 2).toBeGreaterThan((phecda.x + megrez.x) / 2);
    expect(alkaid.x).toBeLessThan(mizar.x);
    expect(mizar.x).toBeLessThan(alioth.x);
    expect(alioth.x).toBeLessThan(megrez.x);
    for (const star of [dubhe, merak, phecda, megrez]) {
      expect(star.x).toBeLessThan(polaris.x);
      expect(star.y).toBeLessThan(polaris.y);
    }
    expect(dubhe.y).toBeGreaterThan(merak.y);
  });

  it('draws the chains of the Big Dipper and the Little Dipper from the same chart', () => {
    expect(dipper.chains.big.length).toBe(2);
    expect(dipper.chains.little.length).toBe(1);
    for (const chain of [...dipper.chains.big, ...dipper.chains.little]) {
      for (const p of chain) expect(Number.isFinite(p.x + p.y)).toBe(true);
    }
    expect(dipper.chains.little[0][0]).toEqual({ x: 0, y: 0 });
  });

  it('moves Alcor out from Mizar along its true direction to the distance of the sketch', () => {
    expect(ALCOR_DRAWN / DEGREE).toBeCloseTo(0.9, 6);
    const m = at('mizar');
    const a = at('alcor');
    expect(Math.hypot(a.x - m.x, a.y - m.y)).toBeCloseTo(ALCOR_DRAWN / DEGREE, 9);
    // The true direction: chart Mizar and Alcor about Polaris, with the same turn, from their
    // true places; the drawn Alcor lies on the line from Mizar through the true Alcor.
    // Charted about Dubhe, north up and east left, then turned clockwise by the lean.
    const [op, om, oa] = chartOffsets(hip(54061), [hip(11767), hip(65378), hip(65477)]);
    const flat = (o) => ({ x: -o.east, y: o.north });
    const turn = night.pointer.lean - Math.atan2(flat(op).x, flat(op).y);
    const rotate = (p) => ({
      x: p.x * Math.cos(turn) + p.y * Math.sin(turn),
      y: -p.x * Math.sin(turn) + p.y * Math.cos(turn),
    });
    const trueM = rotate(flat(om));
    const trueA = rotate(flat(oa));
    const want = Math.atan2(trueA.x - trueM.x, trueA.y - trueM.y);
    expect(Math.atan2(a.x - m.x, a.y - m.y)).toBeCloseTo(want, 6);
    expect(Math.hypot(trueA.x - trueM.x, trueA.y - trueM.y) / DEGREE).toBeCloseTo(11.8 / 60, 2);
    // The sky separation stays the published one, 708.55 arcsec (Mamajek et al. 2010).
    const separation = night.measures.find((x) => x.id === 'mizar-alcor').separation;
    expect(Math.abs(separation / ARCSECOND - 708.55)).toBeLessThan(2);
  });

  it('measures the pointers from the catalogue positions: 5.37 and 10.23 degrees, ratio about five', () => {
    const measures = Object.fromEntries(night.measures.map((m) => [m.id, m.separation]));
    expect(Math.abs(measures['dubhe-merak'] / DEGREE - 5.37)).toBeLessThan(0.03);
    expect(Math.abs(measures['megrez-dubhe'] / DEGREE - 10.23)).toBeLessThan(0.03);
    const sep = (a, b) => angleBetween(vectorOf(here(a)), vectorOf(here(b)));
    expect(night.pointer.ratio).toBeCloseTo(sep(54061, 11767) / sep(53910, 54061), 12);
    expect(night.pointer.ratio).toBeGreaterThan(5);
    expect(night.pointer.ratio).toBeLessThan(5.6);
  });
});

describe('Lyra as a flat chart with north up', () => {
  const lyra = night.chart.lyra;
  const star = (id) => point(lyra.stars, id);

  it('has Vega at the origin and epsilon up and to the left (east is left), at its true distance', () => {
    expect(star('vega')).toMatchObject({ x: 0, y: 0 });
    const eps = lyra.epsilon;
    expect(eps.x).toBeLessThan(0);
    expect(eps.y).toBeGreaterThan(0);
    const real = angleBetween(vectorOf(here(91262)), vectorOf(here(91926))) / DEGREE;
    expect(Math.hypot(eps.x, eps.y)).toBeGreaterThan(real * 0.98);
    expect(Math.hypot(eps.x, eps.y)).toBeLessThan(real * 1.02);
  });

  it('draws epsilon as two dots side by side, at the same height', () => {
    expect(lyra.epsilon.dots.length).toBe(2);
    const [a, b] = lyra.epsilon.dots;
    expect(a.y).toBe(b.y);
    expect(b.x - a.x).toBeCloseTo(2 * EPSILON_HALF_GAP, 12);
    expect((a.x + b.x) / 2).toBeCloseTo(lyra.epsilon.x, 12);
  });

  it('puts zeta below epsilon and the parallelogram below zeta, and joins them in two chains', () => {
    expect(star('zeta').y).toBeLessThan(lyra.epsilon.y);
    expect(star('gamma').y).toBeLessThan(star('zeta').y);
    expect(lyra.chains.length).toBe(2);
  });
});

describe('the Pleiades as a flat chart with north up', () => {
  const p = night.chart.pleiades;

  it('is drawn three times larger and has Alcyone at the origin', () => {
    expect(PLEIADES_SCALE).toBe(3);
    expect(night.groups.pleiades.scale).toBe(3);
    expect(point(p.stars, 'Alcyone')).toMatchObject({ x: 0, y: 0 });
  });

  it('has the eight named stars at their true relative places, east to the left', () => {
    expect(PLEIADES_NAMES).toEqual([
      'Alcyone',
      'Atlas',
      'Electra',
      'Maia',
      'Merope',
      'Taygeta',
      'Pleione',
      'Celaeno',
    ]);
    expect(p.stars.map((s) => s.id)).toEqual(PLEIADES_NAMES);
    const alcyone = catalogue.byName.get('Alcyone');
    for (const s of p.stars) {
      const [o] = chartOffsets(alcyone, [catalogue.byName.get(s.id)]);
      expect(s.x, s.id).toBeCloseTo(-o.east / DEGREE, 9);
      expect(s.y, s.id).toBeCloseTo(o.north / DEGREE, 9);
    }
    // Atlas lies east and a little south of Alcyone, Merope south of it: to the left and below.
    expect(point(p.stars, 'Atlas').x).toBeLessThan(0);
    expect(point(p.stars, 'Atlas').y).toBeLessThan(0);
    expect(point(p.stars, 'Merope').y).toBeLessThan(-0.1);
  });
});

describe('the regions (owner, stage three: four, no planet)', () => {
  it('are the Big Dipper, Mizar and Alcor, the Pleiades and epsilon Lyrae', () => {
    expect(REGIONS).toEqual(['bowl', 'mizar', 'pleiades', 'lyrae']);
    expect(night.regions.map((r) => r.id)).toEqual(REGIONS);
    expect(night.groups.planet).toBeUndefined();
    expect(JSON.stringify(night)).not.toMatch(/planet/i);
  });

  it('marks the chosen one', () => {
    expect(nightState({ catalogue, region: 'mizar' }).region).toBe('mizar');
    expect(state.region).toBe(null);
    expect(() => nightState({ catalogue, region: 'planet' })).toThrow(RangeError);
  });

  it('has no field stars from the catalogue', () => {
    expect(night.stars).toBeUndefined();
    expect(night.limit).toBeUndefined();
  });
});
