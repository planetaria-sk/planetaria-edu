/**
 * The eyepiece of SIM-014.11: a region of the night sky enlarged in a round field (round for the Pleiades too), with its own scale bar. A pure function of a region view and a size; names and numbers are written by a
 * separate layer from `eyepieceLabels` (PL-4.7), never on the canvas.
 */

import { PLEIADES_PHOTO } from '../physics/sky-catalogue.js';
import { LABEL_GAP, placeFixed } from './labels.js';
import { drawMoon } from './moon-scene.js';

/** @typedef {ReturnType<typeof import('../core/region-view.js').regionView>} View */
/** @typedef {import('./labels.js').Side} Side */
/** @typedef {{ width: number, height: number }} Size */

const COLOURS = Object.freeze({
  field: '#050b18',
  edge: '#8fa6c8',
  star: '#ffffff',
  line: 'rgba(140, 170, 225, 0.8)',
  span: '#f2ddb0',
  bar: '#ffffff',
  extent: '#f2ddb0',
  hand: '#7fd6c2',
  lens: '#132446',
  beam: [95, 143, 224],
});

/**
 * The direction in which B lies from A for a position angle, on a picture with east to the left
 * and north up, as a unit vector in the pixels of the picture (y down), turned by `turn` clockwise.
 * The one function for the pair of a star on the left and the same pair in its round view.
 * @param {number} positionAngle @param {number} [turn]
 */
export function pairDirection(positionAngle, turn = 0) {
  const ux = -Math.sin(positionAngle);
  const uy = -Math.cos(positionAngle);
  return {
    x: ux * Math.cos(turn) - uy * Math.sin(turn),
    y: ux * Math.sin(turn) + uy * Math.cos(turn),
  };
}

/** The dot of a star: a larger one for a brighter star. @param {number} magnitude */
const dot = (magnitude) => Math.max(2, Math.min(7, 2 + (5 - magnitude) * 0.9));

/**
 * @param {View} view @param {Size} size
 */
