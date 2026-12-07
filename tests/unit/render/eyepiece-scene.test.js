import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { recorder } from '../_helpers/recorder.js';
import { ROOT } from '../_helpers/scan.js';
import { REGIONS } from '../../../site/lib/core/night-view.js';
import { levelsOf, regionView } from '../../../site/lib/core/region-view.js';
import { ARCSECOND } from '../../../site/lib/physics/angles.js';
import { readCatalogue } from '../../../site/lib/physics/star-catalogue.js';
import { placeFixed } from '../../../site/lib/render/labels.js';
import { MARIA } from '../../../site/lib/physics/moon-face.js';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import {
  eyepieceLabels,
  eyepieceLayout,
  pairDirection,
  photoPlacement,
  drawEyepiece,
} from '../../../site/lib/render/eyepiece-scene.js';

const catalogue = readCatalogue(
  JSON.parse(readFileSync(join(ROOT, 'site/assets/data/catalogues/hyg-v42-bright.json'), 'utf8')),
);
const SIZE = { width: 360, height: 360 };
const layoutOf = (region, level = 0) =>
  eyepieceLayout(regionView({ catalogue, region, level }), SIZE);
const all = REGIONS.flatMap((region) =>
  Array.from({ length: levelsOf(region) }, (_, level) => [region, level]),
);

describe('the eyepiece: a round field with its own scale', () => {
  it.each(all)(
    'keeps everything of %s level %i inside the field, to one scale',
    (region, level) => {
      const found = layoutOf(region, level);
      const inside = (p, margin = 0) =>
        Math.hypot(p.x - found.cx, p.y - found.cy) <= found.radius - margin + 1e-6;
      for (const s of found.stars) expect(inside(s), `${s.id}`).toBe(true);
      for (const d of found.discs) expect(d.r, d.id).toBeLessThanOrEqual(found.radius);
      // The bar of the scale lies inside the stage and is as long as its angle at the scale.
      const view = regionView({ catalogue, region, level });
      expect(found.bar.x2 - found.bar.x1).toBeCloseTo(view.scaleBar.angle * found.scale, 6);
      expect(found.bar.x1).toBeGreaterThanOrEqual(0);
      expect(found.bar.x2).toBeLessThanOrEqual(SIZE.width);
    },
  );

  it('puts the stars as far apart as their angle says, at the scale: the pointers of the bowl', () => {
    const view = regionView({ catalogue, region: 'bowl' });
    const found = eyepieceLayout(view, SIZE);
    for (const span of found.spans) {
      const angle = view.angles.find((a) => a.id === span.id).value;
      const length = Math.hypot(span.b.x - span.a.x, span.b.y - span.a.y);
      // The view is an azimuthal map about its middle: distances not through the middle are off by
      // well under one per cent over a few degrees.
      expect(length / (angle * found.scale), span.id).toBeCloseTo(1, 1);
    }
  });

  it('puts east on the left and north up, as the sky is seen', () => {
    const view = regionView({ catalogue, region: 'mizar' });
    const found = eyepieceLayout(view, SIZE);
    const [a, b, alcor] = ['mizar-a', 'mizar-b', 'alcor'].map((id) =>
      found.stars.find((s) => s.id === id),
    );
    // Mizar is drawn as the pair A and B: its place is the middle of the two.
    const mizar = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const m = view.stars.find((s) => s.id === 'mizar');
    expect(Math.sign(mizar.x - found.cx)).toBe(-Math.sign(m.east));
    expect(Math.sign(found.cy - mizar.y)).toBe(Math.sign(m.north));
    expect(alcor.x).not.toBe(mizar.x);
  });

  it('draws the two discs of the Pleiades at one scale: the Moon is 31.6 arcmin wide, the cluster 110', () => {
    const found = layoutOf('pleiades');
    const extent = found.discs.find((d) => d.id === 'extent');
    const moon = found.discs.find((d) => d.id === 'moon');
    expect(extent.r / moon.r).toBeCloseTo(110 / (1896 / 60), 6);
  });
});

