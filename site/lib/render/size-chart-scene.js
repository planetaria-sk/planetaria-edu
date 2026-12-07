/**
 * The comparison chart of SIM-014.13: discs of Venus, the planets, the close pairs of epsilon
 * Lyrae, the parallax of Proxima against Neptune and the scale bar, all at one scale except the
 * enlarged detail. A pure function of the chart data and a width. Names and numbers come from
 * `chartLabels` and are written in a separate layer (PL-4.7); nothing is written on the canvas.
 * The features on the discs (belts, caps, rings, spots, clouds) are illustrations, said once for
 * the chart.
 */
import { ARCSECOND, MILLIARCSECOND } from '../physics/angles.js';

/** @typedef {ReturnType<typeof import('../core/size-chart.js').sizeChart>} Chart */
/** @typedef {import('./labels.js').Side} Side */

const MARGIN = 16;
const GAP = 12;
const LABEL_ROOM = 64;
/**
 * The width of the two lines of figures under a disc of Venus, px: room for a wide font, as on a
 * machine with other fonts than the developer's.
 */
const VENUS_LABEL = 72;
/** The width of the words under a group of planets ("largest ... smallest ..."), px, likewise. */
const GROUP_LABEL = 124;
/** Below this width the chart is laid out in a column: the planets and the pairs in more rows. */
const COMPACT = 560;
/** Between the enlarged disc and each of its two bars. */
const BAR_ROOM = 34;
const COLOURS = Object.freeze({
  ground: '#07101f',
  dark: '#26364f',
  bar: '#ffffff',
  venus: '#f3e3b8',
  mars: '#c8643c',
  marsDark: '#8c3f26',
  cap: '#f4f4f4',
  jupiter: '#d9b88c',
  belt: '#a67a52',
  spot: '#b8472f',
  saturn: '#e1cd96',
  saturnBelt: '#c4a96d',
  uranus: '#a9e0e4',
  neptune: '#6f97ee',
  neptuneBand: '#86a9f3',
  neptuneSpot: '#2f4f9e',
  neptuneCloud: '#e9f0ff',
  ringC: 'rgba(120, 105, 80, 0.55)',
  ringB: '#d9c391',
  ringA: '#bfa874',
  star: '#ffffff',
  parallax: '#f2ddb0',
  detailFrame: '#8fa6c8',
  neptuneBar: '#c9dbff',
});

/**
 * @param {Chart} chart @param {{ width: number }} size
 */
