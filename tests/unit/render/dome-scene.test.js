import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from '../_helpers/scan.js';
import { NIGHT_FACING, REGIONS, nightState } from '../../../site/lib/core/night-view.js';
import { readCatalogue } from '../../../site/lib/physics/star-catalogue.js';
import { recorder } from '../_helpers/recorder.js';
import { DAY_STEPS, dayState } from '../../../site/lib/core/day-view.js';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import { MARIA, seaIsLit } from '../../../site/lib/physics/moon-face.js';
import { eclipticDirection, sunLongitude } from '../../../site/lib/physics/sky-position.js';
import { DOME_ELEVATION, domePoint } from '../../../site/lib/physics/dome.js';
import { MOON } from '../../../site/lib/physics/sky-catalogue.js';
import { LABELS, domeLabels, domeLayout, drawDome } from '../../../site/lib/render/dome-scene.js';

const SIZE = { width: 900, height: 600 };
const layout = (step, options, size = SIZE, phase) =>
  domeLayout(dayState({ step, phase }), size, options);
const onStage = ({ x, y }, size = SIZE) => x >= 0 && x <= size.width && y >= 0 && y <= size.height;
const body = (found, id) => found.bodies.find((b) => b.id === id);
const unit = (angle) => [Math.cos(angle), Math.sin(angle)];

describe('the dome on the stage', () => {
  it('has the horizon as an ellipse in the middle, the ground inside it, all on the stage', () => {
    const found = layout('circle');
    expect(found.ground.ry / found.ground.rx).toBeCloseTo(Math.sin(DOME_ELEVATION), 9);
    expect(found.ground.rx).toBeCloseTo(found.radius, 9);
    for (const p of [...found.rim.front, ...found.rim.back]) expect(onStage(p)).toBe(true);
    expect(found.dome.every((p) => onStage(p))).toBe(true);
    expect(found.observer.x).toBeCloseTo(found.ground.cx, 9);
    expect(found.observer.y).toBeCloseTo(found.ground.cy, 9);
  });

  it('fits a phone as well, narrower and taller', () => {
    const phone = { width: 360, height: 420 };
    const found = layout('phases', undefined, phone);
    expect(found.radius).toBeLessThan(180);
    for (const b of found.bodies) expect(onStage(b, phone), b.id).toBe(true);
    for (const p of found.dome) expect(onStage(p, phone)).toBe(true);
  });

  it('puts the letters on the rim: east left, west right, south far, north near', () => {
    const { anchors } = layout('circle');
    expect(anchors.east.x).toBeLessThan(anchors.south.x);
    expect(anchors.west.x).toBeGreaterThan(anchors.south.x);
    expect(anchors.south.y).toBeLessThan(anchors.north.y);
    expect(anchors.east.y).toBeCloseTo(anchors.west.y, 9);
    for (const id of ['north', 'east', 'south', 'west']) expect(onStage(anchors[id])).toBe(true);
  });

  it('puts the same projection under everything: the zenith anchor is the projected zenith', () => {
    const found = layout('half');
    const zenith = domePoint({ azimuth: Math.PI, altitude: Math.PI / 2 }, Math.PI);
    expect(found.anchors.zenith.x).toBeCloseTo(found.ground.cx + found.radius * zenith.x, 9);
    expect(found.anchors.zenith.y).toBeCloseTo(found.ground.cy - found.radius * zenith.y, 9);
  });
});

describe('the grids', () => {
  it('has the horizon grid by default, on the front half of the dome only, with the altitudes named', () => {
    const found = layout('circle');
    expect(found.grid.kind).toBe('horizon');
    expect(found.grid.lines.length).toBe(5 + 7);
    for (const line of found.grid.lines) for (const p of line.points) expect(p.front).toBe(true);
    for (const alt of [15, 30, 45, 60, 75]) expect(found.anchors[`alt-${alt}`]).toBeTruthy();
  });

  it('has the grid of right ascension and declination in its place, named by degrees and hours', () => {
    const found = layout('circle', { grid: 'radec' });
    expect(found.grid.kind).toBe('radec');
    expect(found.grid.lines.length).toBeGreaterThan(10);
    expect(found.anchors['dec-0']).toBeTruthy();
    expect(Object.keys(found.anchors).some((id) => id.startsWith('ra-'))).toBe(true);
    expect(Object.keys(found.anchors).some((id) => id.startsWith('alt-'))).toBe(false);
  });

  it('can be switched off', () => {
    const found = layout('circle', { grid: 'off' });
    expect(found.grid.lines).toEqual([]);
    expect(Object.keys(found.anchors).some((id) => id.startsWith('alt-'))).toBe(false);
  });
});