describe('the words of the eyepiece', () => {
  it.each(all)(
    'has a label for each name and each measure of %s level %i, inside the stage',
    (region, level) => {
      const found = layoutOf(region, level);
      const labels = eyepieceLabels(found);
      expect(labels.length).toBeGreaterThan(0);
      expect(new Set(labels.map((l) => l.id)).size).toBe(labels.length);
      for (const l of labels) {
        expect(l.x, l.id).toBeGreaterThanOrEqual(0);
        expect(l.x, l.id).toBeLessThanOrEqual(SIZE.width);
        expect(l.y, l.id).toBeGreaterThanOrEqual(0);
        expect(l.y, l.id).toBeLessThanOrEqual(SIZE.height);
        expect([
          'above',
          'below',
          'left',
          'right',
          'upperRight',
          'lowerRight',
          'aboveEnd',
        ]).toContain(l.side);
      }
      expect(labels.some((l) => l.id === 'bar')).toBe(true);
    },
  );

  it.each(all)('draws %s level %i without text on the canvas', (region, level) => {
    const { ctx, log } = recorder();
    drawEyepiece(ctx, layoutOf(region, level), {});
    expect(log.length).toBeGreaterThan(10);
    expect(log.filter(([name]) => /Text/.test(name))).toEqual([]);
  });
});

describe('the photograph of the Pleiades in the field', () => {
  const view = regionView({ catalogue, region: 'pleiades' });
  const found = eyepieceLayout(view, SIZE);
  const put = photoPlacement(found);
  /** Pixels (of the 4144 x 2822 original) of seven catalogue stars, found by eye and centroid. */
  const MEASURED = [
    ['Atlas', 2266, 2114],
    ['Maia', 1706, 1001],
    ['Merope', 2349, 1136],
    ['Taygeta', 1557, 798],
    ['Pleione', 2126, 2127],
    ['Celaeno', 1819, 634],
  ];

  it.each(MEASURED)(
    'lays the photograph so that %s falls on the star of the catalogue, within 40 arcsec',
    (name, px, py) => {
      const star = found.stars.find((s) => s.name === name);
      expect(star, name).toBeDefined();
      // The photograph is drawn in its reduced size: 1600 pixels across for 4144 of the original.
      const k = 1600 / 4144;
      const x = put.a * (px * k - 800) + put.c * (py * k - 545) + put.e;
      const y = put.b * (px * k - 800) + put.d * (py * k - 545) + put.f;
      const arcsecPerPixel = 1 / (found.scale * ARCSECOND);
      expect(Math.hypot(x - star.x, y - star.y) * arcsecPerPixel, name).toBeLessThan(40);
    },
  );

  it('turns the file by a quarter turn so that north is up and east to the left', () => {
    // The right of the file points to the north-west-south: a = ... the unit step along the file's
    // x axis goes up the screen or down; the matrix is a rotation (and no mirror) of a flat scale.
    expect(Math.abs(put.a * put.d - put.b * put.c)).toBeCloseTo(Math.hypot(put.a, put.b) ** 2, 9);
    expect(put.a * put.d - put.b * put.c).toBeGreaterThan(0);
  });
});

describe('drawing the photograph', () => {
  it('lays the picture on the field once, under the stars, only when one is given', () => {
    const found = layoutOf('pleiades');
    const without = recorder();
    drawEyepiece(without.ctx, found, {});
    expect(without.log.some(([name]) => name === 'drawImage')).toBe(false);
    const withImage = recorder();
    drawEyepiece(withImage.ctx, found, { photo: { image: {} } });
    expect(withImage.log.filter(([name]) => name === 'drawImage')).toHaveLength(1);
    const names = withImage.log.map(([name]) => name);
    expect(names.indexOf('drawImage')).toBeLessThan(names.lastIndexOf('fill'));
  });
});