export function chartLayout(chart, { width }) {
  const venusRow = chart.venus.map((v) => v.diameter);
  const total = venusRow.reduce((a, b) => a + b, 0);
  // The gap between two discs of Venus is at least GAP, and wide enough that the two lines of
  // figures under two neighbours stand apart, which matters when the chart is narrow.
  // The words under the first and the last disc must not be pushed off the picture, so those two
  // discs stand at least half a label from the edge.
  let edgeLeft = MARGIN;
  let scale = (width - 2 * MARGIN - GAP * (venusRow.length - 1)) / total;
  let gaps = venusRow.slice(1).map(() => GAP);
  for (let round = 0; round < 8; round++) {
    gaps = venusRow
      .slice(1)
      .map((d, i) => Math.max(GAP, VENUS_LABEL - ((venusRow[i] + d) * scale) / 2));
    edgeLeft = Math.max(MARGIN, VENUS_LABEL / 2 - (venusRow[0] * scale) / 2);
    const edgeRight = Math.max(
      MARGIN,
      VENUS_LABEL / 2 - (venusRow[venusRow.length - 1] * scale) / 2,
    );
    scale = (width - edgeLeft - edgeRight - gaps.reduce((a, b) => a + b, 0)) / total;
  }
  const compact = width < COMPACT;
  let top = MARGIN;

  // Row 1: Venus in five states.
  const venusR = Math.max(...venusRow) * scale;
  let x = edgeLeft;
  const venus = chart.venus.map((v, i) => {
    const r = (v.diameter * scale) / 2;
    const item = {
      id: `venus-${i}`,
      x: x + r,
      y: top + venusR / 2,
      r,
      angle: v.diameter,
      lit: v.lit,
      phaseAngle: v.phaseAngle,
      distance: v.distance,
    };
    x += 2 * r + (gaps[i] ?? 0);
    return item;
  });
  top += venusR + LABEL_ROOM;

  // Rows 2 and 3: the planets, the larger first.
  /** @param {string[]} ids */
  const planetRow = (ids, room = LABEL_ROOM) => {
    const members = chart.planets.filter((p) => ids.includes(p.id));
    const widthOf = (/** @type {number} */ angle, /** @type {any} */ p) =>
      angle * scale * (p.rings ? p.rings.aOuter : 1);
    /** How far the words under a group reach beyond its discs, to the left and to the right. */
    const pads = (/** @type {any} */ p) => {
      const reach = (/** @type {number} */ angle) =>
        (angle * scale * (p.rings ? p.rings.aOuter : 1)) / 2;
      const [ra, rb] = [reach(p.largest), reach(p.smallest)];
      // The words are centred between the middles of the two discs.
      return {
        left: Math.max(0, GROUP_LABEL / 2 - (1.5 * ra + GAP / 2 + rb / 2)),
        right: Math.max(0, GROUP_LABEL / 2 - (0.5 * ra + GAP / 2 + 1.5 * rb)),
      };
    };
    const needed = members.reduce((sum, p) => {
      const pad = pads(p);
      return sum + widthOf(p.largest, p) + widthOf(p.smallest, p) + 2 * GAP + pad.left + pad.right;
    }, 0);
    const tall = Math.max(...members.map((p) => p.largest * scale));
    // The groups share what is left of the row, so that their labels stand apart.
    const between =
      members.length > 1 ? Math.max(0, (width - 2 * MARGIN - needed) / (members.length - 1)) : 0;
    let cursor = MARGIN;
    const y = top + tall / 2;
    const placed = members.map((p) => {
      cursor += pads(p).left;
      /** @param {number} angle @param {string} tag */
      const place = (angle, tag) => {
        const r = (angle * scale) / 2;
        const reach = 'rings' in p ? r * /** @type {any} */ (p).rings.aOuter : r;
        const item = /** @type {any} */ ({ id: `${p.id}-${tag}`, x: cursor + reach, y, r, angle });
        if ('rings' in p) {
          const rings = /** @type {any} */ (p).rings;
          item.rings = {
            outer: r * rings.aOuter,
            division: { inner: r * rings.bOuter, outer: r * rings.aInner },
            bInner: r * rings.bInner,
            cInner: r * rings.cInner,
            flatten: Math.sin(/** @type {any} */ (p).tilt),
          };
          item.layers = ['ringBack', 'disc', 'ringFront'];
        }
        cursor += 2 * reach + GAP;
        return item;
      };
      const group = {
        id: p.id,
        largest: place(p.largest, 'largest'),
        smallest: place(p.smallest, 'smallest'),
      };
      cursor += between + pads(p).right;
      return group;
    });
    top += tall + room;
    return placed;
  };
  const planets = compact
    ? [
        ...planetRow(['mars', 'jupiter']),
        // Saturn has two more lines of words under it than the others.
        ...planetRow(['saturn'], LABEL_ROOM + 48),
        ...planetRow(['uranus', 'neptune']),
      ]
    : [
        ...planetRow(['mars', 'jupiter']),
        ...planetRow(['saturn', 'uranus', 'neptune'], LABEL_ROOM + 48),
      ];
  // The rows are drawn in this order, but the data of the chart keep Mars to Neptune in order.
  planets.sort(
    (a, b) =>
      chart.planets.findIndex((p) => p.id === a.id) - chart.planets.findIndex((p) => p.id === b.id),
  );

  // Row 4: the close pairs, Proxima against Neptune, and the enlarged detail.
  const detailScale = scale * chart.proxima.enlargement;
  const detailR = (chart.proxima.neptune * detailScale) / 2;
  const rowTop = top;
  // Wide: the pairs side by side, the enlarged detail at the right. Narrow: the pairs one under the
  // other, then Neptune with the parallax, then the detail alone, in the middle.
  const pairY = rowTop + 36;
  let pairX = MARGIN + 60;
  const lyrae = ['ab', 'cd'].map((tag, i) => {
    const sep = chart.lyrae[i].angle * scale;
    const item = {
      id: `lyrae-${tag}`,
      x: pairX + sep / 2,
      y: pairY + (compact ? i * 44 : 0),
      sep,
      angle: chart.lyrae[i].angle,
      r: 3,
    };
    if (!compact) pairX += sep + 130;
    return item;
  });
  const neptuneR = (chart.proxima.neptune * scale) / 2;
  const small = {
    x: MARGIN + 40 + neptuneR,
    y: compact ? pairY + 2 * 44 + 24 : pairY + 90,
    r: neptuneR,
  };
  const parallaxLength = chart.proxima.parallax * scale;
  const detailX = compact ? width / 2 : width - MARGIN - detailR;
  // Room above for the bar of the diameter of Neptune, below for the bar of the parallax.
  const detailY = (compact ? small.y + 56 : rowTop) + BAR_ROOM + detailR;
  const detail = {
    scale: detailScale,
    x: detailX,
    y: detailY,
    r: detailR,
    // The bar of the parallax stands under the disc, the bar of Neptune's own diameter above it.
    parallax: {
      x1: detailX - (chart.proxima.parallax * detailScale) / 2,
      x2: detailX + (chart.proxima.parallax * detailScale) / 2,
      y: detailY + detailR + BAR_ROOM,
      length: chart.proxima.parallax * detailScale,
    },
    diameterBar: {
      x1: detailX - detailR,
      x2: detailX + detailR,
      y: detailY - detailR - BAR_ROOM,
      length: 2 * detailR,
    },
  };
  const proxima = {
    neptune: small,
    parallax: {
      x1: small.x - parallaxLength / 2,
      x2: small.x + parallaxLength / 2,
      y: small.y + small.r + 14,
      length: parallaxLength,
    },
    detail,
  };
  top = compact
    ? detailY + detailR + BAR_ROOM + LABEL_ROOM
    : rowTop + Math.max(2 * detailR + 2 * BAR_ROOM, 160) + LABEL_ROOM;

  // The scale bar and the coin.
  const barLength = chart.bar * scale;
  const bar = { x1: MARGIN, x2: MARGIN + barLength, y: top, angle: chart.bar };
  const coin = { x: MARGIN, y: top + 56 };
  const size = { width, height: top + 90 };
  return { size, scale, venus, planets, lyrae, proxima, bar, coin, chart, rowTop };
}

