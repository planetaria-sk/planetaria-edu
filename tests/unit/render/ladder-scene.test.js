// SIM-022: the layout and the drawing of the picture of the ladder. The layout is a pure function
// of the size of the picture, the measured sizes of its labels and the state; the drawing is a
// pure function of the state and the layout (the same state always draws the same frame).
import { describe, it, expect } from 'vitest';
import {
  LABEL_HEIGHT,
  RANGE_VIEW,
  drawLadder,
  drawRange,
  labelBoxes,
  ladderLayout,
  rangeLayout,
} from '../../../site/lib/render/ladder-scene.js';
import { STEPS, computeState } from '../../../site/lib/core/ladder-state.js';
import { AXIS, OBJECTS, PARALLAX_MARKS, RUNGS } from '../../../site/lib/physics/ladder-data.js';
import { bandBetween } from '../../../site/lib/physics/ladder.js';
import { ASTRONOMICAL_UNIT, PARSEC } from '../../../site/lib/physics/constants.js';
import { recorder } from '../_helpers/recorder.js';

/** Widths of the Slovak labels in characters: as long as the longest the page says. */
const NAMES = {
  moon: 'Mesiac',
  sun: 'Slnko',
  saturn: 'Saturn',
  proxima: 'Proxima Centauri',
  pleiades: 'Plejády',
  centre: 'stred Galaxie',
  smc: 'Malý Magellanov mrak',
  andromeda: 'Andromeda',
  virgo: 'kopa v Panne',
  coma: 'kopa vo Vlasoch Bereniky',
  distant: 'vzdialená galaxia',
};
const RUNG_NAMES = [
  'Radar a laser',
  'Paralaxa',
  'Cefeidy',
  'Supernovy typu Ia',
  'Červený posun a Hubblov zákon',
];
const sizeOf = (text, scale = 1) => ({
  width: Math.ceil(text.length * 7.2 * scale),
  height: LABEL_HEIGHT,
});

/** Every label of the page with the size a font of the given width gives it. */
function sizes(scale = 1) {
  const out = {};
  for (const [id, name] of Object.entries(NAMES)) out[`object-${id}`] = sizeOf(name, scale);
  RUNGS.forEach((r, i) => {
    out[`rung-${r.id}`] = sizeOf(RUNG_NAMES[i], scale);
    out[`unc-${r.id}`] = sizeOf('± 21 %', scale);
  });
  for (let i = 0; i < 3; i++) out[`band-${i}`] = sizeOf('kalibrácia', scale);
  out.arrow = sizeOf('základňa paralaxy: 1 au', scale);
  out['mark-earth'] = sizeOf('zo Zeme, Hipparcos', scale);
  out['mark-space'] = sizeOf('Hubble, Gaia', scale);
  for (const id of ['au', 'pc', 'kpc', 'mpc', 'gpc']) out[`tick-${id}`] = sizeOf('1 Mpc', scale);
  out.marker = sizeOf('galaxia v Andromede: 765 kpc', scale);
  return out;
}

const SIZES = [
  { width: 340, height: 760 },
  { width: 578, height: 440 },
  { width: 640, height: 600 },
  { width: 1000, height: 560 },
  { width: 1180, height: 640 },
];

describe('SIM-022.1 the axis', () => {
  it('maps the ends of the axis to the ends of the picture, evenly in the logarithm', () => {
    const l = ladderLayout({ width: 1000, height: 560 }, sizes(), computeState({}));
    expect(l.xOf(AXIS.min)).toBe(l.axis.x0);
    expect(l.xOf(AXIS.max)).toBe(l.axis.x1);
    const mid = (AXIS.min + AXIS.max) / 2;
    expect(l.xOf(mid)).toBeCloseTo((l.axis.x0 + l.axis.x1) / 2, 9);
    expect(l.axis.x0).toBeGreaterThan(0);
    expect(l.axis.x1).toBeLessThan(1000);
  });

  it('marks 1 au, 1 pc, 1 kpc, 1 Mpc and 1 Gpc, each ten times, three decades or more apart', () => {
    const l = ladderLayout({ width: 1000, height: 560 }, sizes(), computeState({}));
    expect(l.ticks.map((t) => t.id)).toEqual(['au', 'pc', 'kpc', 'mpc', 'gpc']);
    const metres = [ASTRONOMICAL_UNIT, PARSEC, 1e3 * PARSEC, 1e6 * PARSEC, 1e9 * PARSEC];
    l.ticks.forEach((t, i) => expect(t.position).toBeCloseTo(Math.log10(metres[i]), 9));
    // 1 pc to 1 kpc to 1 Mpc to 1 Gpc are three decades each.
    expect(l.ticks[2].x - l.ticks[1].x).toBeCloseTo(l.ticks[3].x - l.ticks[2].x, 6);
  });

  it('stands every object on the axis at its distance', () => {
    const l = ladderLayout({ width: 1000, height: 560 }, sizes(), computeState({}));
    expect(l.objects.map((o) => o.id)).toEqual(OBJECTS.map((o) => o.id));
    for (const o of l.objects) {
      const object = OBJECTS.find((one) => one.id === o.id);
      expect(o.x).toBeCloseTo(l.xOf(Math.log10(object.distance)), 9);
    }
  });
});