export function eyepieceLayout(view, size) {
  const optional = /** @type {{ hand?: { id: string, angle: number }[], eyeLimit?: number }} */ (
    view
  );
  // Below the field: the scale bar, then a row for each further bar (hand measures, the eye).
  const rows = (optional.hand?.length ?? 0) + (optional.eyeLimit ? 1 : 0);
  const radius = Math.min(size.width, size.height - 44 - 22 * rows) / 2 - 6;
  const cx = size.width / 2;
  const cy = radius + 6;
  const lyrae = view.region === 'lyrae';
  const wide = view.angles.find((a) => a.id === 'wide')?.value ?? 1;
  const scale = lyrae ? (0.72 * radius) / wide : radius / view.field;
  const optionalView =
    /** @type {{ turn?: number, lift?: number, doubles?: any[], enlargement?: number }} */ (view);
  const turn = optionalView.turn ?? 0;
  const lift = (optionalView.lift ?? 0) * scale;
  // The wide pair of epsilon Lyrae stands as far to the left as the view allows.
  const shift = lyrae ? -0.52 * radius : 0;
  /**
   * East is to the left and north up: the sky as it is seen, turned about the middle by `turn`
   * clockwise and then moved up by `lift`. @param {number} east @param {number} north
   */
  const at = (east, north) => {
    const x = -east * scale;
    const y = -north * scale;
    return {
      x: cx + shift + x * Math.cos(turn) - y * Math.sin(turn),
      y: cy + x * Math.sin(turn) + y * Math.cos(turn) - lift,
    };
  };
  const doubles = optionalView.doubles ?? [];
  /** @type {{ id: string, x: number, y: number, r: number, labelMembers: boolean }[]} */
  const pairs = [];
  /** @type {{ id: string, name: string, magnitude: number, x: number, y: number, r: number, pair?: string, member?: string, detail?: boolean }[]} */
  const stars = [];
  /** The places that lines and spans join: a star, or the middle of a pair. */
  const anchors = new Map();
  for (const s of view.stars) {
    const place = at(s.east, s.north);
    anchors.set(s.id, place);
    const double = doubles.find((d) => d.id === s.id);
    if (!double) {
      stars.push({ id: s.id, name: s.name, magnitude: s.magnitude, ...place, r: dot(s.magnitude) });
      continue;
    }
    // A pair: the true gap at the scale, or just touching where the scale gives less than the
    // size of the two dots. B lies from A at the position angle, east to the left.
    const [a, b] = double.members;
    const ra = dot(a.magnitude);
    const rb = dot(b.magnitude);
    const apart = Math.max(double.separation * scale, ra + rb);
    const { x: rx, y: ry } = pairDirection(double.positionAngle, turn);
    pairs.push({ id: s.id, ...place, r: Math.max(ra, rb), labelMembers: double.labelMembers });
    for (const [member, share, r] of [
      [a, -0.5, ra],
      [b, 0.5, rb],
    ]) {
      stars.push({
        id: `${s.id}-${member.id}`,
        name: '',
        magnitude: member.magnitude,
        x: place.x + rx * apart * share,
        y: place.y + ry * apart * share,
        r,
        pair: s.id,
        member: member.id,
      });
    }
  }
  const star = (/** @type {string} */ id) => /** @type {any} */ (anchors.get(id));
  const lines = view.lines.map((chain) => chain.map((id) => ({ x: star(id).x, y: star(id).y })));
  const spans = view.spans.map(([a, b, id]) => {
    const p = star(a);
    const q = star(b);
    return {
      id,
      a: { x: p.x, y: p.y },
      b: { x: q.x, y: q.y },
      middle: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 },
      angle: /** @type {number} */ (view.angles.find((x) => x.id === id)?.value),
      /** @type {Side} */
      side: /** @type {Side} */ (lyrae ? 'left' : 'above'),
    };
  });
  const discs = view.discs.map((d, i) => {
    const r = d.radius * scale;
    if (view.region === 'pleiades' && d.id === 'moon') {
      // The disc of the Moon stands in the dark area at the bottom right of the eyepiece, under
      // the dashed circle of the cluster, to the scale of the photograph.
      const k = (radius - r - 8) / Math.SQRT2;
      return { id: d.id, r, x: cx + k, y: cy + k, angle: d.radius * 2, order: i };
    }
    return { id: d.id, r, x: cx, y: cy - lift, angle: d.radius * 2, order: i };
  });
  const bar = {
    x1: cx - (view.scaleBar.angle * scale) / 2,
    x2: cx + (view.scaleBar.angle * scale) / 2,
    y: cy + radius + 22,
    angle: view.scaleBar.angle,
  };
  const barAt = (/** @type {number} */ angle, /** @type {number} */ row) => ({
    x1: cx - radius * 0.9,
    x2: cx - radius * 0.9 + angle * scale,
    y: cy + radius + 22 + 22 * (row + 1),
    angle,
  });
  /** @type {{ id: string, x1: number, x2: number, y: number, angle: number }[]} */
  const hand = (optional.hand ?? []).map((h, i) => ({ id: h.id, ...barAt(h.angle, i) }));
  const eye = optional.eyeLimit
    ? { id: 'eye', ...barAt(optional.eyeLimit, optional.hand?.length ?? 0) }
    : null;
  // Epsilon Lyrae (owner, last round): from each star, as the tip, a beam opens to the right into
  // a round view, in which the close pair of that star is drawn `enlargement` times larger.
  /** @type {{ id: string, x: number, y: number, r: number }[]} */
  const lenses = [];
  /** @type {{ tip: { x: number, y: number }, a: { x: number, y: number }, b: { x: number, y: number } }[]} */
  const beams = [];
  if (lyrae) {
    const factor = optionalView.enlargement ?? 1;
    const ids = ['epsilon1', 'epsilon2'];
    // The northern star above: its round view is the upper one.
    const order = ids.slice().sort((p, q) => star(p).y - star(q).y);
    const R = 0.3 * radius;
    for (const id of ids) {
      const lens = {
        id: `lens-${id}`,
        x: cx + 0.42 * radius,
        y: cy + (order.indexOf(id) === 0 ? -0.41 : 0.41) * radius,
        r: R,
      };
      lenses.push(lens);
      const tip = star(id);
      // The tangent points from the tip to the round view.
      const away = Math.hypot(lens.x - tip.x, lens.y - tip.y);
      const heading = Math.atan2(lens.y - tip.y, lens.x - tip.x);
      const open = Math.acos(R / away);
      beams.push({
        tip: { x: tip.x, y: tip.y },
        a: { x: lens.x - R * Math.cos(heading - open), y: lens.y - R * Math.sin(heading - open) },
        b: { x: lens.x - R * Math.cos(heading + open), y: lens.y - R * Math.sin(heading + open) },
      });
      // The close pair at `factor` times the scale, in the direction of the pair on the left; just
      // touching where the true gap at that scale is smaller than the two dots.
      const double = doubles.find((d) => d.id === id);
      const [a, b] = double.members;
      const [ra, rb] = [dot(a.magnitude), dot(b.magnitude)];
      const apart = Math.max(double.separation * scale * factor, ra + rb);
      const way = pairDirection(double.positionAngle);
      const members = [
        [a, -0.5, ra],
        [b, 0.5, rb],
      ].map(([member, share, r]) => ({
        id: `lens-${id}-${/** @type {any} */ (member).id}`,
        name: '',
        magnitude: /** @type {any} */ (member).magnitude,
        x: lens.x + way.x * apart * /** @type {number} */ (share),
        y: lens.y + way.y * apart * /** @type {number} */ (share),
        r: /** @type {number} */ (r),
        detail: true,
      }));
      stars.push(...members);
      const key = id === 'epsilon1' ? 'ab' : 'cd';
      spans.push({
        id: key,
        a: { x: members[0].x, y: members[0].y },
        b: { x: members[1].x, y: members[1].y },
        // The value stands at the top of the round view.
        middle: { x: lens.x, y: lens.y - R + 4 },
        angle: /** @type {number} */ (view.angles.find((x) => x.id === key)?.value),
        side: 'below',
      });
    }
  }
  // Where north lies on the picture, found from the named stars: the turn that takes the map of
  // their offsets, north up, to their places (least squares), rad clockwise from the top.
  let sin = 0;
  let cos = 0;
  for (const s of stars.filter((x) => x.name)) {
    const o = view.stars.find((v) => v.id === s.id);
    if (!o) continue;
    const [ox, oy, px, py] = [-o.east, -o.north, s.x - cx, s.y - cy + lift];
    cos += ox * px + oy * py;
    sin += ox * py - oy * px;
  }
  const north = { angle: sin === 0 && cos === 0 ? 0 : Math.atan2(sin, cos) };
  return {
    radius,
    cx,
    cy,
    scale,
    lenses,
    beams,
    lensColour: COLOURS.lens,
    enlargement: optionalView.enlargement ?? 0,
    stars,
    pairs,
    lines,
    spans,
    discs,
    bar,
    hand,
    eye,
    north,
    view,
  };
}