/**
 * The names and numbers to write beside the chart, each at one named offset from its anchor.
 * @param {ReturnType<typeof chartLayout>} found
 */
export function chartLabels(found) {
  /** @type {{ id: string, x: number, y: number, radius: number, side: Side, kind: 'name' | 'value', key: string, values: Record<string, number | string> }[]} */
  const labels = [];
  const add = (
    /** @type {string} */ id,
    /** @type {{ x: number, y: number }} */ at,
    /** @type {number} */ radius,
    /** @type {Side} */ side,
    /** @type {'name' | 'value'} */ kind,
    /** @type {string} */ key,
    /** @type {Record<string, number | string>} */ values = {},
  ) => labels.push({ id, x: at.x, y: at.y, radius, side, kind, key, values });
  add('venus', found.venus[0], found.venus[0].r, 'above', 'name', 'sim014.chart.name.venus');
  for (const [i, v] of found.venus.entries()) {
    add(v.id, v, v.r, 'below', 'value', `sim014.chart.venus.${i}`, {
      diameter: v.angle / ARCSECOND,
      lit: v.lit * 100,
      distance: v.distance,
    });
  }
  for (const p of found.planets) {
    const a = p.largest;
    const b = p.smallest;
    const middle = (a.x + b.x) / 2;
    const half = Math.max(a.r, b.r);
    const values = { largest: a.angle / ARCSECOND, smallest: b.angle / ARCSECOND };
    add(p.id, { x: middle, y: a.y }, half, 'above', 'name', `sim014.chart.name.${p.id}`);
    if (p.id === 'saturn') {
      add(
        'saturn-disc',
        { x: middle, y: a.y },
        half,
        'below',
        'value',
        'sim014.chart.saturn.disc',
        values,
      );
      add(
        'saturn-rings',
        { x: middle, y: a.y + 36 },
        half,
        'below',
        'value',
        'sim014.chart.saturn.rings',
        {
          largest: (a.rings.outer * 2) / found.scale / ARCSECOND,
          smallest: (b.rings.outer * 2) / found.scale / ARCSECOND,
        },
      );
    } else {
      add(
        `${p.id}-values`,
        { x: middle, y: a.y },
        half,
        'below',
        'value',
        'sim014.chart.planet',
        values,
      );
    }
  }
  for (const l of found.lyrae) {
    add(l.id, l, 6, 'above', 'value', `sim014.chart.${l.id}`, { separation: l.angle / ARCSECOND });
  }
  const n = found.proxima.neptune;
  add('proxima', n, n.r + 16, 'right', 'name', 'sim014.chart.proxima');
  add(
    'detail',
    found.proxima.detail,
    found.proxima.detail.r,
    'above',
    'name',
    'sim014.chart.detail',
  );
  const dp = found.proxima.detail.parallax;
  add(
    'detail-parallax',
    { x: (dp.x1 + dp.x2) / 2, y: dp.y },
    4,
    'below',
    'value',
    'sim014.chart.parallaxBar',
    { mas: found.chart.proxima.parallax / MILLIARCSECOND },
  );
  const nb = found.proxima.detail.diameterBar;
  add(
    'detail-neptune',
    { x: (nb.x1 + nb.x2) / 2, y: nb.y },
    4,
    'above',
    'value',
    'sim014.chart.neptuneBar',
    { diameter: found.chart.proxima.neptune / ARCSECOND },
  );
  add(
    'bar',
    { x: (found.bar.x1 + found.bar.x2) / 2, y: found.bar.y },
    4,
    'below',
    'value',
    'sim014.chart.bar',
    {
      angle: found.bar.angle / ARCSECOND,
    },
  );
  add('coin', found.coin, 0, 'right', 'value', 'sim014.chart.coin');
  return labels;
}