describe('the Sun and the Moons', () => {
  it('turns the lit side of every Moon to the Sun, by the positions on the picture', () => {
    const found = layout('phases');
    const sun = body(found, 'sun');
    for (const id of ['moon-45', 'moon-90', 'moon-135', 'moon-180']) {
      const moon = body(found, id);
      const toSun = [sun.x - moon.x, sun.y - moon.y];
      const length = Math.hypot(...toSun);
      const [lx, ly] = unit(moon.lit);
      expect((lx * toSun[0] + ly * toSun[1]) / length, id).toBeCloseTo(1, 12);
      // The point of the rim on the lit side is nearer to the Sun than the one on the other side.
      const near = Math.hypot(moon.x + lx * moon.r - sun.x, moon.y + ly * moon.r - sun.y);
      const far = Math.hypot(moon.x - lx * moon.r - sun.x, moon.y - ly * moon.r - sun.y);
      expect(near, id).toBeLessThan(far);
    }
  });

  it('fixes the face to the lit side by the position angle of the bright limb (formula of Meeus)', () => {
    for (const [step, ids] of [
      ['quarter', ['moon']],
      ['phases', ['moon-45', 'moon-90', 'moon-135', 'moon-180']],
    ]) {
      const found = layout(step);
      const state = dayState({ step });
      const sunLon = sunLongitude(state.time);
      const sunEq = eclipticDirection(sunLon, state.time);
      for (const id of ids) {
        const moon = body(found, id);
        const moonEq = eclipticDirection(sunLongitude(state.time) + moon.fromSun, state.time);
        // Opposite the Sun the bright limb is undefined; the lit side is that of the Moon a hundredth
        // of a degree before the full.
        const target =
          moon.fromSun > Math.PI - 1e-6
            ? eclipticDirection(sunLon + moon.fromSun - 0.01 * DEGREE, state.time)
            : sunEq;
        const da = target.ra - moonEq.ra;
        // Meeus, Astronomical Algorithms, chapter 48: the position angle of the bright limb.
        const chi = Math.atan2(
          Math.cos(target.dec) * Math.sin(da),
          Math.sin(target.dec) * Math.cos(moonEq.dec) -
            Math.cos(target.dec) * Math.sin(moonEq.dec) * Math.cos(da),
        );
        // The bright limb points up the screen by (lit + 90 degrees) clockwise; the north of the
        // Moon lies chi further round, on a picture with north up and east to the left.
        const expected = moon.lit + Math.PI / 2 + chi;
        expect(Math.cos(moon.face - expected), id).toBeCloseTo(1, 4);
        expect(Math.sin(moon.face - expected), id).toBeCloseTo(0, 4);
      }
    }
  });

  it('has Mare Crisium in the lit part of every waxing Moon, on the picture and in the row', () => {
    const crisium = MARIA.find((m) => m.name === 'Crisium');
    const procellarum = MARIA.find((m) => m.name === 'Procellarum');
    const moons = [
      ...layout('quarter').bodies.filter((b) => b.kind === 'moon'),
      ...layout('phases').bodies.filter((b) => b.kind === 'moon'),
      // The row under the landscape: lit side to the right, north up.
      ...[0.25, 0.5, 0.75, 1].map((f) => ({ fromSun: f * Math.PI, lit: 0, face: 0 })),
    ];
    for (const m of moons) {
      const where = `${(m.fromSun / DEGREE).toFixed(0)} degrees, lit ${m.lit.toFixed(2)}`;
      expect(seaIsLit(crisium, m), `Crisium at ${where}`).toBe(true);
      if (m.fromSun < 100 * DEGREE)
        expect(seaIsLit(procellarum, m), `Procellarum at ${where}`).toBe(false);
    }
  });

  it('draws a Moon at the same size on every step, much larger than it is, and says how much', () => {
    const found = layout('phases');
    const radius = MOON.radius / MOON.distance;
    expect(found.enlargement).toBeGreaterThan(5);
    const moon = body(found, 'moon-90');
    expect(moon.r / (radius * found.radius)).toBeCloseTo(found.enlargement, 9);
    expect(body(found, 'sun').r).toBe(moon.r);
    expect(layout('circle').enlargement).toBeNull();
  });

  it('marks the angle between the Sun and the Moon on the picture, the arc from one to the other', () => {
    const found = layout('quarter');
    const arc = found.marks.find((m) => m.id === 'sunMoon');
    const sun = body(found, 'sun');
    const moon = body(found, 'moon');
    expect(arc.points[0].x).toBeCloseTo(sun.x, 9);
    expect(arc.points.at(-1).y).toBeCloseTo(moon.y, 9);
    expect(found.anchors['mark-sunMoon']).toBeTruthy();
  });

  it('marks the rim, the front half and the line to the zenith as the steps ask', () => {
    expect(layout('circle').marks.map((m) => m.id)).toEqual(['rim']);
    expect(layout('half').marks.map((m) => m.id)).toEqual(['front', 'zenith']);
    expect(layout('circle').anchors['mark-rim']).toBeTruthy();
    expect(layout('half').anchors['mark-front']).toBeTruthy();
    expect(layout('half').anchors['mark-zenith']).toBeTruthy();
  });

  it('keeps everything of every step on the stage', () => {
    for (const step of DAY_STEPS) {
      const found = layout(step);
      for (const [id, anchor] of Object.entries(found.anchors))
        expect(onStage(anchor), id).toBe(true);
    }
  });
});

