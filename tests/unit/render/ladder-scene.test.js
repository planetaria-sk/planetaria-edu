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
  EDGE_WIDTH,
  EDGE_ROOM,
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
      expect(boxes).toHaveLength(7);
      for (const a of boxes) {
        expect(a.x0, a.id).toBeGreaterThanOrEqual(0);
        expect(a.x1, a.id).toBeLessThanOrEqual(width);
        expect(a.y1 - a.y0).toBe(rowHeightFor(layout.labelWidth, layout.picture));
        for (const b of boxes) {
          if (a.id < b.id) expect(overlap(a, b), `${a.id} on ${b.id}`).toBe(false);
          if (a.row > b.row) {
            expect(a.x >= b.x0 && a.x <= b.x1, `line of ${a.id} through ${b.id}`).toBe(false);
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

  // The microwave background is a landmark, not an object: its mark stands on the line, its label
  // and picture under the line beside the label of the edge, at every width. No row above the line.
  describe('SIM-022.13 the landmark of the microwave background, under the line beside the edge', () => {
    for (const width of [1380, 980, 740, 640, 360]) {
      it(`has its own mark and its own label, apart from the edge, at ${width} px`, () => {
        const l = whereLayout(computeState({ view: 'where' }), width);
        expect(l.boxes.map((b) => b.id)).not.toContain('cmb');
        expect(l.landmarks.map((m) => m.id)).toEqual(LANDMARKS.map((m) => m.id));
        const [m] = l.landmarks;
        expect(m.x).toBe(l.scale.x(LANDMARKS[0].distance));
        expect(m.x).toBeLessThan(l.edge.x);
        expect(m.mark.x).toBe(m.x);
        // Its line runs well clear of the line of the edge once it has left the band.
        for (const point of m.path.slice(1)) expect(l.edge.x - point.x).toBeGreaterThanOrEqual(6);
        // The group of the picture and the text stands under the strips, inside the stage.
        const g = m.group;
        expect(g.x0).toBeGreaterThanOrEqual(0);
        expect(g.x1).toBeLessThanOrEqual(width);
        expect(g.y0).toBeGreaterThanOrEqual(l.strips.at(-1).y + l.strips.at(-1).height);
        expect(g.y1).toBeLessThanOrEqual(l.height - 6);
        expect(m.picture.size).toBe(m.picture.size | 0);
        expect(m.picture.x).toBeGreaterThanOrEqual(g.x0);
        expect(m.text.x + m.text.width).toBeLessThanOrEqual(g.x1 + 0.5);
        expect(m.text.x).toBeGreaterThanOrEqual(m.picture.x + m.picture.size);
        // It lies on neither the label of the edge nor the note on the strips.
        const e = l.edgeBox;
        expect(e.x1 - e.x0).toBe(EDGE_WIDTH);
        const crosses = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
        expect(crosses(g, e)).toBe(false);
        const n = l.zoomNote;
        expect(crosses(g, { x0: n.x, x1: n.x + n.width, y0: n.y, y1: n.y + 16 })).toBe(false);
        // The mark is joined to the group by a line that stays in the room above it.
        for (const point of m.path) expect(point.y).toBeLessThanOrEqual(g.y0);
        expect(m.mark.y).toBeGreaterThan(l.bandY);
        expect(m.mark.y).toBeLessThan(l.bandY + l.bandHeight);
      });
    }

    it('adds no height to the view where the stage is wide, and a row of its own where narrow', () => {
      const base = (w) => whereLayout(computeState({ view: 'where' }), w);
      for (const w of [1380, 980, 740, 640]) {
        const l = base(w);
        const g = l.landmarks[0].group;
        expect(l.height).toBe(l.edgeLabelY + Math.max(EDGE_ROOM, g.y1 - g.y0 + 8));
      }
      const narrow = base(360);
      expect(narrow.edgeBox.y0).toBeGreaterThan(narrow.landmarks[0].group.y1 - 1);
    });

    it('is the same for any setting of the sliders', () => {
      const a = whereLayout(computeState({ view: 'where' }), 980).landmarks;
      const b = whereLayout(
        computeState({ view: 'where', sigmas: [20, 20, 20, 20, 20] }),
        980,
      ).landmarks;
      expect(b).toEqual(a);
    });

    it('draws its own line, apart from the line of the edge', () => {
      const layout = whereLayout(computeState({ view: 'where' }), 980);
      const ctx = recorder();
      drawWhere(ctx, layout);
      const strokes = ctx.calls
        .filter((c) => c[0] === 'set' && c[1] === 'strokeStyle')
        .map((c) => c[2]);
      expect(strokes).toContain('#f4f7fb');
      expect(strokes).toContain('#f08fb0');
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