describe('the close pairs of the first views, drawn as pairs (owner, stage two)', () => {
  const dots = (region) => {
    const view = regionView({ catalogue, region });
    return { view, found: eyepieceLayout(view, SIZE) };
  };

  it('draws Mizar A and B just touching, as the scale gives less than their size', () => {
    const { view, found } = dots('mizar');
    const a = found.stars.find((s) => s.id === 'mizar-a');
    const b = found.stars.find((s) => s.id === 'mizar-b');
    expect(found.stars.find((s) => s.id === 'mizar')).toBeUndefined();
    const true_px = view.doubles[0].separation * found.scale;
    expect(true_px).toBeLessThan(a.r + b.r);
    expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(a.r + b.r, 6);
    // B lies to the south-east of A on the sky: east is the left of the picture, so below left.
    expect(b.y).toBeGreaterThan(a.y);
    expect(b.x).toBeLessThan(a.x);
    // The middle of the two is where the star is, and Alcor is where the catalogue puts it.
    const [mizar] = view.stars.filter((s) => s.id === 'mizar');
    expect((a.x + b.x) / 2).toBeCloseTo(found.cx - mizar.east * found.scale, 6);
    expect((a.y + b.y) / 2).toBeCloseTo(found.cy - mizar.north * found.scale, 6);
  });

  it('names Mizar A and Mizar B, and keeps the span to Alcor', () => {
    const { found } = dots('mizar');
    const labels = eyepieceLabels(found);
    const a = labels.find((l) => l.id === 'star-mizar-a');
    const b = labels.find((l) => l.id === 'star-mizar-b');
    expect(a.key).toBe('sim014.star.mizar0.a');
    expect(b.key).toBe('sim014.star.mizar0.b');
    // The dots touch, so the names stand apart: the upper one above its dot, the lower below.
    expect([a.side, b.side]).toEqual(['above', 'below']);
    expect(labels.some((l) => l.id === 'span-mizar-alcor')).toBe(true);
  });
});

