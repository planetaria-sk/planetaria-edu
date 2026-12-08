// SIM-022.4: the ticks of each detail axis are data, each with its distance and its position as a
// share of the axis; an object stands between its two neighbouring ticks by the logarithm of its
// distance. No object is placed by hand.
import { describe, it, expect } from 'vitest';
import { ASTRONOMICAL_UNIT as AU, LIGHT_YEAR as LY } from '../../../site/lib/physics/constants.js';
import {
  DETAIL_END,
  DETAIL_TICKS,
  EDGE,
  LANDMARKS,
  OBJECTS,
  RUNGS,
  RUNG_IDS,
} from '../../../site/lib/physics/ladder-data.js';
import { detailScale } from '../../../site/lib/core/ladder-axes.js';

const reach = (rung) => {
  const r = RUNGS.find((one) => one.id === rung);
  return { from: r.from, to: r.to, ticks: DETAIL_TICKS[rung], end: DETAIL_END[rung] };
};
const WIDTH = 1000;
const share = (scale, distance) =>
  (scale.x(distance) - scale.core.x0) / (scale.core.x1 - scale.core.x0);
const at = (rung, distance) => share(detailScale(reach(rung), WIDTH), distance);
const tickShare = (rung, distance) =>
  DETAIL_TICKS[rung].find((t) => Math.abs(t.distance / distance - 1) < 1e-9).share;

describe('SIM-022.4 the ticks of each rung are data', () => {
  it('has a list of ticks for every rung, increasing in distance and in position, inside (0, 1)', () => {
    for (const id of RUNG_IDS) {
      const ticks = DETAIL_TICKS[id];
      expect(ticks.length, id).toBeGreaterThanOrEqual(3);
      for (let i = 0; i < ticks.length; i++) {
        expect(ticks[i].share, id).toBeGreaterThan(0);
        expect(ticks[i].share, id).toBeLessThan(1);
        if (i > 0) {
          expect(ticks[i].distance, id).toBeGreaterThan(ticks[i - 1].distance);
          expect(ticks[i].share, id).toBeGreaterThan(ticks[i - 1].share);
        }
      }
    }
  });

  it('puts every tick where its share says, on the axis of the reach', () => {
    for (const id of RUNG_IDS) {
      const scale = detailScale(reach(id), WIDTH);
      expect(scale.ticks.map((t) => t.distance)).toEqual(DETAIL_TICKS[id].map((t) => t.distance));
      for (const tick of DETAIL_TICKS[id]) {
        expect(share(scale, tick.distance), id).toBeCloseTo(tick.share, 9);
      }
      expect(share(scale, RUNGS.find((r) => r.id === id).from)).toBeCloseTo(0, 9);
    }
  });

  it('stands every object between the right two ticks, in order, by the logarithm of its distance', () => {
    for (const id of RUNG_IDS) {
      const r = reach(id);
      const scale = detailScale(r, WIDTH);
      const anchors = [
        { distance: r.from, share: 0 },
        ...r.ticks,
        { distance: r.end ?? r.to, share: 1 },
      ];
      const mine = [
        ...OBJECTS.filter((o) => o.rung === id),
        ...LANDMARKS.filter((o) => o.rung === id),
      ].sort((p, q) => p.distance - q.distance);
      let last = -1;
      for (const one of mine) {
        const i = anchors.findIndex(
          (a, k) => k < anchors.length - 1 && one.distance <= anchors[k + 1].distance * (1 + 1e-12),
        );
        const [a, b] = [anchors[Math.max(i, 0)], anchors[Math.max(i, 0) + 1]];
        const t =
          (Math.log(one.distance) - Math.log(a.distance)) /
          (Math.log(b.distance) - Math.log(a.distance));
        const expected = a.share + t * (b.share - a.share);
        expect(share(scale, one.distance), `${id} ${one.id}`).toBeCloseTo(expected, 9);
        expect(share(scale, one.distance), `${id} ${one.id} order`).toBeGreaterThan(last);
        last = share(scale, one.distance);
      }
    }
  });
});

