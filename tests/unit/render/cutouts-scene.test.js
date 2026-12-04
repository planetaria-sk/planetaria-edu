import { describe, it, expect } from 'vitest';
import {
  COLOURS,
  drawCutout,
  drawStage,
  fitBox,
  flightBox,
  stageRectangles,
} from '../../../site/lib/render/cutouts-scene.js';
import { SHOWN, frameState } from '../../../site/lib/core/cutouts-scene.js';

const SIZE = { width: 640, height: 640 };
const IMAGE = { name: 'deep field' };
const RECTS = Array.from({ length: SHOWN }, (_, i) => ({
  x: 40 + (i % 6) * 190,
  y: 40 + Math.floor(i / 6) * 280,
  width: 40 + i,
  height: 30 + i,
}));

/** A canvas context that records every call and every property written to it. */
function recorder() {
  const log = [];
  const ctx = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...args) => {
          log.push([String(name), ...args]);
        },
      set: (_target, name, value) => {
        log.push([`set ${String(name)}`, value]);
        return true;
      },
    },
  );
  return { ctx, log };
}

const draw = (state, size = SIZE) => {
  const { ctx, log } = recorder();
  drawStage(ctx, { image: IMAGE, imageWidth: 1280, rectangles: RECTS, state, size });
  return log;
};

/** Every stroked rectangle with the colour, width and opacity it was drawn with. */
function strokes(log) {
  const style = {};
  const found = [];
  for (const [name, ...args] of log) {
    if (name.startsWith('set ')) style[name.slice(4)] = args[0];
    else if (name === 'strokeRect') {
      found.push({
        box: args,
        colour: style.strokeStyle,
        width: style.lineWidth,
        alpha: style.globalAlpha,
      });
    }
  }
  return found;
}

describe('cut-outs renderer', () => {
  it('places the rectangles on the stage at the scale of the shown image', () => {
    expect(stageRectangles([{ x: 100, y: 200, width: 40, height: 20 }], 1280, SIZE)).toEqual([
      { x: 50, y: 100, width: 20, height: 10 },
    ]);
  });

  it('draws the image first, whole, and nothing else before the first button', () => {
    const log = draw(frameState({ step: 'none' }, 0, 60));
    expect(log.filter(([name]) => name === 'drawImage')).toEqual([
      ['drawImage', IMAGE, 0, 0, 640, 640],
    ]);
    expect(strokes(log)).toEqual([]);
  });

  it('draws the same state the same way', () => {
    const state = frameState({ step: 'find' }, 40, 60);
    expect(draw(state)).toEqual(draw(state));
    expect(draw(state).length).toBeGreaterThan(5);
  });

  it('marks in red, each rectangle as opaque as the state says (A1)', () => {
    const state = frameState({ step: 'find' }, 15, 60);
    const found = strokes(draw(state));
    expect(found).toHaveLength(3);
    expect(found.map((s) => s.colour)).toEqual(Array(3).fill(COLOURS.mark));
    expect(found.map((s) => s.alpha)).toEqual(state.marks.slice(0, 3));
    expect(found[0].box).toEqual([20, 20, 20, 15]);
    const [, r, g, b] = COLOURS.mark.match(/^#(..)(..)(..)$/).map((h) => parseInt(h, 16));
    expect(r).toBeGreaterThanOrEqual(0xe0);
    expect(Math.max(g, b)).toBeLessThanOrEqual(0x60);
  });

  it('tells the chosen rectangle apart without colour: thicker, with a second outline (A1)', () => {
    const plain = strokes(draw(frameState({ step: 'save' }, 600, 60)));
    const chosen = strokes(draw(frameState({ step: 'save', chosen: 2 }, 600, 60)));
    expect(plain).toHaveLength(SHOWN);
    expect(chosen).toHaveLength(SHOWN + 1);
    const box = plain[2].box;
    const own = chosen.filter(
      (s) => Math.abs(s.box[0] + s.box[2] / 2 - (box[0] + box[2] / 2)) < 0.5 && s.box[1] <= box[1],
    );
    const inner = own.find((s) => s.colour === COLOURS.mark);
    const outer = own.find((s) => s.colour === COLOURS.outline);
    expect(inner.width).toBeGreaterThanOrEqual(2 * plain[2].width);
    expect(outer.box[2]).toBeGreaterThan(inner.box[2] + inner.width);
    expect(outer.box[3]).toBeGreaterThan(inner.box[3] + inner.width);
  });

  it('copies a cut-out pixel for pixel: the rectangle of the image at its own size', () => {
    const { ctx, log } = recorder();
    drawCutout(ctx, IMAGE, { x: 16, y: 26, width: 18, height: 12 });
    expect(log.filter(([name]) => name === 'drawImage')).toEqual([
      ['drawImage', IMAGE, 16, 26, 18, 12, 0, 0, 18, 12],
    ]);
  });

  it('fits a cut-out into a square without changing its proportions', () => {
    expect(fitBox({ width: 40, height: 20 }, 80)).toEqual({ x: 0, y: 20, width: 80, height: 40 });
    expect(fitBox({ width: 20, height: 50 }, 80)).toEqual({ x: 24, y: 0, width: 32, height: 80 });
  });

  it('moves a copy from its rectangle to its place in the library', () => {
    const from = { x: 0, y: 100, width: 20, height: 10 };
    const to = { x: 200, y: 300, width: 80, height: 40 };
    expect(flightBox(from, to, 0)).toEqual(from);
    expect(flightBox(from, to, 1)).toEqual(to);
    expect(flightBox(from, to, 0.5)).toEqual({ x: 100, y: 200, width: 50, height: 25 });
  });
});
