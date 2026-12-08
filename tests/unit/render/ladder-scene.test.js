// SIM-022: the layout of the two views. Pure functions of the state and a width, so the rule that
// no label of view 2 lies on another is proved here for every width, with the real objects, and
// again in the browser with the real fonts.
import { describe, it, expect } from 'vitest';
import {
  COLORS,
  TEXT,
  ZOOM_ROOM,
  ZOOM_SPAN,
  pictureFor,
  zoomFill,
  rowHeightFor,
  detailRowFor,
  labelTicks,
  detailLayout,
  drawDetail,
  drawWhere,
  labelWidthFor,
  whereLayout,
} from '../../../site/lib/render/ladder-scene.js';
import { computeState } from '../../../site/lib/core/ladder-state.js';
import { LANDMARKS, RUNG_IDS } from '../../../site/lib/physics/ladder-data.js';

const WIDTHS = [1380, 980, 740, 360];
const overlap = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

function recorder() {
  const calls = [];
  const target = new Proxy(
    {},
    {
      get: (_, name) => (name === 'calls' ? calls : (...args) => calls.push([name, ...args])),
      set: (_, name, value) => {
        calls.push(['set', name, value]);
        return true;
      },
    },
  );
  return target;
}

describe('SIM-022.8 view 2: the labels at heights', () => {
  for (const width of WIDTHS) {
    it(`no label lies on another, and no line runs through one, at ${width} px`, () => {
      const layout = whereLayout(computeState({ view: 'where' }), width);
      const { boxes } = layout;
      expect(boxes).toHaveLength(8); // seven objects and the microwave background
      for (const a of boxes) {
        expect(a.x0, a.id).toBeGreaterThanOrEqual(0);
        expect(a.x1, a.id).toBeLessThanOrEqual(width);
        expect(a.y1 - a.y0).toBe(rowHeightFor(layout.labelWidth, layout.picture));
        for (const b of boxes) {
          if (a.id < b.id) expect(overlap(a, b), `${a.id} on ${b.id}`).toBe(false);
          if (a.row > b.row) {
            const half = width >= 700 ? layout.picture / 2 : 0;
            const inside = a.x >= Math.min(b.x0, b.x - half) && a.x <= Math.max(b.x1, b.x + half);
            expect(inside, `line of ${a.id} through ${b.id}`).toBe(false);
          }
        }
      }
    });

    it(`is the same for any setting of the sliders, at ${width} px`, () => {
      const base = whereLayout(computeState({ view: 'where' }), width).boxes;
      for (const sigmas of [
        [20, 20, 20, 20, 20],
        [0.001, 0.001, 0.001, 0.001, 0.001],
      ]) {
        const moved = whereLayout(computeState({ view: 'where', sigmas }), width).boxes;
        expect(moved).toEqual(base);
      }
    });
  }

  // The microwave background is a landmark, not an object (SIM-022.13): it stands above the line
  // in the rows of the objects, next to JADES-GS-z14-0, with no bar and no enlarged strip. Its mark
  // is its own, on the band.
  describe('SIM-022.13 the landmark of the microwave background, above the line in the rows', () => {
    const state = () => computeState({ view: 'where' });
    for (const width of WIDTHS) {
      it(`has a label and a picture in the rows, no bar, and its own mark, at ${width} px`, () => {
        const l = whereLayout(state(), width);
        const cmb = l.boxes.find((b) => b.id === 'cmb');
        expect(cmb.landmark).toBe(true);
        expect(l.boxes.filter((b) => b.landmark).map((b) => b.id)).toEqual(['cmb']);
        expect(l.bars.map((b) => b.id)).not.toContain('cmb');
        expect(l.strips.every((s) => s.y > l.axisY)).toBe(true);
        expect(cmb.x).toBe(l.scale.x(LANDMARKS[0].distance));
        expect(l.markX).toEqual({ cmb: cmb.x });
        expect(l.edge.x - cmb.x).toBeGreaterThan(0);
        expect(l.edge.x - cmb.x).toBeLessThan(30);
        expect(cmb.row).toBeLessThan(l.rows);
      });
    }

    it('has two heights above the line at 1380 and 980 px', () => {
      expect(whereLayout(state(), 1380).rows).toBe(2);
      expect(whereLayout(state(), 980).rows).toBe(2);
    });

    // The architect's estimate: about 125 px between the marks at 1440 and 95 px at 1024, which are
    // stages of about 1330 and 980 px.
    it('keeps the marks of JADES-GS-z14-0 and the background far enough apart', () => {
      const apart = (w) => {
        const l = whereLayout(state(), w);
        return l.boxes.find((b) => b.id === 'cmb').x - l.boxes.find((b) => b.id === 'jades').x;
      };
      expect(apart(1330)).toBeGreaterThanOrEqual(125);
      expect(apart(980)).toBeGreaterThanOrEqual(95);
    });

    it('lets no vertical line cross a label or a picture lower than its own', () => {
      for (const width of [1380, 1330, 1090, 980, 940, 740, 360]) {
        const l = whereLayout(state(), width);
        // On a stage narrower than 700 px the pictures are too crowded to keep the lines clear of
        // them, and the lines keep clear of the labels only.
        const half = width >= 700 ? l.picture / 2 : 0;
        for (const a of l.boxes) {
          for (const b of l.boxes) {
            if (a.row <= b.row) continue;
            const x0 = Math.min(b.x0, b.x - half);
            const x1 = Math.max(b.x1, b.x + half);
            expect(a.x >= x0 && a.x <= x1, `${width}: line of ${a.id} through ${b.id}`).toBe(false);
          }
        }
      }
    });

    it('is the same for any setting of the sliders', () => {
      const a = whereLayout(state(), 980).boxes;
      const b = whereLayout(
        computeState({ view: 'where', sigmas: [20, 20, 20, 20, 20] }),
        980,
      ).boxes;
      expect(b).toEqual(a);
    });

    it('draws a mark of its own colour on the band, apart from the line of the edge', () => {
      const layout = whereLayout(state(), 980);
      const ctx = recorder();
      drawWhere(ctx, layout);
      const fills = ctx.calls
        .filter((c) => c[0] === 'set' && c[1] === 'fillStyle')
        .map((c) => c[2]);
      const strokes = ctx.calls
        .filter((c) => c[0] === 'set' && c[1] === 'strokeStyle')
        .map((c) => c[2]);
      expect(strokes).toContain('#f4f7fb');
      expect(fills).toContain('#f08fb0');
    });

    // At 390 the line of the edge passed through the note on the strips.
    it('keeps the note on the strips clear of the line of the edge where the note stands above its label', () => {
      for (const width of [360, 600, 740, 880]) {
        const l = whereLayout(state(), width);
        expect(l.zoomNote.x + l.zoomNote.width, `${width}`).toBeLessThanOrEqual(l.edge.x - 6);
      }
    });
  });

  it('has two heights at the width of the sketch, and more as the stage narrows', () => {
    const rows = WIDTHS.map((w) => whereLayout(computeState({ view: 'where' }), w).rows);
    expect(rows[0]).toBeLessThanOrEqual(2);
    expect(rows[3]).toBeGreaterThanOrEqual(rows[0]);
    for (let i = 1; i < rows.length; i++) expect(rows[i]).toBeGreaterThanOrEqual(rows[i - 1]);
  });

  it('puts each bar on the distances its uncertainty allows, and moves it with the sliders', () => {
    const narrow = whereLayout(computeState({ view: 'where', sigmas: [1, 1, 1, 1, 1] }), 1380);
    const wide = whereLayout(computeState({ view: 'where', sigmas: [1, 1, 15, 1, 1] }), 1380);
    const pick = (l, id) => l.bars.find((b) => b.id === id);
    expect(pick(wide, 'andromeda').x1 - pick(wide, 'andromeda').x0).toBeGreaterThan(
      pick(narrow, 'andromeda').x1 - pick(narrow, 'andromeda').x0,
    );
    expect(pick(wide, 'proxima')).toEqual(pick(narrow, 'proxima'));
    const edge = wide.edge;
    expect(edge.x1 - edge.x0).toBeGreaterThan(narrow.edge.x1 - narrow.edge.x0);
    for (const bar of [...wide.bars, edge]) {
      expect(bar.x0).toBeLessThanOrEqual(bar.x);
      expect(bar.x1).toBeGreaterThanOrEqual(bar.x);
      expect(bar.x1 - bar.x0).toBeGreaterThanOrEqual(3);
    }
  });

  it('draws the five strips of the methods on the same scale, in the colours of the rungs', () => {
    const layout = whereLayout(computeState({ view: 'where' }), 1380);
    expect(layout.strips.map((s) => s.id)).toEqual(RUNG_IDS);
    for (const strip of layout.strips) {
      expect(strip.x0).toBeLessThan(strip.x1);
      expect(strip.x1).toBeLessThanOrEqual(1380);
    }
    expect(Object.keys(COLORS)).toEqual(RUNG_IDS);
    // Cepheids reach farther from the Sun than parallax does, and supernovae farther than both.
    const at = (id) => layout.strips.find((s) => s.id === id);
    expect(at('cepheids').x1).toBeGreaterThan(at('parallax').x1);
    expect(at('supernovae').x1).toBeGreaterThan(at('cepheids').x1);
  });

  it('keeps the label width within the stage', () => {
    for (const width of WIDTHS) {
      expect(labelWidthFor(width)).toBeLessThanOrEqual(width);
      expect(labelWidthFor(width)).toBeGreaterThanOrEqual(96);
    }
  });
});

