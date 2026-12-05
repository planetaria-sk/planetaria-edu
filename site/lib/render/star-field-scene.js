/**
 * The pictures of the demonstration on transits in a star field (SIM-016): the real image with
 * the illustrated dimming and the circles on it, the enlarged cut-out of a star, and its light
 * curve. Drawing is a pure function of state and size. No text is drawn.
 */

import { DURATION } from '../core/star-field-state.js';

export const COLOURS = Object.freeze({
  disc: '#000000',
  flare: '#ffffff',
  curve: '#9be5ff',
});

/** The circle around a discovered star and the second one around the chosen star, CSS pixels. */
export const RING = Object.freeze({ radius: 14, chosen: 19, width: 3 });
/** The side of the mark of a state beside a circle on the picture, CSS pixels. */
export const STAGE_MARK = 14;
/** The side of the square of the image a cut-out shows, image pixels. */
export const CUTOUT_PIXELS = 12;
/**
 * The dark disc: this many times the radius of a circle of the object's area, at least `least`,
 * image pixels. Wider than the star, so that its glow dims with it on a small screen.
 */
const DISC = Object.freeze({ times: 1.7, least: 4.5 });
/**
 * The fixed vertical range of every light curve, in drawn relative brightness: above the level it
 * has room for the eruption and the scatter.
 */
const CURVE_TOP = 1.22;
const CURVE_PAD = 3;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {import('../core/star-field-state.js').State} State */
/** @typedef {import('../core/star-field-state.js').StarState} StarState */
/**
 * Where a star lies on the stage, with the radius of its disc and the top left corner of the mark
 * of its state.
 * @typedef {{ number: number, x: number, y: number, disc: number, mark: { x: number, y: number } }} Place
 */
/**
 * The colours of the three states and of the symbol on their marks, from the stylesheet.
 * @typedef {{ one: string, candidate: string, repeated: string, symbol: string }} StateColours
 */

/** The radius of the disc of a star, image pixels. @param {{ area: number }} star */
const discRadius = ({ area }) => Math.max(DISC.least, DISC.times * Math.sqrt(area / Math.PI));

/**
 * Where each star lies on a stage that shows the whole image.
 * @param {State} state
 * @param {Size} size Of the stage, CSS pixels.
 * @param {Size} image Image pixels.
 * @returns {Place[]}
 */
export function stageLayout(state, size, image) {
  const scale = size.width / image.width;
  // The one place of a mark: below and to the right of its circle, as the number is above it.
  const out = RING.radius * Math.SQRT1_2;
  return state.stars.map((star) => ({
    number: star.number,
    x: star.x * scale,
    y: star.y * scale,
    disc: discRadius(star) * scale,
    mark: { x: star.x * scale + out, y: star.y * scale + out },
  }));
}

/**
 * The one place of the number of a star: above and to the right of its circle.
 * @param {{ x: number, y: number }} place
 * @param {Size} label
 */
export function labelPosition({ x, y }, { height }) {
  const out = RING.radius * Math.SQRT1_2 + 1;
  return { x: x + out, y: y - out - height };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }} centre
 * @param {number} radius
 */
function circle(ctx, { x, y }, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
}

/**
 * The illustrated change of light: a partly transparent disc over the star - dark, as opaque as
 * the share of the light the star lacks, by a dip of its planet and, for the variable one, by its
 * own variation; or light, as opaque as the share it has in excess, during its eruption.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ x: number, y: number }} centre
 * @param {number} radius
 * @param {StarState} star
 */
function shade(ctx, centre, radius, { brightness }) {
  const off = brightness - 1;
  if (Math.abs(off) < 1e-9) return;
  ctx.globalAlpha = Math.abs(off);
  ctx.fillStyle = off < 0 ? COLOURS.disc : COLOURS.flare;
  circle(ctx, centre, radius);
  ctx.fill();
  ctx.globalAlpha = 1;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {CanvasImageSource & Size} image
 * @param {StateColours} colours
 */
export function drawStage(ctx, state, size, image, colours) {
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, size.width, size.height);
  // Enlarged without smoothing: what is shown are the pixels of the picture.
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, 0, 0, size.width, size.height);
  stageLayout(state, size, image).forEach((place, i) => {
    const star = state.stars[i];
    shade(ctx, place, place.disc, star);
    if (!star.status) return;
    ctx.strokeStyle = colours[star.status];
    ctx.lineWidth = RING.width;
    circle(ctx, place, RING.radius);
    ctx.stroke();
    if (state.selected === star.number) {
      circle(ctx, place, RING.chosen);
      ctx.stroke();
    }
    // The symbol of the state, so that a circle does not speak by its colour alone.
    ctx.save();
    ctx.translate(place.mark.x, place.mark.y);
    paintMark(ctx, star.status, STAGE_MARK, colours);
    ctx.restore();
  });
}