/** @param {CanvasRenderingContext2D} ctx @param {{ x: number, y: number, r: number }} d @param {string} colour */
function disc(ctx, d, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(d.x, d.y, d.r, 0, 2 * Math.PI);
  ctx.fill();
}

/** Venus: the dark disc and the lit part: its limb on the right, its terminator by the phase angle. */
function drawVenus(/** @type {CanvasRenderingContext2D} */ ctx, /** @type {any} */ v) {
  disc(ctx, v, COLOURS.dark);
  ctx.fillStyle = COLOURS.venus;
  ctx.beginPath();
  const steps = 40;
  for (let k = 0; k <= steps; k++) {
    const t = -Math.PI / 2 + (Math.PI * k) / steps;
    ctx.lineTo(v.x + v.r * Math.cos(t), v.y + v.r * Math.sin(t));
  }
  for (let k = steps; k >= 0; k--) {
    const t = -Math.PI / 2 + (Math.PI * k) / steps;
    ctx.lineTo(v.x - v.r * Math.cos(v.phaseAngle) * Math.cos(t), v.y + v.r * Math.sin(t));
  }
  ctx.closePath();
  ctx.fill();
}

/** One half of the rings, as bands of ellipses. @param {'back' | 'front'} half */
function drawRings(
  /** @type {CanvasRenderingContext2D} */ ctx,
  /** @type {any} */ p,
  /** @type {'back' | 'front'} */ half,
) {
  const { rings } = p;
  ctx.save();
  ctx.beginPath();
  const reach = rings.outer + 2;
  ctx.rect(p.x - reach, half === 'back' ? p.y - reach : p.y, 2 * reach, reach);
  ctx.clip();
  /** @param {number} outer @param {number} inner @param {string} colour */
  const band = (outer, inner, colour) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, outer, outer * rings.flatten, 0, 0, 2 * Math.PI);
    ctx.ellipse(p.x, p.y, inner, inner * rings.flatten, 0, 0, 2 * Math.PI, true);
    ctx.fill('evenodd');
  };
  band(rings.bInner, rings.cInner, COLOURS.ringC);
  band(rings.division.inner, rings.bInner, COLOURS.ringB);
  band(rings.outer, rings.division.outer, COLOURS.ringA);
  ctx.restore();
}