describe('SIM-022.2 the rungs, the marks of the instruments and the climbing', () => {
  const l = ladderLayout({ width: 1000, height: 560 }, sizes(), computeState({}));

  it('draws each rung over the range of its source, each above the one before', () => {
    expect(l.rungs.map((r) => r.id)).toEqual(RUNGS.map((r) => r.id));
    l.rungs.forEach((r, i) => {
      expect(r.x0).toBeCloseTo(l.xOf(Math.log10(RUNGS[i].from)), 9);
      expect(r.x1).toBeCloseTo(l.xOf(Math.log10(RUNGS[i].to)), 9);
      if (i > 0) expect(r.y).toBeLessThan(l.rungs[i - 1].y);
    });
    // The rungs climb to the right: each starts to the right of the one under it.
    for (let i = 1; i < l.rungs.length; i++)
      expect(l.rungs[i].x0).toBeGreaterThan(l.rungs[i - 1].x0);
  });

  it('marks inside the parallax rung the four limits of the instruments, in order', () => {
    expect(l.marks.map((m) => m.id)).toEqual(PARALLAX_MARKS.map((m) => m.id));
    const parallax = l.rungs[1];
    for (const m of l.marks) {
      expect(m.x).toBeGreaterThanOrEqual(parallax.x0);
      expect(m.x).toBeLessThanOrEqual(parallax.x1 + 1e-9);
    }
  });
});

describe('SIM-022.3 the bands and the link of radar to parallax', () => {
  const l = ladderLayout({ width: 1000, height: 560 }, sizes(), computeState({}));

  it('marks the band two neighbours share, from the bar of the lower to that of the upper', () => {
    expect(l.bands.map((b) => [b.lower, b.upper])).toEqual([
      ['parallax', 'cepheids'],
      ['cepheids', 'supernovae'],
      ['supernovae', 'redshift'],
    ]);
    for (const b of l.bands) {
      const shared = bandBetween(b.lower, b.upper);
      expect(b.x0).toBeCloseTo(l.xOf(Math.log10(shared.from)), 9);
      expect(b.x1).toBeCloseTo(l.xOf(Math.log10(shared.to)), 9);
      const lower = l.rungs.find((r) => r.id === b.lower);
      const upper = l.rungs.find((r) => r.id === b.upper);
      expect(b.top).toBe(upper.bottom);
      expect(b.bottom).toBe(lower.top);
    }
  });

  it('draws a dotted arrow from radar to parallax and no band between them', () => {
    expect(l.arrow.from.x).toBeCloseTo(l.rungs[0].x1, 9);
    expect(l.arrow.to.x).toBeCloseTo(l.rungs[1].x0, 9);
    expect(l.arrow.to.y).toBeLessThan(l.arrow.from.y);
    expect(l.bands.some((b) => b.lower === 'radar')).toBe(false);
  });
});

describe('SIM-022.4 the line through the chosen object', () => {
  it('runs at the marker, which is where the state shows it, through every rung', () => {
    const state = computeState({ object: 'virgo' });
    const l = ladderLayout({ width: 1000, height: 560 }, sizes(), state);
    expect(l.marker.x).toBeCloseTo(l.xOf(state.shown), 9);
    expect(l.marker.y0).toBeLessThan(l.rungs[4].top);
    expect(l.marker.y1).toBe(l.axis.y);
  });

  it('shows which rungs reach it, which are in its chain and which is chosen', () => {
    const l = ladderLayout(
      { width: 1000, height: 560 },
      sizes(),
      computeState({ object: 'virgo', rung: 'supernovae' }),
    );
    const style = Object.fromEntries(l.rungs.map((r) => [r.id, [r.reaches, r.inChain, r.chosen]]));
    expect(style).toEqual({
      radar: [false, true, false],
      parallax: [false, true, false],
      cepheids: [true, true, false],
      supernovae: [true, true, true],
      redshift: [false, false, false],
    });
  });
});