describe('SIM-022.4 view 1: the detail of a rung', () => {
  for (const rung of RUNG_IDS) {
    for (const width of [740, 360]) {
      it(`${rung}: the objects stand on the reach, no label on another, at ${width} px`, () => {
        const state = computeState({ rung });
        const layout = detailLayout(state.detail, width);
        expect(layout.boxes).toHaveLength(state.detail.objects.length);
        for (const a of layout.boxes) {
          expect(a.x).toBeGreaterThanOrEqual(layout.scale.core.x0);
          expect(a.x).toBeLessThanOrEqual(layout.scale.core.x1);
          for (const b of layout.boxes) if (a.id < b.id) expect(overlap(a, b)).toBe(false);
        }
        // Everything of the other rungs is a dot in a squeezed strip.
        for (const dot of layout.squeezed) {
          expect(dot.x < layout.scale.core.x0 || dot.x > layout.scale.core.x1).toBe(true);
        }
        expect(layout.squeezed.length + layout.boxes.length).toBeLessThanOrEqual(23);
        expect(layout.squeezed.length).toBeGreaterThan(0);
      });
    }
  }
});

describe('drawing', () => {
  it('draws view 2 and view 1 with canvas calls only, and no text', () => {
    const where = whereLayout(computeState({ view: 'where' }), 980);
    const a = recorder();
    drawWhere(a, where);
    expect(a.calls.length).toBeGreaterThan(20);
    expect(a.calls.map((c) => c[0])).not.toContain('fillText');
    const detail = detailLayout(computeState({}).detail, 740);
    const b = recorder();
    drawDetail(b, detail);
    expect(b.calls.length).toBeGreaterThan(10);
    expect(b.calls.map((c) => c[0])).not.toContain('fillText');
  });
});