describe('epsilon Lyrae: a beam from each star opens into a round enlarged view (owner, last round)', () => {
  const view = regionView({ catalogue, region: 'lyrae' });
  const found = eyepieceLayout(view, SIZE);
  const r = found.radius;
  const left = (id) => found.stars.filter((s) => s.id.startsWith(`${id}-`));
  const right = (id) => found.stars.filter((s) => s.id.startsWith(`lens-${id}-`));
  const unit = ([a, b]) => {
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  };

  it('has no small circles, no joining lines and no outline on the round views', () => {
    expect(found.circles).toBeUndefined();
    expect(found.joins).toBeUndefined();
    const { ctx, log } = recorder();
    drawEyepiece(ctx, found, {});
    // The accent colour stays on what is measured: no arc is stroked in it.
    let stroke = null;
    let arc = false;
    const accentArcs = [];
    for (const [name, ...args] of log) {
      if (name === 'beginPath') arc = false;
      else if (name === 'arc') arc = true;
      else if (name === 'set strokeStyle') stroke = args[0];
      else if (name === 'stroke' && arc && String(stroke).toLowerCase() === '#f2ddb0')
        accentArcs.push(stroke);
    }
    expect(accentArcs).toEqual([]);
  });

  it('draws each round view as a filled disc, with no outline, and a beam with a gradient to it', () => {
    expect(found.lenses).toHaveLength(2);
    const { ctx, log } = recorder();
    drawEyepiece(ctx, found, {});
    expect(log.filter(([name]) => name === 'createLinearGradient')).toHaveLength(2);
    expect(log).toContainEqual(['set fillStyle', found.lensColour]);
    // Each round view is an arc that is filled; none is stroked at its place.
    for (const lens of found.lenses) {
      const i = log.findIndex(
        ([name, x, y, r]) => name === 'arc' && x === lens.x && y === lens.y && r === lens.r,
      );
      expect(i, lens.id).toBeGreaterThan(0);
      expect(log[i + 1][0]).toBe('fill');
    }
    for (const lens of found.lenses) {
      expect(lens.x).toBeGreaterThan(found.cx);
      expect(Math.hypot(lens.x - found.cx, lens.y - found.cy) + lens.r).toBeLessThan(r);
    }
    const [one, two] = found.lenses;
    expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeGreaterThan(one.r + two.r);
    // The northern star (the upper one) has the upper view.
    expect(one.y).toBeLessThan(two.y);
  });

  it('opens each beam from the star, the tip, to the two tangent points on its round view', () => {
    expect(found.beams).toHaveLength(2);
    found.beams.forEach((beam, i) => {
      const lens = found.lenses[i];
      const [a, b] = left(`epsilon${i + 1}`);
      expect(beam.tip.x).toBeCloseTo((a.x + b.x) / 2, 6);
      expect(beam.tip.y).toBeCloseTo((a.y + b.y) / 2, 6);
      for (const t of [beam.a, beam.b]) {
        expect(Math.hypot(t.x - lens.x, t.y - lens.y)).toBeCloseTo(lens.r, 6);
        // Tangent: the radius to the point is at a right angle to the edge of the beam.
        const dot = (t.x - lens.x) * (t.x - beam.tip.x) + (t.y - lens.y) * (t.y - beam.tip.y);
        expect(
          Math.abs(dot) / (lens.r * Math.hypot(t.x - beam.tip.x, t.y - beam.tip.y)),
        ).toBeLessThan(1e-9);
      }
    });
  });

  it('puts the wide pair far to the left, 208 arcseconds apart at the scale', () => {
    for (const id of ['epsilon1', 'epsilon2'])
      for (const s of left(id)) expect(s.x).toBeLessThan(found.cx - 0.4 * r);
    const span = found.spans.find((x) => x.id === 'wide');
    expect(Math.hypot(span.b.x - span.a.x, span.b.y - span.a.y) / found.scale).toBeCloseTo(
      view.angles.find((a) => a.id === 'wide').value,
      2,
    );
    expect(view.angles.find((a) => a.id === 'wide').value / ARCSECOND).toBeCloseTo(208, -1);
  });

  it('draws each star on the left as two dots just touching, in the same direction as its pair in the round view, for both stars, from one function of the position angle', () => {
    view.doubles.forEach((double, i) => {
      const id = `epsilon${i + 1}`;
      const [a, b] = left(id);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeCloseTo(a.r + b.r, 6);
      const want = pairDirection(double.positionAngle);
      const onLeft = unit([a, b]);
      const [c, d] = right(id);
      const inView = unit([c, d]);
      expect(onLeft.x).toBeCloseTo(want.x, 9);
      expect(onLeft.y).toBeCloseTo(want.y, 9);
      expect(inView.x).toBeCloseTo(want.x, 9);
      expect(inView.y).toBeCloseTo(want.y, 9);
    });
    // East to the left and north up: a position angle of 0 points up, 90 degrees to the left.
    expect(pairDirection(0).y).toBeCloseTo(-1, 12);
    expect(pairDirection(Math.PI / 2).x).toBeCloseTo(-1, 12);
  });

  it('shows each pair in its round view at eight times the scale, the short line between the two stars', () => {
    for (const [i, key] of [
      [1, 'ab'],
      [2, 'cd'],
    ]) {
      const [c, d] = right(`epsilon${i}`);
      const apart = Math.hypot(d.x - c.x, d.y - c.y);
      const true_px = view.angles.find((x) => x.id === key).value * found.scale * 8;
      expect(apart).toBeGreaterThanOrEqual(true_px - 1e-9);
      const lens = found.lenses[i - 1];
      expect((c.x + d.x) / 2).toBeCloseTo(lens.x, 6);
      expect((c.y + d.y) / 2).toBeCloseTo(lens.y, 6);
      const span = found.spans.find((x) => x.id === key);
      expect(span.a.x).toBeCloseTo(c.x, 9);
      expect(span.b.y).toBeCloseTo(d.y, 9);
    }
  });

  it('names the star above its two dots for the first and below them for the second, inside the round field, and states the enlargement', () => {
    const labels = eyepieceLabels(found);
    const one = labels.find((l) => l.id === 'star-epsilon1');
    const two = labels.find((l) => l.id === 'star-epsilon2');
    expect(one.side).toBe('above');
    expect(two.side).toBe('below');
    for (const l of [one, two]) {
      const size = { width: 8 * 7 + 8, height: 18 };
      const box = {
        ...placeFixed({ x: l.x, y: l.y, radius: l.radius, side: l.side }, size),
        ...size,
      };
      for (const [x, y] of [
        [box.x, box.y],
        [box.x + box.width, box.y],
        [box.x, box.y + box.height],
        [box.x + box.width, box.y + box.height],
      ])
        expect(Math.hypot(x - found.cx, y - found.cy), l.id).toBeLessThan(r - 2);
    }
    const ids = labels.map((l) => l.id);
    for (const id of ['span-wide', 'span-ab', 'span-cd', 'enlarged']) expect(ids, id).toContain(id);
    const enlarged = labels.find((l) => l.id === 'enlarged');
    expect(enlarged.factor).toBe(8);
    // Between the two round views: the whole box stands clear of both discs.
    const text = 'zväčšené 8×';
    const size = { width: 8 * text.length + 8, height: 18 };
    const box = {
      ...placeFixed(
        { x: enlarged.x, y: enlarged.y, radius: enlarged.radius, side: enlarged.side },
        size,
      ),
      ...size,
    };
    for (const lens of found.lenses) {
      const nx = Math.max(box.x, Math.min(lens.x, box.x + box.width));
      const ny = Math.max(box.y, Math.min(lens.y, box.y + box.height));
      expect(Math.hypot(nx - lens.x, ny - lens.y)).toBeGreaterThan(lens.r);
    }
  });

  it('draws the round views with no outline and no accent line but the three spans', () => {
    const { ctx, log } = recorder();
    drawEyepiece(ctx, found, {});
    let stroke = null;
    const accent = [];
    for (let i = 0; i < log.length; i++) {
      const [name, ...args] = log[i];
      if (name === 'set strokeStyle') stroke = String(args[0]).toLowerCase();
      if (name === 'stroke' && stroke === '#f2ddb0') accent.push(i);
      // No stroke follows the arc of a round view.
      if (name === 'arc' && found.lenses.some((l) => l.x === args[0] && l.y === args[1])) {
        const next = log
          .slice(i + 1)
          .find(([n]) => n === 'stroke' || n === 'fill' || n === 'beginPath');
        expect(next[0]).toBe('fill');
      }
    }
    expect(accent).toHaveLength(found.spans.length);
  });

  it('has no further views', () => {
    expect(levelsOf('lyrae')).toBe(1);
  });
});