/** The top left corner of the square of a cut-out, image pixels. @param {{ x: number, y: number }} star */
export const cutoutSource = ({ x, y }) => ({
  x: Math.round(x) - CUTOUT_PIXELS / 2,
  y: Math.round(y) - CUTOUT_PIXELS / 2,
});

/**
 * The enlarged cut-out of a star: the pixels of the image, with the disc of the stage.
 * @param {CanvasRenderingContext2D} ctx
 * @param {StarState} star
 * @param {CanvasImageSource} image
 * @param {number} side Of the cut-out on screen, CSS pixels.
 */
export function drawCutout(ctx, star, image, side) {
  const source = cutoutSource(star);
  const scale = side / CUTOUT_PIXELS;
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, side, side);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(image, source.x, source.y, CUTOUT_PIXELS, CUTOUT_PIXELS, 0, 0, side, side);
  const centre = { x: (star.x - source.x) * scale, y: (star.y - source.y) * scale };
  shade(ctx, centre, discRadius(star) * scale, star);
}

/**
 * The axes of every light curve: the whole run across, a fixed range of brightness up.
 * @param {Size} size
 */
export function curveLayout({ width, height }) {
  return {
    /** @param {number} t */
    x: (t) => CURVE_PAD + (t / DURATION) * (width - 2 * CURVE_PAD),
    /** @param {number} brightness */
    y: (brightness) => CURVE_PAD + (1 - brightness / CURVE_TOP) * (height - 2 * CURVE_PAD),
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {StarState} star
 * @param {Size} size
 */
export function drawCurve(ctx, star, size) {
  ctx.clearRect(0, 0, size.width, size.height);
  if (!star.curve.length) return;
  const { x, y } = curveLayout(size);
  ctx.strokeStyle = COLOURS.curve;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  star.curve.forEach((point, i) => {
    if (i === 0) ctx.moveTo(x(point.t), y(point.recorded));
    else ctx.lineTo(x(point.t), y(point.recorded));
  });
  ctx.stroke();
}

/** The symbol of each state, as paths in the unit circle of its mark. */
const SYMBOLS = {
  /** A cross. @param {CanvasRenderingContext2D} ctx @param {number} r */
  one(ctx, r) {
    ctx.moveTo(0.62 * r, 0.62 * r);
    ctx.lineTo(1.38 * r, 1.38 * r);
    ctx.moveTo(1.38 * r, 0.62 * r);
    ctx.lineTo(0.62 * r, 1.38 * r);
  },
  /** A question mark: its bow and stem, and its dot. @param {CanvasRenderingContext2D} ctx @param {number} r */
  candidate(ctx, r) {
    ctx.arc(r, 0.78 * r, 0.32 * r, Math.PI, 2.5 * Math.PI);
    ctx.lineTo(r, 1.3 * r);
    ctx.moveTo(r, 1.52 * r);
    ctx.lineTo(r, 1.6 * r);
  },
  /** A tick. @param {CanvasRenderingContext2D} ctx @param {number} r */
  repeated(ctx, r) {
    ctx.moveTo(0.52 * r, 1.04 * r);
    ctx.lineTo(0.86 * r, 1.38 * r);
    ctx.lineTo(1.5 * r, 0.66 * r);
  },
};

/**
 * The mark of the state of a star: a round ground in the colour of the state with a white symbol.
 * Drawn here rather than taken from a font, so that it looks the same on every device.
 * @param {CanvasRenderingContext2D} ctx
 * @param {StarState['status']} status
 * @param {number} side Of the mark, CSS pixels.
 * @param {StateColours} colours
 */
export function drawBadge(ctx, status, side, colours) {
  ctx.clearRect(0, 0, side, side);
  if (status) paintMark(ctx, status, side, colours);
}

/**
 * The mark itself, from the origin of the context, over whatever is there.
 * @param {CanvasRenderingContext2D} ctx
 * @param {keyof typeof SYMBOLS} status
 * @param {number} side
 * @param {StateColours} colours
 */
function paintMark(ctx, status, side, colours) {
  const r = side / 2;
  ctx.globalAlpha = 1;
  ctx.fillStyle = colours[status];
  circle(ctx, { x: r, y: r }, r);
  ctx.fill();
  ctx.strokeStyle = colours.symbol;
  ctx.lineWidth = side / 9;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  SYMBOLS[status](ctx, r);
  ctx.stroke();
}
