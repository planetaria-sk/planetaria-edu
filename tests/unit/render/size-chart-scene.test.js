import { describe, it, expect } from 'vitest';
import { recorder } from '../_helpers/recorder.js';
import { ARCSECOND } from '../../../site/lib/physics/angles.js';
import { ENLARGEMENT, SATURN_TILT, sizeChart } from '../../../site/lib/core/size-chart.js';
import { chartLabels, chartLayout, drawChart } from '../../../site/lib/render/size-chart-scene.js';

const SIZE = { width: 720 };
const chart = sizeChart();
const found = chartLayout(chart, SIZE);
const STAGE = found.size;

describe('the size chart: one scale for everything but the enlarged detail', () => {
  it('draws every disc with the diameter its angle gives at the one scale', () => {
    for (const v of found.venus) expect(v.r * 2, v.id).toBeCloseTo(v.angle * found.scale, 6);
    for (const p of found.planets) {
      for (const d of [p.largest, p.smallest]) {
        expect(d.r * 2, `${p.id}`).toBeCloseTo(d.angle * found.scale, 6);
      }
    }
    expect(found.bar.x2 - found.bar.x1).toBeCloseTo(20 * ARCSECOND * found.scale, 6);
  });

  it('keeps every disc and the bar inside the stage, and no two discs of one row on each other', () => {
    const boxes = [...found.venus, ...found.planets.flatMap((p) => [p.largest, p.smallest])];
    for (const b of boxes) {
      expect(b.x - b.r).toBeGreaterThanOrEqual(0);
      expect(b.x + b.r).toBeLessThanOrEqual(STAGE.width);
      expect(b.y - b.r).toBeGreaterThanOrEqual(0);
      expect(b.y + b.r).toBeLessThanOrEqual(STAGE.height);
    }
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        if (Math.abs(a.y - b.y) > 1) continue;
        expect(Math.hypot(a.x - b.x, a.y - b.y), `${a.id} ${b.id}`).toBeGreaterThan(a.r + b.r);
      }
    }
    expect(found.bar.x1).toBeGreaterThanOrEqual(0);
    expect(found.bar.x2).toBeLessThanOrEqual(STAGE.width);
  });

  it('gives each Venus the lit fraction of its geometry and the terminator turned towards the same side', () => {
    expect(found.venus.map((v) => v.lit)).toEqual(chart.venus.map((v) => v.lit));
    expect(found.venus[2].lit).toBeCloseTo(0.5, 12);
  });

  it('draws Saturn with its rings flattened by the tilt, the Cassini division between B and A', () => {
    const saturn = found.planets.find((p) => p.id === 'saturn').largest;
    expect(saturn.rings.flatten).toBeCloseTo(Math.sin(SATURN_TILT), 12);
    expect(saturn.rings.outer / saturn.r).toBeCloseTo(2.27, 12);
    expect(saturn.rings.division.inner / saturn.r).toBeCloseTo(1.95, 12);
    expect(saturn.rings.division.outer / saturn.r).toBeCloseTo(2.03, 12);
    expect(saturn.layers).toEqual(['ringBack', 'disc', 'ringFront']);
  });

  it('draws the parallax of Proxima against the disc of Neptune, and again enlarged by exactly 20', () => {
    const p = found.proxima;
    expect(p.parallax.length / p.neptune.r / 2).toBeCloseTo(
      chart.proxima.parallax / chart.proxima.neptune,
      6,
    );
    expect(p.detail.scale / found.scale).toBeCloseTo(ENLARGEMENT, 9);
    expect(p.detail.parallax.length / p.parallax.length).toBeCloseTo(ENLARGEMENT, 6);
  });

  it('puts the bar of the parallax under the enlarged disc and the bar of the diameter of Neptune above it', () => {
    const d = found.proxima.detail;
    const under = d.parallax;
    expect(under.y).toBeGreaterThan(d.y + d.r);
    expect((under.x1 + under.x2) / 2).toBeCloseTo(d.x, 6);
    expect(under.length).toBeCloseTo(chart.proxima.parallax * d.scale, 6);
    const above = d.diameterBar;
    expect(above.y).toBeLessThan(d.y - d.r);
    // The bar of Neptune's own diameter, 2.4 arcsec at the enlarged scale, is as wide as the disc.
    expect(above.x2 - above.x1).toBeCloseTo(2 * d.r, 6);
    expect(above.x2 - above.x1).toBeCloseTo(chart.proxima.neptune * d.scale, 6);
    expect((above.x1 + above.x2) / 2).toBeCloseTo(d.x, 6);
    // Neither bar crosses the disc, and both stand inside the stage.
    for (const bar of [under, above]) {
      expect(bar.y - 4, 'bar').toBeGreaterThanOrEqual(0);
      expect(bar.y + 4).toBeLessThanOrEqual(STAGE.height);
      expect(bar.x1).toBeGreaterThanOrEqual(0);
      expect(bar.x2).toBeLessThanOrEqual(STAGE.width);
    }
  });

  it('draws Neptune with the dark spot and the small whitish cloud beside it, as the sketch has them', () => {
    const { ctx, log } = recorder();
    drawChart(ctx, found);
    const fills = log.filter(([n]) => n === 'set fillStyle').map(([, colour]) => colour);
    expect(fills).toContain('#2f4f9e');
    expect(fills).toContain('#e9f0ff');
    expect(found.proxima.detail.spot).toBeUndefined();
  });
});

describe('the words of the chart', () => {
  const labels = chartLabels(found);
  it('names everything, once, inside the stage', () => {
    expect(new Set(labels.map((l) => l.id)).size).toBe(labels.length);
    for (const id of [
      'venus',
      'venus-0',
      'venus-4',
      'mars',
      'mars-values',
      'jupiter',
      'jupiter-values',
      'saturn',
      'saturn-disc',
      'saturn-rings',
      'uranus',
      'neptune',
      'lyrae-ab',
      'lyrae-cd',
      'proxima',
      'detail',
      'detail-parallax',
      'detail-neptune',
      'bar',
      'coin',
    ]) {
      expect(
        labels.map((l) => l.id),
        id,
      ).toContain(id);
    }
    for (const l of labels) {
      expect(l.x, l.id).toBeGreaterThanOrEqual(0);
      expect(l.x, l.id).toBeLessThanOrEqual(STAGE.width);
      expect(l.y, l.id).toBeGreaterThanOrEqual(0);
      expect(l.y, l.id).toBeLessThanOrEqual(STAGE.height);
    }
  });
  it('has no label on the dark spot, and names the two bars of the detail and the pairs of epsilon Lyrae', () => {
    expect(labels.map((l) => l.id)).not.toContain('spot');
    const bar = labels.find((l) => l.id === 'detail-parallax');
    expect(bar.key).toBe('sim014.chart.parallaxBar');
    expect(bar.values.mas).toBeCloseTo(768.0665, 3);
    const neptune = labels.find((l) => l.id === 'detail-neptune');
    expect(neptune.key).toBe('sim014.chart.neptuneBar');
    expect(neptune.values.diameter).toBeCloseTo(2.4, 9);
    // One above the disc, one under it.
    expect(neptune.y).toBeLessThan(found.proxima.detail.y);
    expect(bar.y).toBeGreaterThan(found.proxima.detail.y);
    expect(labels.find((l) => l.id === 'lyrae-ab').key).toBe('sim014.chart.lyrae-ab');
  });

  it('draws without any text on the canvas', () => {
    const { ctx, log } = recorder();
    drawChart(ctx, found);
    expect(log.length).toBeGreaterThan(100);
    expect(log.filter(([name]) => /Text/.test(name))).toEqual([]);
  });
});
