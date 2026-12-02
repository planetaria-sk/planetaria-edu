/**
 * Resolution independence for Canvas 2D scenes.
 *
 * Scenes are drawn in logical units (the size the layout gives the canvas). The backing store is
 * sized by the device pixel ratio and the context is scaled to match, so the same drawing calls
 * produce the same picture on a phone, a desktop display and a 1920x1080 video frame.
 */

/**
 * @param {{ width: number, height: number, getContext: (type: '2d') => any }} canvas
 * @param {{ width: number, height: number, dpr: number }} size Logical size and device pixel ratio.
 * @returns {CanvasRenderingContext2D} The context, with the logical coordinate system active.
 */
export function fitCanvas(canvas, { width, height, dpr }) {
  for (const [name, value] of Object.entries({ width, height, dpr })) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`${name} must be a positive finite number, got ${value}`);
    }
  }
  // Assigning width or height resets the context, so the transform is set afterwards.
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