describe('the Pleiades in a round picture, the photograph turned and moved up (owner, stage three)', () => {
  const view = regionView({ catalogue, region: 'pleiades' });
  const found = eyepieceLayout(view, SIZE);

  it('is round: the stars and the ring lie within the circle, the ring whole', () => {
    expect(found.square).toBeUndefined();
    const inside = (x, y, r = 0) =>
      Math.hypot(x - found.cx, y - found.cy) + r <= found.radius + 1e-6;
    for (const s of found.stars) expect(inside(s.x, s.y), s.id).toBe(true);
    const ring = found.discs.find((d) => d.id === 'extent');
    expect(inside(ring.x, ring.y, ring.r)).toBe(true);
  });

  it('puts the Moon inside the round view, in its dark area at the bottom right, under the dashed circle, to the scale of the photograph', () => {
    for (const size of [
      { width: 374, height: 440 },
      { width: 336, height: 420 },
      { width: 322, height: 400 },
      SIZE,
    ]) {
      const f = eyepieceLayout(view, size);
      const moon = f.discs.find((d) => d.id === 'moon');
      const ring = f.discs.find((d) => d.id === 'extent');
      const where = `${size.width}x${size.height}`;
      expect(moon.r / f.scale, where).toBeCloseTo(
        view.discs.find((d) => d.id === 'moon').radius,
        12,
      );
      // Wholly inside the eyepiece, at the bottom right.
      expect(Math.hypot(moon.x - f.cx, moon.y - f.cy) + moon.r, where).toBeLessThan(f.radius);
      expect(moon.x, where).toBeGreaterThan(f.cx);
      expect(moon.y, where).toBeGreaterThan(f.cy);
      // Clear of the dashed circle of the cluster.
      expect(Math.hypot(moon.x - ring.x, moon.y - ring.y), where).toBeGreaterThan(ring.r + moon.r);
      // Clear of every star name, and its own label inside the eyepiece.
      for (const l of eyepieceLabels(f).filter((x) => x.text || x.id === 'disc-moon')) {
        const text = l.text ?? 'Mesiac 31,6′';
        // A name is about 8 px a letter; the label of the Moon, in bold digits, 6.5.
        const size2 = { width: (l.text ? 8 : 6.5) * text.length + 8, height: 18 };
        const b = {
          ...placeFixed({ x: l.x, y: l.y, radius: l.radius, side: l.side }, size2),
          ...size2,
        };
        if (l.id === 'disc-moon') {
          const rx = Math.max(b.x, Math.min(ring.x, b.x + b.width));
          const ry = Math.max(b.y, Math.min(ring.y, b.y + b.height));
          const far = Math.max(
            ...[
              [b.x, b.y],
              [b.x + b.width, b.y],
              [b.x, b.y + b.height],
              [b.x + b.width, b.y + b.height],
            ].map(([x, y]) => Math.hypot(x - ring.x, y - ring.y)),
          );
          // The label stands wholly outside the dashed circle of the cluster.
          expect(
            Math.hypot(rx - ring.x, ry - ring.y) > ring.r || far < ring.r,
            `${where} moon label on the ring`,
          ).toBe(true);
          for (const [x, y] of [
            [b.x, b.y],
            [b.x + b.width, b.y],
          ])
            expect(Math.hypot(x - f.cx, y - f.cy), `${where} moon label`).toBeLessThan(f.radius);
          continue;
        }
        const nx = Math.max(b.x, Math.min(moon.x, b.x + b.width));
        const ny = Math.max(b.y, Math.min(moon.y, b.y + b.height));
        expect(Math.hypot(nx - moon.x, ny - moon.y), `${where} ${l.id}`).toBeGreaterThan(moon.r);
      }
      // The bar stays under the eyepiece, as long as 60 arcminutes at the scale.
      expect(f.bar.y, where).toBeGreaterThan(f.cy + f.radius);
      expect(f.bar.angle / ARCSECOND, where).toBeCloseTo(3600, 6);
      expect((f.bar.x2 - f.bar.x1) / f.scale, where).toBeCloseTo(f.bar.angle, 9);
    }
  });

  it('turns the sky 17 degrees clockwise: north, found from the named stars, leans 17 degrees to the right of up', () => {
    // The direction of north on the picture, fitted to the named stars: the turn that takes the
    // north-up map of their catalogue offsets to their places on the picture.
    const named = found.stars.filter((s) => s.name);
    expect(named.length).toBeGreaterThanOrEqual(6);
    const offsets = named.map((s) => {
      const star = view.stars.find((v) => v.id === s.id);
      return {
        x: -star.east,
        y: -star.north,
        px: s.x - found.cx,
        py: s.y - found.cy + view.lift * found.scale,
      };
    });
    let sin = 0;
    let cos = 0;
    for (const o of offsets) {
      cos += o.x * o.px + o.y * o.py;
      sin += o.x * o.py - o.y * o.px;
    }
    const clockwise = Math.atan2(sin, cos) / DEGREE;
    expect(clockwise).toBeCloseTo(17, 1);
    expect(found.north.angle / DEGREE).toBeCloseTo(17, 1);
  });

  it('moves the cluster up by a quarter of the 112 arcminutes of the photograph', () => {
    const extent = found.discs.find((d) => d.id === 'extent');
    expect((found.cy - extent.y) / found.scale / (Math.PI / 10800)).toBeCloseTo(112.4 / 4, 0);
  });

  it('keeps the photograph registered with the stars after the turn and the lift', () => {
    const put = photoPlacement(found);
    // Atlas, measured at pixel (2266, 2114) of the original, falls on the star within 40 arcsec.
    const star = found.stars.find((s) => s.name === 'Atlas');
    const k = 1600 / 4144;
    const x = put.a * (2266 * k - 800) + put.c * (2114 * k - 545) + put.e;
    const y = put.b * (2266 * k - 800) + put.d * (2114 * k - 545) + put.f;
    expect(Math.hypot(x - star.x, y - star.y) / found.scale / ARCSECOND).toBeLessThan(40);
  });

  it('draws the Moon with the face of the ten seas, a full Moon', () => {
    const { ctx, log } = recorder();
    drawEyepiece(ctx, found, {});
    const ellipses = log.filter(([name]) => name === 'ellipse');
    expect(ellipses.length).toBeGreaterThanOrEqual(MARIA.length);
  });
});