describe('SIM-022.8 the room a label takes', () => {
  it('a narrower label has a taller row, in both views', () => {
    expect(rowHeightFor(150, 76)).toBe(76 + 6 + ZOOM_ROOM + TEXT);
    expect(rowHeightFor(110, 76)).toBeGreaterThan(rowHeightFor(150, 76));
    expect(rowHeightFor(100, 76)).toBeGreaterThan(rowHeightFor(110, 76));
    expect(detailRowFor(150, 76)).toBeLessThan(detailRowFor(100, 76));
    expect(rowHeightFor(150, 48)).toBeLessThan(rowHeightFor(150, 76));
  });

  it('keeps only the ticks whose labels fit, the first always', () => {
    const ticks = [0, 30, 60, 95, 130, 200].map((x) => ({ x }));
    expect(labelTicks(ticks, 60).map((t) => t.x)).toEqual([0, 60, 130, 200]);
    expect(labelTicks([], 60)).toEqual([]);
  });
});

describe('SIM-022.6 the size of a picture and SIM-022.8 the enlarged strips', () => {
  it('a picture is at least 72 px across on a wide module and never smaller than 48', () => {
    expect(pictureFor(1380)).toBeGreaterThanOrEqual(72);
    expect(pictureFor(1200)).toBeGreaterThanOrEqual(72);
    expect(pictureFor(980)).toBeLessThan(pictureFor(1380));
    expect(pictureFor(340)).toBeGreaterThanOrEqual(48);
  });

  it('every layout carries the picture of its width', () => {
    for (const width of [1380, 980, 340]) {
      expect(whereLayout(computeState({ view: 'where' }), width).picture).toBe(pictureFor(width));
    }
  });

  it('a range fills a share of the strip that is its share of the span, centred, and stops at the ends', () => {
    expect(zoomFill(0)).toEqual({ from: 0.5, to: 0.5 });
    const one = zoomFill(1);
    expect(one.to - one.from).toBeCloseTo(1 / ZOOM_SPAN, 12);
    expect(one.from + one.to).toBeCloseTo(1, 12);
    expect(zoomFill(20).to - zoomFill(20).from).toBeCloseTo(0.8, 12);
    expect(zoomFill(100)).toEqual({ from: 0, to: 1 });
  });

  it('the span holds the largest share a slider gives', () => {
    expect(ZOOM_SPAN).toBeGreaterThan(20);
  });
});