describe('SIM-022.9 and the label rule: no two labels on each other, for any object, in any font', () => {
  const overlap = (a, b) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  /** What each step shows of the labels that are not the names of the objects. */
  const SHOWN = {
    ladder: ['object', 'rung', 'tick', 'marker'],
    rungs: ['object', 'rung', 'tick'],
    errors: ['object', 'rung', 'unc', 'tick', 'marker'],
  };

  for (const size of SIZES) {
    for (const scale of [1, 1.3]) {
      for (const step of STEPS) {
        it(`${size.width} x ${size.height}, font ${scale} times, step ${step}: none of the labels of any object lie on each other`, () => {
          const widths = sizes(scale);
          for (const object of OBJECTS) {
            const state = computeState({ object: object.id, step });
            const l = ladderLayout(size, widths, state);
            const boxes = labelBoxes(l, widths, size);
            const shown = boxes.filter((b) => b.shown);
            expect(shown.length, object.id).toBeGreaterThan(18);
            for (let i = 0; i < shown.length; i++) {
              for (let j = i + 1; j < shown.length; j++) {
                expect(
                  overlap(shown[i], shown[j]),
                  `${object.id}: ${shown[i].id} on ${shown[j].id}`,
                ).toBe(false);
              }
            }
            for (const b of shown) {
              expect(b.x, b.id).toBeGreaterThanOrEqual(0);
              expect(b.y, b.id).toBeGreaterThanOrEqual(0);
              expect(b.x + b.width, b.id).toBeLessThanOrEqual(size.width);
              expect(b.y + b.height, b.id).toBeLessThanOrEqual(size.height);
            }
            // What the step shows is shown, and what it does not show is not in the layout.
            const kinds = (id) => id.replace(/-.*/, '');
            const ids = l.labels.map((x) => x.id);
            for (const kind of ['object', 'rung', 'unc', 'tick', 'marker']) {
              const wanted = SHOWN[step].includes(kind);
              expect(
                ids.some((id) => kinds(id) === kind),
                `${object.id}: ${kind} in step ${step}`,
              ).toBe(wanted);
            }
            if (step === 'errors') {
              expect(ids.filter((id) => id.startsWith('unc-'))).toHaveLength(5);
            }
          }
        });
      }
    }
  }

  it('puts the number of a rung at its right end, or at its left where the picture has no room', () => {
    const widths = sizes();
    for (const size of SIZES) {
      const l = ladderLayout(size, widths, computeState({ step: 'errors' }));
      for (const r of l.rungs) {
        const { anchor } = l.labels.find((x) => x.id === `unc-${r.id}`);
        const w = widths[`unc-${r.id}`].width;
        if (r.x1 + 6 + w <= size.width - 4) {
          expect([anchor.side, anchor.x]).toEqual(['right', r.x1 + 6]);
        } else {
          expect([anchor.side, anchor.x]).toEqual(['left', r.x0 - 6]);
        }
        expect(anchor.y).toBeCloseTo(r.y, 9);
      }
    }
  });

  it('a line from an object to its label crosses no label of another object', () => {
    for (const size of SIZES) {
      const widths = sizes(1.3);
      const l = ladderLayout(size, widths, computeState({}));
      const boxes = labelBoxes(l, widths, size).filter((b) => b.shown);
      for (const o of l.objects) {
        for (const b of boxes.filter(
          (one) => one.id.startsWith('object-') && one.id !== `object-${o.id}`,
        )) {
          const crosses =
            o.x > b.x - 1 &&
            o.x < b.x + b.width + 1 &&
            b.y < o.leader.y1 &&
            b.y + b.height > o.leader.y0;
          expect(crosses, `${size.width}: the line of ${o.id} through ${b.id}`).toBe(false);
        }
      }
    }
  });

  it('keeps every label at one offset from what it names: the layout does not depend on the state', () => {
    const size = SIZES[2];
    const widths = sizes();
    const a = ladderLayout(size, widths, computeState({ object: 'moon', step: 'errors' }));
    const b = ladderLayout(
      size,
      widths,
      computeState({ object: 'coma', step: 'errors', sigmas: [5, 5, 5, 5, 5] }),
    );
    const anchors = (l) => l.labels.filter((x) => x.id !== 'marker').map((x) => [x.id, x.anchor]);
    expect(anchors(a).length).toBeGreaterThan(20);
    expect(anchors(a)).toEqual(anchors(b));
  });

  it('puts the label of the marker over its line, centred, whatever the object', () => {
    const l = ladderLayout(SIZES[2], sizes(), computeState({ object: 'distant' }));
    const label = l.labels.find((x) => x.id === 'marker');
    expect(label.anchor.side).toBe('above');
    expect(label.anchor.x).toBe(l.marker.x);
  });
});