describe('the order of importance of the labels of the eyepiece', () => {
  it('puts the measures and the scale first and the names of the stars after, the brightest first', () => {
    const labels = eyepieceLabels(layoutOf('pleiades'));
    const ranks = labels.map((l) => l.rank);
    expect(ranks.every((r) => Number.isFinite(r))).toBe(true);
    const names = labels.filter((l) => l.id.startsWith('star-'));
    const others = labels.filter((l) => !l.id.startsWith('star-'));
    expect(Math.max(...others.map((l) => l.rank))).toBeLessThan(
      Math.min(...names.map((l) => l.rank)),
    );
    const alcyone = names.find((l) => l.text === 'Alcyone');
    const faintest = names.reduce((a, b) => (b.rank > a.rank ? b : a));
    expect(alcyone.rank).toBeLessThan(faintest.rank);
  });

  it('puts the label of the scale bar above the bar, clear of the rows of the hand and the eye', () => {
    const labels = eyepieceLabels(layoutOf('mizar'));
    expect(labels.find((l) => l.id === 'bar').side).toBe('above');
  });
});

describe('the sides of the names of the Pleiades (owner, stage two)', () => {
  const found = layoutOf('pleiades');
  const labels = eyepieceLabels(found).filter((l) => l.id.startsWith('star-'));

  it('names nine stars of the cluster, brightest first', () => {
    expect(labels.length).toBeGreaterThanOrEqual(9);
    const texts = labels.map((l) => l.text);
    for (const name of [
      'Alcyone',
      'Atlas',
      'Electra',
      'Maia',
      'Merope',
      'Taygeta',
      'Pleione',
      'Celaeno',
      'Asterope',
    ]) {
      expect(texts, name).toContain(name);
    }
  });

  it('gives each name the side at which, with the width of its letters, it stands on no brighter one, so that at most three of the faintest are left out', () => {
    // The width of a name: eight pixels a letter and eight of padding, a height of 18.
    const box = (l) => {
      const size = { width: 8 * l.text.length + 8, height: 18 };
      const at = placeFixed({ x: l.x, y: l.y, radius: l.radius, side: l.side }, size);
      return { ...at, ...size };
    };
    const kept = [];
    const left = [];
    for (const l of labels) {
      const b = box(l);
      const crossing = kept.some(
        (k) =>
          b.x < k.x + k.width &&
          k.x < b.x + b.width &&
          b.y < k.y + k.height &&
          k.y < b.y + b.height,
      );
      if (crossing) left.push(l.text);
      else kept.push(b);
    }
    expect(left.length, left.join(', ')).toBeLessThanOrEqual(3);
    expect(left).not.toContain('Alcyone');
  });
});