/**
 * The names and figures to write on the field, each with its anchor and offset.
 * @param {ReturnType<typeof eyepieceLayout>} found
 */
export function eyepieceLabels(found) {
  /** @type {{ id: string, x: number, y: number, radius: number, side: Side, kind: 'name' | 'value', rank: number, key?: string, text?: string, angle?: number, factor?: number }[]} */
  const labels = [];
  const { region, level } = found.view;
  for (const s of found.stars) {
    if (s.detail) continue;
    // The faint stars of the Pleiades have no name to give.
    if (!s.name && region === 'pleiades') continue;
    if (s.pair) {
      // The members of a pair are named only where the page names them (Mizar A and B).
      const pair = found.pairs.find((p) => p.id === s.pair);
      if (!pair?.labelMembers) continue;
    }
    // The two names of a pair stand apart: the upper one above its dot, the lower one below.
    const sibling = s.pair ? found.stars.find((o) => o.pair === s.pair && o.id !== s.id) : null;
    /** @type {Side} */
    const side = sibling
      ? s.y <= sibling.y
        ? 'above'
        : 'below'
      : s.x < found.cx
        ? 'left'
        : 'right';
    labels.push({
      id: `star-${s.id}`,
      x: s.x,
      y: s.y,
      radius: s.r,
      side,
      kind: 'name',
      rank: s.magnitude,
      ...(s.name ? { text: s.name } : { key: `sim014.star.${region}${level}.${s.member ?? s.id}` }),
    });
  }
  for (const pair of found.pairs) {
    if (pair.labelMembers) continue;
    labels.push({
      id: `star-${pair.id}`,
      x: pair.x,
      y: pair.y,
      radius: pair.r + 4,
      side:
        region === 'lyrae'
          ? // The first star's name above its two dots, the second's below them.
            pair.id === 'epsilon1'
            ? 'above'
            : 'below'
          : pair.x < found.cx
            ? 'left'
            : 'right',
      kind: 'name',
      rank: 0,
      key: `sim014.star.${region}${level}.${pair.id}`,
    });
  }
  for (const span of found.spans) {
    labels.push({
      id: `span-${span.id}`,
      x: span.middle.x,
      y: span.middle.y,
      radius: 3,
      side: span.side,
      kind: 'value',
      rank: -10,
      key: 'sim014.eye.span',
      angle: span.angle,
    });
  }
  for (const d of found.discs) {
    // The Moon of the Pleiades stands at the bottom right: its label to the left of it, below the
    // dashed circle of the cluster.
    const beside = d.id === 'moon' && region === 'pleiades';
    labels.push({
      id: `disc-${d.id}`,
      x: d.x,
      y: beside ? d.y : d.y - d.r,
      radius: beside ? d.r : 0,
      side: beside ? 'left' : 'above',
      kind: 'value',
      rank: -10,
      key: `sim014.disc.${d.id}`,
      angle: d.angle,
    });
  }
  for (const h of found.hand) {
    labels.push({
      id: `hand-${h.id}`,
      x: h.x2,
      y: h.y,
      radius: 3,
      side: 'right',
      kind: 'value',
      rank: -10,
      key: `sim014.hand.${h.id}`,
      angle: h.angle,
    });
  }
  if (found.eye) {
    labels.push({
      id: 'eye',
      x: found.eye.x2,
      y: found.eye.y,
      radius: 3,
      side: 'right',
      kind: 'value',
      rank: -10,
      key: 'sim014.eye.limit',
      angle: found.eye.angle,
    });
  }
  labels.push({
    id: 'bar',
    x: (found.bar.x1 + found.bar.x2) / 2,
    y: found.bar.y,
    radius: 3,
    side: 'above',
    kind: 'value',
    rank: -20,
    key: 'sim014.eye.bar',
    angle: found.bar.angle,
  });
  if (found.lenses.length) {
    labels.push({
      id: 'enlarged',
      x: found.lenses[0].x,
      // The box (18 px high) stands in the middle of the gap between the two round views.
      y: found.cy - 9 - LABEL_GAP,
      radius: 0,
      side: 'below',
      kind: 'value',
      rank: -15,
      key: 'sim014.eye.enlarged',
      factor: found.enlargement,
    });
  }
  chooseSidesOfNames(labels, found);
  return labels;
}