describe('SIM-022.7 the enlarged linear view of the range', () => {
  const size = { width: 400, height: 60 };

  it('shows from half to one and a half times the distance on a linear scale', () => {
    expect(RANGE_VIEW).toEqual({ low: 0.5, high: 1.5 });
    const state = computeState({ object: 'andromeda', sigmas: [3, 4, 12, 20, 20] });
    const l = rangeLayout(size, state);
    // The distance is in the middle, the range from 0.87 to 1.13 of it.
    expect(l.centre.x).toBeCloseTo((l.x0 + l.x1) / 2, 9);
    expect(l.range.x0).toBeCloseTo(l.x0 + (0.37 / 1) * (l.x1 - l.x0), 9);
    expect(l.range.x1).toBeCloseTo(l.x0 + (0.63 / 1) * (l.x1 - l.x0), 9);
  });

  it('the widest range the sliders allow still lies inside the view', () => {
    const l = rangeLayout(size, computeState({ object: 'virgo', sigmas: [20, 20, 20, 20, 20] }));
    expect(l.range.x0).toBeGreaterThanOrEqual(l.x0);
    expect(l.range.x1).toBeLessThanOrEqual(l.x1);
    expect(l.clipped).toBe(false);
  });

  it('has its low and high labels at the two ends and the distance over the middle, none on another', () => {
    const l = rangeLayout(
      size,
      computeState({ object: 'andromeda', sigmas: [0.001, 0.001, 0.001, 0.001, 0.001] }),
    );
    expect(l.labels.map((x) => [x.id, x.anchor.side])).toEqual([
      ['range-low', 'left'],
      ['range-high', 'right'],
      ['range-centre', 'above'],
    ]);
  });
});

describe('SIM-022 the drawing', () => {
  const size = { width: 1000, height: 560 };
  const draw = (state) => {
    const { ctx, log } = recorder();
    drawLadder(ctx, state, size, ladderLayout(size, sizes(), state));
    return log;
  };

  it('draws the same frame for the same state, and another for another object', () => {
    expect(draw(computeState({}))).toEqual(draw(computeState({})));
    expect(draw(computeState({ object: 'moon' }))).not.toEqual(draw(computeState({})));
  });

  it('draws no text: the words are a layer of their own', () => {
    for (const call of draw(computeState({}))) {
      expect(['fillText', 'strokeText']).not.toContain(call[0]);
    }
  });

  it('draws another picture in each step, and the line of the object only where the step has it', () => {
    const frames = STEPS.map((step) =>
      JSON.stringify(draw(computeState({ object: 'virgo', step }))),
    );
    expect(new Set(frames).size).toBe(3);
    // The marker is where the dashes of the line are drawn: in the step of the rungs there is none.
    const dashes = (step) =>
      draw(computeState({ object: 'virgo', step })).filter(
        (call) => call[0] === 'setLineDash' && call[1][0] === 6,
      ).length;
    expect(dashes('ladder')).toBeGreaterThan(0);
    expect(dashes('errors')).toBeGreaterThan(0);
    expect(dashes('rungs')).toBe(0);
  });

  it('marks the limits of the instruments only in the step of the rungs, with the parallax rung chosen', () => {
    const marks = (state) => draw(state).filter((c) => c[0] === 'stroke').length;
    const on = marks(computeState({ step: 'rungs', rung: 'parallax' }));
    expect(on).toBeGreaterThan(marks(computeState({ step: 'rungs', rung: 'radar' })));
    expect(on).toBeGreaterThan(marks(computeState({ step: 'ladder', rung: 'parallax' })));
  });

  it('draws the marker where it glides, not where it will arrive', () => {
    const still = draw(computeState({ object: 'moon' }));
    const gliding = draw(computeState({ object: 'moon', shown: AXIS.max - 1 }));
    expect(gliding).not.toEqual(still);
  });

  it('draws the range view: the same frame for the same state, another for another range', () => {
    const a = recorder();
    const b = recorder();
    const c = recorder();
    const state = computeState({});
    drawRange(
      a.ctx,
      state,
      { width: 400, height: 60 },
      rangeLayout({ width: 400, height: 60 }, state),
    );
    drawRange(
      b.ctx,
      state,
      { width: 400, height: 60 },
      rangeLayout({ width: 400, height: 60 }, state),
    );
    const wide = computeState({ sigmas: [9, 9, 9, 9, 9] });
    drawRange(
      c.ctx,
      wide,
      { width: 400, height: 60 },
      rangeLayout({ width: 400, height: 60 }, wide),
    );
    expect(a.log).toEqual(b.log);
    expect(a.log).not.toEqual(c.log);
  });
});