/** @param {CanvasRenderingContext2D} ctx @param {any} p @param {string} id */
function drawPlanet(ctx, p, id) {
  const kind = id.replace(/-(largest|smallest)$/, '');
  if (kind === 'saturn') drawRings(ctx, p, 'back');
  const base = {
    mars: COLOURS.mars,
    jupiter: COLOURS.jupiter,
    saturn: COLOURS.saturn,
    uranus: COLOURS.uranus,
    neptune: COLOURS.neptune,
  }[/** @type {'mars'} */ (kind)];
  disc(ctx, p, base);
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
  ctx.clip();
  if (kind === 'jupiter') {
    ctx.fillStyle = COLOURS.belt;
    for (const [at, h] of [
      [-0.55, 0.1],
      [-0.2, 0.12],
      [0.3, 0.12],
      [0.62, 0.08],
    ]) {
      ctx.fillRect(p.x - p.r, p.y + at * p.r - (h * p.r) / 2, 2 * p.r, h * p.r);
    }
    ctx.fillStyle = COLOURS.spot;
    ctx.beginPath();
    ctx.ellipse(p.x + p.r * 0.32, p.y + p.r * 0.38, p.r * 0.2, p.r * 0.11, 0, 0, 2 * Math.PI);
    ctx.fill();
  } else if (kind === 'mars') {
    ctx.fillStyle = COLOURS.cap;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - p.r, p.r * 0.45, p.r * 0.22, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = COLOURS.marsDark;
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.2, p.y + p.r * 0.2, p.r * 0.35, p.r * 0.2, 0.4, 0, 2 * Math.PI);
    ctx.fill();
  } else if (kind === 'saturn') {
    // The belts curve like the front of the rings: the same flattening, bulging towards the viewer.
    ctx.strokeStyle = COLOURS.saturnBelt;
    ctx.lineWidth = Math.max(1, p.r * 0.09);
    for (const lat of [-0.45, -0.1, 0.25]) {
      const half = p.r * Math.cos(Math.asin(lat));
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + lat * p.r, half, half * p.rings.flatten, 0, 0, Math.PI);
      ctx.stroke();
    }
  } else if (kind === 'neptune') {
    // As in the sketch: a light band, the dark spot and a small whitish cloud beside it.
    ctx.fillStyle = COLOURS.neptuneBand;
    ctx.fillRect(p.x - p.r, p.y - p.r * 0.5, 2 * p.r, p.r * 0.14);
    ctx.fillStyle = COLOURS.neptuneSpot;
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.25, p.y + p.r * 0.25, p.r * 0.26, p.r * 0.15, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = COLOURS.neptuneCloud;
    ctx.beginPath();
    ctx.ellipse(p.x - p.r * 0.12, p.y + p.r * 0.43, p.r * 0.14, p.r * 0.04, 0, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
  if (kind === 'saturn') drawRings(ctx, p, 'front');
}

/** @param {CanvasRenderingContext2D} ctx @param {{ x1: number, x2: number, y: number }} bar */
function stroke(ctx, bar) {
  ctx.beginPath();
  ctx.moveTo(bar.x1, bar.y);
  ctx.lineTo(bar.x2, bar.y);
  ctx.moveTo(bar.x1, bar.y - 4);
  ctx.lineTo(bar.x1, bar.y + 4);
  ctx.moveTo(bar.x2, bar.y - 4);
  ctx.lineTo(bar.x2, bar.y + 4);
  ctx.stroke();
}

/** @param {CanvasRenderingContext2D} ctx @param {ReturnType<typeof chartLayout>} found */
export function drawChart(ctx, found) {
  ctx.clearRect(0, 0, found.size.width, found.size.height);
  ctx.fillStyle = COLOURS.ground;
  ctx.fillRect(0, 0, found.size.width, found.size.height);
  for (const v of found.venus) drawVenus(ctx, v);
  for (const p of found.planets) {
    drawPlanet(ctx, p.largest, p.largest.id);
    drawPlanet(ctx, p.smallest, p.smallest.id);
  }
  ctx.fillStyle = COLOURS.star;
  for (const l of found.lyrae) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(l.x + (side * l.sep) / 2, l.y, l.r, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  const { proxima } = found;
  drawPlanet(ctx, { ...proxima.neptune, rings: null }, 'neptune');
  ctx.strokeStyle = COLOURS.parallax;
  ctx.lineWidth = 2;
  stroke(ctx, proxima.parallax);
  // The enlarged detail, in a frame, with its parallax and the dark spot.
  const d = proxima.detail;
  drawPlanet(ctx, d, 'neptune');
  ctx.strokeStyle = COLOURS.detailFrame;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(d.x, d.y, d.r + 6, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = COLOURS.parallax;
  ctx.lineWidth = 3;
  stroke(ctx, d.parallax);
  ctx.strokeStyle = COLOURS.neptuneBar;
  ctx.lineWidth = 2;
  stroke(ctx, d.diameterBar);
  ctx.strokeStyle = COLOURS.bar;
  ctx.lineWidth = 2.5;
  stroke(ctx, found.bar);
}