describe('the Moons and the landscape of the far rim', () => {
  // On the equinox evening the Moons stand low (12.5, 17.9 and 12.5 degrees): their discs, enlarged,
  // must not sit on the hills or the conifers (the owner's instruction).
  const sizes = [
    { width: 900, height: 600 },
    { width: 822, height: 485 },
    { width: 360, height: 420 },
  ];
  for (const size of sizes) {
    it(`keeps every raised Moon clear of the hills and the trees at ${size.width} x ${size.height}`, () => {
      for (const [step, phase] of [
        ['quarter', 2],
        ['phases', 2],
      ]) {
        const found = layout(step, undefined, size, phase);
        for (const b of found.bodies.filter((m) => m.kind === 'moon')) {
          const raised = b.direction.altitude > 5 * DEGREE;
          if (raised) {
            const under = found.hills.filter((h) => Math.abs(h.x - b.x) <= b.r + 2);
            expect(under.length, b.id).toBeGreaterThan(0);
            for (const h of under)
              expect(h.y - (b.y + b.r), `${b.id} over the hills`).toBeGreaterThan(5);
          }
          for (const t of found.trees) {
            // The tree is a triangle: its apex and its base corners.
            const corners = [
              [t.x, t.y - t.height],
              [t.x - t.width, t.y],
              [t.x + t.width, t.y],
            ];
            for (const [x, y] of corners) {
              expect(Math.hypot(x - b.x, y - b.y), `${b.id} over a tree`).toBeGreaterThan(b.r + 2);
            }
          }
        }
      }
    });
  }
});

describe('the labels', () => {
  it('has every anchor of every step in the list of labels, each placed at its own offset', () => {
    for (const step of DAY_STEPS) {
      for (const grid of ['horizon', 'radec', 'off']) {
        const found = layout(step, { grid });
        const ids = Object.keys(found.anchors);
        for (const id of ids) expect(LABELS, id).toContain(id);
        const sizes = Object.fromEntries(ids.map((id) => [id, { width: 50, height: 14 }]));
        const placed = Object.keys(domeLabels(found, sizes, SIZE)).sort();
        if (grid === 'radec') {
          // The labels of the right ascension and declination grid stand close together; those
          // with no room are left out, every other label is placed.
          const grids = (id) => /^(dec|ra)-/.test(id);
          expect(placed.filter((id) => !grids(id))).toEqual(ids.filter((id) => !grids(id)).sort());
        } else {
          expect(placed).toEqual([...ids].sort());
        }
      }
    }
  });
});

describe('drawing', () => {
  it('draws every step, with every grid, without writing text on the canvas', () => {
    let strokes = {};
    for (const step of DAY_STEPS) {
      for (const grid of ['horizon', 'radec', 'off']) {
        const { ctx, log } = recorder();
        drawDome(ctx, dayState({ step }), SIZE, { grid });
        expect(log.length).toBeGreaterThan(20);
        expect(log.filter(([name]) => /Text/.test(name))).toEqual([]);
        strokes[`${step}-${grid}`] = log.filter(([name]) => name === 'stroke').length;
      }
    }
    expect(strokes['circle-horizon']).toBeGreaterThan(strokes['circle-off']);
    expect(strokes['circle-radec']).toBeGreaterThan(strokes['circle-off']);
  });

  it('draws every phase chosen on the phases step', () => {
    for (let phase = 0; phase < 5; phase++) {
      const { ctx, log } = recorder();
      drawDome(ctx, dayState({ step: 'phases', phase }), SIZE, { grid: 'horizon' });
      expect(log.length).toBeGreaterThan(20);
    }
  });
});

