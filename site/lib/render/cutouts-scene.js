/**
 * The picture of SIM-015: the deep-field image with the rectangles of the found objects, and the
 * copies cut out of it. A pure function of the state; the numbers of the rectangles are a DOM
 * layer of the page.
 */

/** @typedef {{ x: number, y: number, width: number, height: number }} Box */

/** A chosen rectangle differs by its width and a second outline, not only by colour. */
export const COLOURS = Object.freeze({ mark: '#ff3b3b', outline: '#ffffff' });

const MARK_WIDTH = 1.5;
const CHOSEN_WIDTH = 4;
const OUTLINE_WIDTH = 1.5;

/**
 * @param {Box[]} rectangles In image pixels.
 * @param {number} imageWidth
 * @param {{ width: number }} size Of the image as shown.
 * @returns {Box[]} In pixels of the stage.
 */
export function stageRectangles(rectangles, imageWidth, size) {
  const scale = size.width / imageWidth;
  return rectangles.map((r) => ({
    x: r.x * scale,
    y: r.y * scale,
    width: r.width * scale,
    height: r.height * scale,
  }));
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Box} box
 * @param {string} colour
 * @param {number} width
 * @param {number} [grow] How far outside the box the line runs.
 */
function outline(ctx, box, colour, width, grow = 0) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.strokeRect(box.x - grow, box.y - grow, box.width + 2 * grow, box.height + 2 * grow);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {{
 *   image: CanvasImageSource | null,
 *   imageWidth: number,
 *   rectangles: Box[],
 *   state: import('../core/cutouts-scene.js').SceneState,
 *   size: { width: number, height: number },
 * }} scene
 */
export function drawStage(ctx, { image, imageWidth, rectangles, state, size }) {
  ctx.clearRect(0, 0, size.width, size.height);
  if (!image) return;
  ctx.drawImage(image, 0, 0, size.width, size.height);
  const placed = stageRectangles(rectangles, imageWidth, size);
  for (const [i, box] of placed.entries()) {
    if (!(state.marks[i] > 0) || i === state.chosen) continue;
    ctx.globalAlpha = state.marks[i];
    outline(ctx, box, COLOURS.mark, MARK_WIDTH);
  }
  // The chosen one last, so that no neighbour is drawn over it.
  const chosen = state.chosen === null ? undefined : placed[state.chosen];
  ctx.globalAlpha = 1;
  if (!chosen) return;
  outline(ctx, chosen, COLOURS.mark, CHOSEN_WIDTH);
  outline(ctx, chosen, COLOURS.outline, OUTLINE_WIDTH, CHOSEN_WIDTH);
}

/**
 * Copies the rectangle of the image onto a context of its own size: pixel for pixel, with no
 * brightening and no resampling (SIM-015.5, .10).
 * @param {CanvasRenderingContext2D} ctx
 * @param {CanvasImageSource} image
 * @param {Box} r In image pixels.
 */
export function drawCutout(ctx, image, r) {
  ctx.drawImage(image, r.x, r.y, r.width, r.height, 0, 0, r.width, r.height);
}

/**
 * A cut-out enlarged or reduced into a square, centred, its proportions kept.
 * @param {{ width: number, height: number }} cutout
 * @param {number} side
 * @returns {Box}
 */
export function fitBox(cutout, side) {
  const scale = side / Math.max(cutout.width, cutout.height);
  const width = cutout.width * scale;
  const height = cutout.height * scale;
  return { x: (side - width) / 2, y: (side - height) / 2, width, height };
}

/**
 * Where a copy is on its way from its rectangle to its place in the library.
 * @param {Box} from
 * @param {Box} to
 * @param {number} progress 0 to 1.
 * @returns {Box}
 */
export function flightBox(from, to, progress) {
  const between = (/** @type {number} */ a, /** @type {number} */ b) => a + (b - a) * progress;
  return {
    x: between(from.x, to.x),
    y: between(from.y, to.y),
    width: between(from.width, to.width),
    height: between(from.height, to.height),
  };
}