describe('SIM-022.4 the owner targets, as positions of ticks', () => {
  const OLD = {
    radar: { 0.01: 0.165, 0.1: 0.445 },
    parallax: { 100: 0.388 },
    cepheids: { 1e4: 0.201 },
  };

  it('radar: a tick at 0.01 au; the step to 0.1 au the least that reads; Venus left; the Sun stays', () => {
    const r = DETAIL_TICKS.radar;
    expect(r.map((t) => t.distance / AU)).toEqual([0.01, 0.1, 1].map((x) => expect.closeTo(x, 9)));
    expect(tickShare('radar', 0.01 * AU)).toBeCloseTo(OLD.radar[0.01], 2);
    const step = tickShare('radar', 0.1 * AU) - tickShare('radar', 0.01 * AU);
    expect(step).toBeGreaterThanOrEqual(0.085);
    expect(step).toBeLessThanOrEqual(0.12);
    expect(tickShare('radar', AU)).toBeCloseTo(0.726, 2);
    const venus = OBJECTS.find((o) => o.id === 'venus').distance;
    expect(at('radar', venus)).toBeLessThan(0.5);
    expect(at('radar', AU)).toBeCloseTo(0.726, 2);
    expect(at('radar', RUNGS[0].to)).toBeCloseTo(1, 9);
  });

  it('parallax: 100 ly a third of the way to 10 ly; Polaris midway between 100 ly and 1 kly', () => {
    const ten = tickShare('parallax', 10 * LY);
    const hundred = tickShare('parallax', 100 * LY);
    expect(hundred).toBeCloseTo(OLD.parallax[100] - (OLD.parallax[100] - ten) / 3, 2);
    const kly = tickShare('parallax', 1e3 * LY);
    const polaris = at('parallax', OBJECTS.find((o) => o.id === 'polaris').distance);
    expect(polaris).toBeGreaterThan(hundred);
    expect(polaris).toBeLessThan(kly);
    expect(Math.abs(polaris - (hundred + kly) / 2)).toBeLessThan(0.025);
  });

  it('cepheids: 10 kly halfway towards 1 kly; the galaxies and their scale move left', () => {
    const one = tickShare('cepheids', 1e3 * LY);
    expect(tickShare('cepheids', 1e4 * LY)).toBeCloseTo((one + OLD.cepheids[1e4]) / 2, 1);
    const old = { lmc: 0.435, andromeda: 0.665, m101: 0.844 };
    for (const [id, was] of Object.entries(old)) {
      const now = at('cepheids', OBJECTS.find((o) => o.id === id).distance);
      expect(now, id).toBeLessThan(was);
      expect(was - now, id).toBeLessThan(0.15);
    }
  });

  it('supernovae: SN 1994D just past the hatched strip, a type Ia between 1 and 10 Gly', () => {
    const sn = at('supernovae', OBJECTS.find((o) => o.id === 'sn1994d').distance);
    expect(sn).toBeGreaterThan(0.02);
    expect(sn).toBeLessThan(0.1);
    const between = OBJECTS.filter(
      (o) => o.rung === 'supernovae' && o.distance > 1e9 * LY && o.distance < 1e10 * LY,
    );
    expect(between.map((o) => o.id)).toEqual(['iptf16geu']);
  });

  it('redshift: the microwave background has room between JADES-GS-z14-0 and the edge', () => {
    const cmb = LANDMARKS.find((o) => o.id === 'cmb');
    const jades = OBJECTS.find((o) => o.id === 'jades');
    expect(cmb.distance).toBeGreaterThan(jades.distance);
    expect(cmb.distance).toBeLessThan(EDGE.distance);
    expect(DETAIL_END.redshift).toBe(EDGE.distance);
    const a = at('redshift', jades.distance);
    const b = at('redshift', cmb.distance);
    expect(b - a).toBeGreaterThan(0.07);
    expect(b).toBeLessThan(1);
    // The objects are spread: no two within 0.08 of the axis.
    const xs = OBJECTS.filter((o) => o.rung === 'redshift')
      .map((o) => at('redshift', o.distance))
      .sort((p, q) => p - q);
    for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThan(0.08);
  });
});