describe('the night on the dome (owner, stage three: flat charts at one scale)', () => {
  const catalogue = readCatalogue(
    JSON.parse(readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8')),
  );
  const night = (region = null) => nightState({ catalogue, region });
  // The size of the sketch: everything is then at the sketch's own pixels.
  const SKETCH = { width: 820, height: 538 };
  const found = domeLayout(night(), SKETCH);
  const dot = (id) => found.night.dots.find((d) => d.id === id);
  const real = (a, b) => {
    const [x, y] = [a, b].map((n) => catalogue.byName.get(n));
    return (
      Math.acos(
        Math.sin(x.dec) * Math.sin(y.dec) +
          Math.cos(x.dec) * Math.cos(y.dec) * Math.cos(x.ra - y.ra),
      ) / DEGREE
    );
  };

  it('puts Polaris at the pole point of the dome: due north, at the altitude of the latitude', () => {
    const at = domePoint({ azimuth: 0, altitude: 48.7 * DEGREE }, NIGHT_FACING);
    expect(dot('polaris').x).toBeCloseTo(found.ground.cx + found.radius * at.x, 6);
    expect(dot('polaris').y).toBeCloseTo(found.ground.cy - found.radius * at.y, 6);
    expect(dot('polaris').x).toBeCloseTo(410, 6);
  });

  it('draws every figure at one scale, 6.27 pixels to the degree at a width of 820', () => {
    const px = (a, b) => Math.hypot(dot(a).x - dot(b).x, dot(a).y - dot(b).y);
    expect(px('dubhe', 'polaris') / (6.27 * real('Dubhe', 'Polaris'))).toBeCloseTo(1, 2);
    expect(px('megrez', 'dubhe') / (6.27 * real('Megrez', 'Dubhe'))).toBeGreaterThan(0.97);
    expect(px('megrez', 'dubhe') / (6.27 * real('Megrez', 'Dubhe'))).toBeLessThan(1.03);
    // Lyra: Vega to Zeta is 1.8 degrees on the sky (catalogue HIP 91262, 91971).
    const lyra = (hip) => catalogue.byHip.get(hip);
    const sky =
      Math.acos(
        Math.sin(lyra(91262).dec) * Math.sin(lyra(91971).dec) +
          Math.cos(lyra(91262).dec) *
            Math.cos(lyra(91971).dec) *
            Math.cos(lyra(91262).ra - lyra(91971).ra),
      ) / DEGREE;
    expect(px('vega', 'zeta') / (6.27 * sky)).toBeCloseTo(1, 2);
    const scaled = domeLayout(night(), { width: 410, height: 269 });
    const d2 = (id) => scaled.night.dots.find((d) => d.id === id);
    expect(
      Math.hypot(d2('dubhe').x - d2('polaris').x, d2('dubhe').y - d2('polaris').y),
    ).toBeCloseTo(px('dubhe', 'polaris') / 2, 0);
  });

  it('draws the Pleiades at three times that scale, Alcyone at (89, 302), Lyra with Vega at (575, 165)', () => {
    expect(dot('Alcyone').x).toBeCloseTo(89, 6);
    expect(dot('Alcyone').y).toBeCloseTo(302, 6);
    expect(dot('vega').x).toBeCloseTo(575, 6);
    expect(dot('vega').y).toBeCloseTo(165, 6);
    const px = Math.hypot(dot('Atlas').x - dot('Alcyone').x, dot('Atlas').y - dot('Alcyone').y);
    expect(px / (3 * 6.27 * real('Atlas', 'Alcyone'))).toBeCloseTo(1, 2);
  });

  it('turns the Dippers so that the line from Dubhe to Polaris leans 17 degrees to the right', () => {
    const d = dot('dubhe');
    const p = dot('polaris');
    const lean = Math.atan2(p.x - d.x, d.y - p.y) / DEGREE;
    expect(lean).toBeGreaterThan(16.9);
    expect(lean).toBeLessThan(17.1);
  });

  it('has twelve faint dots of the background at fixed places, the same on every frame', () => {
    const faint = found.night.dots.filter((d) => d.kind === 'background');
    expect(faint).toHaveLength(12);
    const again = domeLayout(night('bowl'), SKETCH).night.dots.filter(
      (d) => d.kind === 'background',
    );
    expect(again).toEqual(faint);
    expect(faint[0]).toMatchObject({ x: 120, y: 250 });
    const half = domeLayout(night(), { width: 410, height: 269 }).night.dots.filter(
      (d) => d.kind === 'background',
    );
    expect(half[0].x).toBeCloseTo(60, 6);
    expect(half[0].y).toBeCloseTo(125, 6);
  });

  it('has no planet and no star of the catalogue field: the dots are the figures and the twelve', () => {
    expect(found.night.dots.some((d) => d.id === 'planet' || d.kind === 'field')).toBe(false);
    expect(JSON.stringify(found.anchors)).not.toMatch(/planet/);
    const kinds = new Set(found.night.dots.map((d) => d.kind));
    expect([...kinds].sort()).toEqual(['background', 'lyra', 'pleiades', 'dipper'].sort());
  });

  it('has the chains of the figures and the four boxes of the regions, at the sketch sizes', () => {
    expect(found.night.chains.dipper.length).toBe(2);
    expect(found.night.chains.little.length).toBe(1);
    expect(found.night.chains.lyra.length).toBe(2);
    expect(found.night.regions.map((r) => r.id)).toEqual(REGIONS);
    const [one, two, three, four] = found.night.regions;
    const m = dot('megrez');
    expect([one.x, one.y]).toEqual([m.x - 12, m.y - 20]);
    expect([three.x, three.y, three.width, three.height]).toEqual([89 - 22, 302 - 20, 46, 38]);
    expect([two.width, two.height, four.width, four.height]).toEqual([28, 26, 24, 20]);
    const mizar = dot('mizar');
    expect([two.x, two.y]).toEqual([mizar.x - 14, mizar.y - 14]);
    const alcor = dot('alcor');
    expect(Math.hypot(alcor.x - mizar.x, alcor.y - mizar.y)).toBeCloseTo(0.9 * 6.27, 6);
  });

  it('draws the pointer line from Dubhe to Polaris, dashed, with a tick for each Merak-Dubhe step', () => {
    const { line, ticks } = found.night.pointer;
    expect(line).toEqual([
      { x: dot('dubhe').x, y: dot('dubhe').y },
      { x: dot('polaris').x, y: dot('polaris').y },
    ]);
    expect(ticks).toHaveLength(4);
    const ratio = night().night.pointer.ratio;
    ticks.forEach((tick, i) => {
      const k = (i + 1) / ratio;
      expect(tick.x).toBeCloseTo(line[0].x + (line[1].x - line[0].x) * k, 6);
      expect(tick.y).toBeCloseTo(line[0].y + (line[1].y - line[0].y) * k, 6);
    });
  });

  it('has an anchor for every name it shows, all of them among the labels, in the sketch type', () => {
    for (const id of Object.keys(found.anchors)) expect(LABELS, id).toContain(id);
    for (const id of [
      'polaris',
      'polaris-note',
      'little-dipper',
      'big-dipper',
      'lyra',
      'vega',
      'epsilon',
      'pleiades',
      'dubhe',
      'merak',
      'mizar-alcor',
      'ratio',
      'measure-megrez-dubhe',
      'measure-dubhe-merak',
      'region-1',
      'region-4',
    ]) {
      expect(found.anchors, id).toHaveProperty(id);
      expect(found.night.texts, id).toHaveProperty(id);
    }
    expect(LABELS).not.toContain('planet');
    expect(LABELS).not.toContain('region-5');
    const t = found.night.texts;
    expect(t['big-dipper']).toMatchObject({ size: 12, colour: '#9fb6dd', bold: false });
    expect(t.dubhe).toMatchObject({ size: 10, colour: '#dfe8f7' });
    expect(t['region-1']).toMatchObject({ size: 12, colour: '#f2ddb0', bold: true });
    expect(t.ratio).toMatchObject({ end: true, bold: false });
  });

  it('scales the type with the picture, never below ten pixels', () => {
    const small = domeLayout(night(), { width: 340, height: 223 }).night.texts;
    expect(small['big-dipper'].size).toBe(10);
    const big = domeLayout(night(), { width: 1640, height: 1076 }).night.texts;
    expect(big['big-dipper'].size).toBeCloseTo(24, 6);
  });

  it('marks the chosen region, and draws without writing text on the canvas', () => {
    expect(domeLayout(night('mizar'), SKETCH).night.regions.find((r) => r.chosen).id).toBe('mizar');
    for (const region of [null, 'bowl', 'pleiades', 'lyrae']) {
      const { ctx, log } = recorder();
      drawDome(ctx, night(region), SKETCH, { grid: 'horizon' });
      expect(log.length).toBeGreaterThan(50);
      expect(log.filter(([name]) => /Text/.test(name))).toEqual([]);
    }
  });
});
