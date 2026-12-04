/**
 * Finding objects on an image of the sky by a brightness threshold above the local background.
 * A pure function of the pixels and the stated parameters: the same image gives the same list in
 * the same order. Method, parameters and limits: docs/models/object-finding.md.
 *
 * Brightness is in the units of the image's colour channels, 0 to 255. It is not a physical
 * quantity: the picture is a processed colour composite.
 */

/** The parameters of the page, approved by the owner (epic E2.8, STOP 1). */
export const DETECTION = Object.freeze({ tileSize: 64, threshold: 25, minArea: 40 });

/** @typedef {{ tileSize: number, threshold: number, minArea: number }} DetectionOptions */

/**
 * @typedef {object} FoundObject
 * @property {number} x Left column of the bounding box, in pixels.
 * @property {number} y Top row of the bounding box.
 * @property {number} width
 * @property {number} height
 * @property {number} area Number of pixels of the region.
 * @property {number} brightness Sum over those pixels of the brightness above the background.
 */

/**
 * The brightness of a pixel: the mean of its three colour channels.
 * @param {number} r
 * @param {number} g
 * @param {number} b
 */
export const brightness = (r, g, b) => (r + g + b) / 3;

/**
 * @param {Float64Array} sorted
 * @returns {number} The median; of an even number of values, the mean of the two middle ones.
 */
function median(sorted) {
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

/**
 * Where every pixel of one axis lies between the centres of the tiles: the two tiles to
 * interpolate between and the share of the second. Outside the outermost centres the nearest
 * tile holds.
 * @param {number} size Pixels along the axis.
 * @param {number} tile Pixels of a tile; the last one may be narrower.
 */
function along(size, tile) {
  const count = Math.ceil(size / tile);
  const centres = Array.from(
    { length: count },
    (_, i) => (i * tile + Math.min(size, (i + 1) * tile)) / 2,
  );
  let i = 0;
  return Array.from({ length: size }, (_, pixel) => {
    const at = pixel + 0.5;
    while (i < count - 2 && at >= centres[i + 1]) i++;
    if (count === 1) return { first: 0, second: 0, share: 0 };
    const share = (at - centres[i]) / (centres[i + 1] - centres[i]);
    return { first: i, second: i + 1, share: Math.min(Math.max(share, 0), 1) };
  });
}

/**
 * The brightness of every pixel above the local background: the median of each tile,
 * interpolated bilinearly between the tile centres.
 * @param {Float64Array} light Brightness of every pixel, row by row.
 * @param {number} width
 * @param {number} height
 * @param {number} tile
 */
function aboveBackground(light, width, height, tile) {
  const across = Math.ceil(width / tile);
  const down = Math.ceil(height / tile);
  const medians = new Float64Array(across * down);
  for (let ty = 0; ty < down; ty++) {
    for (let tx = 0; tx < across; tx++) {
      const right = Math.min(width, (tx + 1) * tile);
      const bottom = Math.min(height, (ty + 1) * tile);
      const values = new Float64Array((right - tx * tile) * (bottom - ty * tile));
      let n = 0;
      for (let y = ty * tile; y < bottom; y++) {
        for (let x = tx * tile; x < right; x++) values[n++] = light[y * width + x];
      }
      medians[ty * across + tx] = median(values.sort());
    }
  }
  const columns = along(width, tile);
  const rows = along(height, tile);
  const above = new Float64Array(light.length);
  for (let y = 0; y < height; y++) {
    const row = rows[y];
    for (let x = 0; x < width; x++) {
      const column = columns[x];
      const mix = (/** @type {number} */ ty) =>
        medians[ty * across + column.first] * (1 - column.share) +
        medians[ty * across + column.second] * column.share;
      const background = mix(row.first) * (1 - row.share) + mix(row.second) * row.share;
      above[y * width + x] = light[y * width + x] - background;
    }
  }
  return above;
}

/**
 * The objects of an image: connected regions (8-connected) of pixels brighter than the local
 * background by more than the threshold, at least `minArea` pixels large and not touching the
 * edge of the image, ranked by their summed brightness above the background; ties by top, then
 * left.
 *
 * @param {ArrayLike<number>} pixels RGBA, row by row, as `ImageData.data`.
 * @param {number} width
 * @param {number} height
 * @param {DetectionOptions} [options]
 * @returns {FoundObject[]}
 */
export function findObjects(pixels, width, height, options = DETECTION) {
  const { tileSize, threshold, minArea } = options;
  for (const [name, value] of Object.entries({ width, height, tileSize, minArea })) {
    if (!Number.isInteger(value) || value <= 0) {
      throw new RangeError(`${name} must be a positive integer, got ${value}`);
    }
  }
  if (!(threshold >= 0)) throw new RangeError(`threshold must not be negative, got ${threshold}`);
  if (pixels.length !== 4 * width * height) {
    throw new RangeError(`${pixels.length} values are not ${width} x ${height} RGBA pixels`);
  }

  const size = width * height;
  const light = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    light[i] = brightness(pixels[4 * i], pixels[4 * i + 1], pixels[4 * i + 2]);
  }
  const above = aboveBackground(light, width, height, tileSize);

  const taken = new Uint8Array(size);
  /** @type {number[]} */
  const waiting = [];
  /** @param {number} i */
  const take = (i) => {
    if (taken[i] || !(above[i] > threshold)) return;
    taken[i] = 1;
    waiting.push(i);
  };

  /** @type {FoundObject[]} */
  const found = [];
  for (let start = 0; start < size; start++) {
    take(start);
    if (waiting.length === 0) continue;
    let area = 0;
    let sum = 0;
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    while (waiting.length > 0) {
      const i = /** @type {number} */ (waiting.pop());
      const x = i % width;
      const y = (i - x) / width;
      area++;
      sum += above[i];
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      for (let ny = Math.max(y - 1, 0); ny <= Math.min(y + 1, height - 1); ny++) {
        for (let nx = Math.max(x - 1, 0); nx <= Math.min(x + 1, width - 1); nx++) {
          take(ny * width + nx);
        }
      }
    }
    const atEdge = left === 0 || top === 0 || right === width - 1 || bottom === height - 1;
    if (area < minArea || atEdge) continue;
    found.push({
      x: left,
      y: top,
      width: right - left + 1,
      height: bottom - top + 1,
      area,
      brightness: sum,
    });
  }
  return found.sort((a, b) => b.brightness - a.brightness || a.y - b.y || a.x - b.x);
}