/** The sides a name may stand at, the first tried first. */
const NAME_SIDES = /** @type {const} */ ([
  'right',
  'left',
  'above',
  'below',
  'upperRight',
  'lowerRight',
]);

/**
 * Gives each proper name of a crowded field (the Pleiades) the first side at which, with a width of
 * eight pixels a letter and eight of padding, it stands on no label already placed, the brightest
 * star first. The sides are chosen once for the picture and stay (PL-4.7); the names that still
 * have no room are left out by the page.
 * @param {{ id: string, x: number, y: number, radius: number, side: Side, kind: string, rank: number, text?: string }[]} labels
 * @param {ReturnType<typeof eyepieceLayout>} found
 */
function chooseSidesOfNames(labels, found) {
  const stage = { width: found.cx * 2, height: found.cy * 2 };
  /** @param {{ x: number, y: number, radius: number, text?: string }} l @param {Side} side */
  const boxOf = (l, side) => {
    const size = { width: 8 * (l.text ?? 'xxxxxxxx').length + 8, height: 18 };
    return { ...placeFixed({ x: l.x, y: l.y, radius: l.radius, side }, size), ...size };
  };
  /** @param {{ x: number, y: number, width: number, height: number }} a @param {typeof a} b */
  const crossing = (a, b) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
  const taken = labels.filter((l) => l.rank < 0 || !l.text).map((l) => boxOf(l, l.side));
  const names = labels.filter((l) => l.rank >= 0 && l.text).sort((a, b) => a.rank - b.rank);
  for (const l of names) {
    const fits = (/** @type {Side} */ side) => {
      const box = boxOf(l, side);
      return (
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= stage.width &&
        box.y + box.height <= stage.height &&
        !taken.some((t) => crossing(box, t))
      );
    };
    l.side = NAME_SIDES.find(fits) ?? l.side;
    taken.push(boxOf(l, l.side));
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {{ x1: number, x2: number, y: number }} bar */
function drawBar(ctx, bar) {
  ctx.beginPath();
  ctx.moveTo(bar.x1, bar.y);
  ctx.lineTo(bar.x2, bar.y);
  ctx.moveTo(bar.x1, bar.y - 4);
  ctx.lineTo(bar.x1, bar.y + 4);
  ctx.moveTo(bar.x2, bar.y - 4);
  ctx.lineTo(bar.x2, bar.y + 4);
  ctx.stroke();
}

/**
 * @param {CanvasRenderingContext2D} ctx @param {ReturnType<typeof eyepieceLayout>} found
 * @param {{ photo?: { image: CanvasImageSource } }} [options] `photo` is the photograph of the
 *   Pleiades, laid on the field by `photoPlacement` before the stars.
 */
export function drawEyepiece(ctx, found, options = {}) {
  const size = {
    width: found.cx * 2,
    height: found.cy + found.radius + 40 + 22 * (found.hand.length + (found.eye ? 1 : 0)),
  };
  ctx.clearRect(0, 0, size.width, size.height);
  ctx.save();
  ctx.beginPath();
  ctx.arc(found.cx, found.cy, found.radius, 0, 2 * Math.PI);
  ctx.clip();
  ctx.fillStyle = COLOURS.field;
  ctx.fillRect(0, 0, size.width, size.height);
  // Epsilon Lyrae: from each star a beam, lighter towards its round view, and the round view as a
  // filled disc, with no outline.
  const [br, bg, bb] = COLOURS.beam;
  found.beams.forEach((beam, i) => {
    const lens = found.lenses[i];
    const gradient = ctx.createLinearGradient(beam.tip.x, beam.tip.y, lens.x, lens.y);
    gradient.addColorStop(0, `rgba(${br}, ${bg}, ${bb}, 0.05)`);
    gradient.addColorStop(1, `rgba(${br}, ${bg}, ${bb}, 0.3)`);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(beam.tip.x, beam.tip.y);
    ctx.lineTo(beam.a.x, beam.a.y);
    ctx.lineTo(beam.b.x, beam.b.y);
    ctx.closePath();
    ctx.fill();
  });
  ctx.fillStyle = found.lensColour;
  for (const lens of found.lenses) {
    ctx.beginPath();
    ctx.arc(lens.x, lens.y, lens.r, 0, 2 * Math.PI);
    ctx.fill();
  }
  if (options.photo) {
    const m = photoPlacement(found);
    ctx.save();
    ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    ctx.drawImage(options.photo.image, -m.width / 2, -m.height / 2, m.width, m.height);
    ctx.restore();
  }
  // The discs: the Moon, the cluster's extent.
  for (const d of found.discs) {
    if (d.id === 'moon') {
      // A full Moon, with the face of the page (the ten seas), north up.
      drawMoon(ctx, { x: d.x, y: d.y, r: d.r, fromSun: Math.PI, lit: 0, face: 0, night: true });
      continue;
    }
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, 2 * Math.PI);
    ctx.strokeStyle = d.id === 'extent' ? COLOURS.extent : '#2b2b2b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash(d.id === 'extent' ? [6, 5] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = COLOURS.line;
  ctx.lineWidth = 1.3;
  for (const chain of found.lines) {
    ctx.beginPath();
    chain.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.strokeStyle = COLOURS.span;
  ctx.lineWidth = 2.5;
  for (const s of found.spans) {
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.stroke();
  }
  ctx.fillStyle = COLOURS.star;
  for (const s of found.stars) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = COLOURS.edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(found.cx, found.cy, found.radius, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = COLOURS.bar;
  drawBar(ctx, found.bar);
  ctx.strokeStyle = COLOURS.hand;
  for (const h of found.hand) drawBar(ctx, h);
  if (found.eye) drawBar(ctx, found.eye);
}

/**
 * The matrix (as for `ctx.transform`) that lays the reduced copy of the photograph on the field,
 * its middle at the origin of its own pixels: north up and east to the left, the scale of the field.
 * @param {ReturnType<typeof eyepieceLayout>} found
 */
export function photoPlacement(found) {
  const photo = PLEIADES_PHOTO;
  // Radians of sky per pixel of the reduced copy, then pixels of the field per pixel of the copy.
  const perPixel =
    ((photo.arcsecPerPixel * photo.original.width) / photo.copy.width) * (Math.PI / 648000);
  const step = perPixel * found.scale;
  const [nx, ny] = [Math.cos(photo.northAngle), Math.sin(photo.northAngle)];
  const [ex, ey] = [Math.cos(photo.eastAngle), Math.sin(photo.eastAngle)];
  // A step (u, v) in the file moves east by (u ex + v ey) and north by (u nx + v ny) steps; the
  // field has east to the left and north up.
  const flat = {
    a: -step * ex,
    b: -step * nx,
    c: -step * ey,
    d: -step * ny,
    e: found.cx - photo.centre.east * found.scale,
    f: found.cy - photo.centre.north * found.scale,
  };
  // Then the turn about the middle of the field, clockwise, and the lift, with the stars.
  const view = /** @type {{ turn?: number, lift?: number }} */ (found.view);
  const turn = view.turn ?? 0;
  const lift = (view.lift ?? 0) * found.scale;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [ox, oy] = [flat.e - found.cx, flat.f - found.cy];
  return {
    a: cos * flat.a - sin * flat.b,
    b: sin * flat.a + cos * flat.b,
    c: cos * flat.c - sin * flat.d,
    d: sin * flat.c + cos * flat.d,
    e: found.cx + cos * ox - sin * oy,
    f: found.cy + sin * ox + cos * oy - lift,
    width: photo.copy.width,
    height: photo.copy.height,
  };
}
