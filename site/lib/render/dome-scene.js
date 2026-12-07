/**
 * The dome of SIM-014 as a pure function of state and size: the sky over a round horizon seen
 * from behind and a little above, the observer in the middle, a landscape along the far rim, the
 * grids, the marked angles, the Sun and the Moons. Everything goes through one projection
 * (physics/dome.js, SIM-014.4). Names are not drawn here: the layout says where each stands, and
 * a separate layer writes them (PL-4.7).
 */
import { SITE } from '../core/day-view.js';
import { PLEIADES_SCALE } from '../core/night-view.js';
import { DEGREE } from '../physics/angles.js';
import { DOME_ELEVATION, domePoint, domeRim } from '../physics/dome.js';
import { positionAngle, vectorOf } from '../physics/directions.js';
import { MOON } from '../physics/sky-catalogue.js';
import { equatorialGrid, horizonGrid } from '../physics/sky-grid.js';
import { labelsWithRoom } from './label-room.js';
import { LABEL_GAP } from './labels.js';
import { drawMoon } from './moon-scene.js';

/** @typedef {import('./labels.js').Side} Side */
/** @typedef {import('./labels.js').Anchor} Anchor */
/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {ReturnType<typeof import('../core/day-view.js').dayState>} DayState */
/** @typedef {ReturnType<typeof import('../core/night-view.js').nightState>} NightState */
/** @typedef {DayState | NightState} State */
/** @typedef {{ grid?: 'horizon' | 'radec' | 'off' }} Options */

/** The colours of the green landscape by day and, dimmed, by night. */
export const THEMES = Object.freeze({
  day: Object.freeze({
    skyTop: '#2a66ad',
    skyMiddle: '#8fc0ea',
    skyLow: '#dcecf8',
    ground: '#31502d',
    hills: '#22381f',
    hillEdge: '#2e4a2a',
    trees: '#15240f',
    rim: '#f2ddb0',
    grid: 'rgba(255, 255, 255, 0.34)',
    radec: 'rgba(255, 233, 160, 0.5)',
    path: 'rgba(18, 35, 58, 0.55)',
    mark: '#ffb43c',
    markEdge: 'rgba(20, 30, 50, 0.55)',
    sun: '#ffe27a',
    sunEdge: '#fff6c8',
    body: 'rgba(20, 35, 60, 0.85)',
    observer: '#0b1220',
    figure: 'rgba(255, 255, 255, 0.7)',
    star: '#ffffff',
    pointer: '#f2ddb0',
    box: '#f2ddb0',
    night: false,
  }),
  night: Object.freeze({
    skyTop: '#04091a',
    skyMiddle: '#0a1630',
    skyLow: '#17294a',
    ground: '#1c2e22',
    hills: '#15241b',
    hillEdge: '#27382f',
    trees: '#08120e',
    rim: '#c3d2ea',
    grid: 'rgba(140, 175, 230, 0.3)',
    radec: 'rgba(255, 220, 140, 0.4)',
    path: 'rgba(200, 220, 255, 0.4)',
    mark: '#ffb43c',
    markEdge: 'rgba(0, 0, 0, 0.5)',
    sun: '#ffe27a',
    sunEdge: '#fff6c8',
    body: 'rgba(230, 240, 255, 0.85)',
    observer: '#f2f6ff',
    figure: 'rgba(130, 165, 225, 0.8)',
    star: '#ffffff',
    pointer: '#f2ddb0',
    box: '#f2ddb0',
    night: true,
  }),
});

/** The night picture of the sketch: its width, the scale of every figure, the places of Lyra and the Pleiades. */
const SKETCH_WIDTH = 820;
const SKETCH_SCALE = 6.27;
const LYRA_AT = [575, 165];
const PLEIADES_AT = [89, 302];
/** The smallest type of the night picture, px. */
const MIN_TEXT = 10;
/**
 * A dozen faint dots of the background, at fixed places of the sketch (an illustration): no star
 * of the catalogue field is drawn.
 */
const BACKGROUND = Object.freeze([
  [120, 250],
  [200, 150],
  [300, 110],
  [610, 90],
  [700, 300],
  [250, 300],
  [540, 200],
  [330, 180],
  [660, 240],
  [160, 320],
  [470, 70],
  [590, 260],
]);
/** The dot of a star of the Dippers, radius at the width of the sketch and colour. */
/** @type {Readonly<Record<string, [number, string]>>} */
const DIPPER_DOTS = Object.freeze({
  polaris: [3, '#ffffff'],
  dubhe: [2.6, '#ffffff'],
  merak: [2.6, '#ffffff'],
  phecda: [2.6, '#ffffff'],
  megrez: [2.6, '#ffffff'],
  alioth: [2.6, '#ffffff'],
  mizar: [2.6, '#ffffff'],
  alkaid: [2.6, '#ffffff'],
  alcor: [1.1, '#ffffff'],
  hip72607: [2, '#ffffff'],
  hip75097: [1.8, '#ffffff'],
  other: [1.2, '#dfe8f7'],
});
/** @type {Readonly<Record<string, number>>} */
const LYRA_DOTS = Object.freeze({ vega: 3.6, zeta: 1.4, delta: 1.4, beta: 1.7, gamma: 1.7 });

const DEC = [-30, -15, 0, 15, 30, 45];
const RA_HOURS = Array.from({ length: 12 }, (_, i) => 2 * i);
export const LABELS = Object.freeze([
  'north',
  'east',
  'south',
  'west',
  'observer',
  'zenith',
  ...[15, 30, 45, 60, 75].map((a) => `alt-${a}`),
  ...DEC.map((d) => `dec-${d < 0 ? 'm' : ''}${Math.abs(d)}`),
  ...RA_HOURS.map((h) => `ra-${h}`),
  'mark-rim',
  'mark-front',
  'mark-zenith',
  'mark-sunMoon',
  'ahead',
  'behind',
  'sun',
  'moon',
  'moon-45',
  'moon-90',
  'moon-135',
  'moon-180',
  'polaris',
  'polaris-note',
  'little-dipper',
  'big-dipper',
  'lyra',
  'vega',
  'epsilon',
  'pleiades',
  'dubhe',
  'merak',
  'mizar-alcor',
  'ratio',
  'measure-megrez-dubhe',
  'measure-dubhe-merak',
  ...[1, 2, 3, 4].map((n) => `region-${n}`),
]);

/** The disc of a body, as a share of the radius of the dome, with the least and greatest, px. */
const BODY_SHARE = 0.045;
const MOON_RADIUS = MOON.radius / MOON.distance;

/** The height of the landscape at an azimuth across the front: a deterministic profile, 0 to 1. */
const hill = (/** @type {number} */ across) =>
  (0.55 + 0.3 * Math.sin(across * 7) + 0.15 * Math.sin(across * 19 + 1)) *
  Math.max(0.25, Math.cos(across));
const TREES = [-62, -58, -20, 24, 55, 60];

/**
 * @param {State} state @param {Size} size @param {Options} [options]
 */
export function domeLayout(state, size, { grid = 'horizon' } = {}) {
  const sinE = Math.sin(DOME_ELEVATION);
  const top = 26;
  const bottom = 34;
  const radius = Math.min(size.width * 0.47, (size.height - top - bottom) / (1 + sinE));
  const cx = size.width / 2;
  const cy = top + radius;
  const { facing } = state;
  const px = (/** @type {import('../physics/dome.js').DomePoint} */ p) => ({
    x: cx + radius * p.x,
    y: cy - radius * p.y,
    front: p.front,
  });
  const project = (/** @type {import('../physics/dome.js').Horizontal} */ h) =>
    px(domePoint(h, facing));
  const toPixels = (/** @type {import('../physics/dome.js').Horizontal[]} */ points) =>
    points.map(project);
  const rimPoints = domeRim(facing, 90);
  const rim = { front: rimPoints.front.map(px), back: rimPoints.back.map(px) };
  const dome = [
    ...Array.from({ length: 61 }, (_, i) => {
      const angle = Math.PI - (Math.PI * i) / 60;
      return { x: cx + radius * Math.cos(angle), y: cy - radius * Math.sin(angle) };
    }),
    ...[...rim.front].reverse().map(({ x, y }) => ({ x, y })),
  ];
  /** @type {Record<string, Anchor>} */
  const anchors = {};
  const anchor = (
    /** @type {string} */ id,
    /** @type {Point} */ at,
    /** @type {Side} */ side,
    r = 0,
  ) => {
    anchors[id] = { x: at.x, y: at.y, radius: r, side };
  };

  // The four directions, on the rim.
  const letters = /** @type {const} */ ([
    ['north', 0, 'below'],
    ['east', 90, 'below'],
    ['south', 180, 'below'],
    ['west', 270, 'below'],
  ]);
  for (const [id, degrees, side] of letters) {
    const at = project({ azimuth: degrees * DEGREE, altitude: 0 });
    // East and west lie under a body that stands on the rim.
    anchor(id, at, side, id === 'east' || id === 'west' ? 20 : id === 'south' ? 2 : 3);
  }
  anchor('observer', { x: cx + 6, y: cy + 4 }, 'lowerRight');

  // The grids.
  /** @type {{ id: string, points: ReturnType<typeof project>[] }[]} */
  const lines = [];
  if (grid === 'horizon') {
    const found = horizonGrid(facing);
    for (const circle of found.altitudes) {
      lines.push({
        id: `alt-${Math.round(circle.altitude / DEGREE)}`,
        points: toPixels(circle.points),
      });
      anchor(
        `alt-${Math.round(circle.altitude / DEGREE)}`,
        project({ azimuth: facing - 30 * DEGREE, altitude: circle.altitude }),
        'upperRight',
      );
    }
    for (const line of found.azimuths) {
      lines.push({ id: `az-${Math.round(line.azimuth / DEGREE)}`, points: toPixels(line.points) });
    }
  } else if (grid === 'radec') {
    const found = equatorialGrid({
      latitude: SITE.latitude,
      longitude: SITE.longitude,
      time: state.time,
      facing,
    });
    /** @type {Map<string, { value: number, points: ReturnType<typeof project>[], kind: string }>} */
    const longest = new Map();
    for (const line of found) {
      const points = toPixels(line.points);
      lines.push({ id: `${line.kind}-${Math.round(line.value / DEGREE)}`, points });
      const key = `${line.kind}-${Math.round(line.value / DEGREE)}`;
      const kept = longest.get(key);
      if (!kept || kept.points.length < points.length) {
        longest.set(key, { value: line.value, points, kind: line.kind });
      }
    }
    for (const { value, points, kind } of longest.values()) {
      if (points.length < 6) continue;
      const middle = points[Math.floor(points.length / 2)];
      if (kind === 'dec') {
        const degrees = Math.round(value / DEGREE);
        anchor(`dec-${degrees < 0 ? 'm' : ''}${Math.abs(degrees)}`, middle, 'above');
      } else {
        anchor(`ra-${Math.round(value / DEGREE / 15)}`, middle, 'right');
      }
    }
  }
  if (state.step === 'circle' || state.step === 'half') {
    anchor('zenith', project({ azimuth: facing, altitude: Math.PI / 2 }), 'right', 2);
  }

  // The landscape along the far rim.
  const hills = rim.front.map((p, i) => {
    const across = -Math.PI / 2 + (Math.PI * i) / 90;
    return { x: p.x, y: p.y - 0.055 * radius * hill(across) };
  });
  const trees = TREES.map((degrees) => {
    const across = degrees * DEGREE;
    const at = project({ azimuth: facing + across, altitude: 0 });
    const k = Math.max(0.35, Math.cos(across));
    return { x: at.x, y: at.y, width: 0.016 * radius * k, height: 0.06 * radius * k };
  });

  // The marked angles.
  const marks = state.marks.map((mark) => ({
    id: mark.id,
    value: mark.value,
    points: toPixels(mark.points),
  }));
  const middleOf = (/** @type {string} */ id) => {
    const found = marks.find((m) => m.id === id);
    return found ? found.points[Math.floor(found.points.length / 2)] : null;
  };
  if (middleOf('rim'))
    anchor('mark-rim', project({ azimuth: facing, altitude: 50 * DEGREE }), 'above');
  if (middleOf('rim')) {
    anchor('ahead', project({ azimuth: facing, altitude: 6 * DEGREE }), 'above');
    // Inside the near rim, above the letter S that stands on it.
    anchor('behind', project({ azimuth: facing + Math.PI, altitude: 0 }), 'above', 6);
  }
  if (middleOf('front'))
    anchor('mark-front', project({ azimuth: facing, altitude: 5 * DEGREE }), 'above');
  if (middleOf('zenith')) anchor('mark-zenith', /** @type {Point} */ (middleOf('zenith')), 'right');
  if (state.step === 'quarter' && middleOf('sunMoon'))
    anchor('mark-sunMoon', /** @type {Point} */ (middleOf('sunMoon')), 'above');

  // The bodies.
  const r = Math.round(Math.min(18, Math.max(10, BODY_SHARE * radius)));
  const placed = state.bodies.map((b) => ({ ...b, ...project(b.direction), r }));
  const sun = placed.find((b) => b.id === 'sun');
  const pole = vectorOf({ azimuth: 0, altitude: SITE.latitude });
  const bodies = placed.map((b) => {
    if (b.kind === 'sun' || !sun) return { ...b, lit: 0, face: 0 };
    const lit = Math.atan2(sun.y - b.y, sun.x - b.x);
    // The face is fixed to the lit side: the north of the Moon lies the position angle of the
    // bright limb further round than the direction of the Sun on the picture.
    const chi = positionAngle(vectorOf(b.direction), vectorOf(b.sunwards), pole);
    return { ...b, lit, face: lit + Math.PI / 2 + chi };
  });
  for (const b of bodies) {
    anchor(b.id, b, 'above', r);
  }
  const moons = bodies.filter((b) => b.kind === 'moon');
  const enlargement = moons.length ? r / (MOON_RADIUS * radius) : null;
  const night = 'night' in state ? nightLayout(state.night, state.region) : null;

  return {
    radius,
    ground: { cx, cy, rx: radius, ry: radius * sinE },
    rim,
    dome,
    grid: { kind: grid, lines },
    hills,
    trees,
    observer: { x: cx, y: cy, height: 0.1 * radius },
    marks,
    path: toPixels(state.path),
    bodies,
    enlargement,
    night,
    anchors,
  };

  /**
   * The night picture, as the sketch approved by the owner draws it (stage three): flat charts
   * of the figures, all at one scale (6.27 pixels to the degree at a width of 820, the Pleiades
   * three times that), placed on the dome by the page; a dozen faint dots as an illustration.
   * @param {NightState['night']} n @param {string | null} chosen
   */
  function nightLayout(n, chosen) {
    const k = size.width / SKETCH_WIDTH;
    const perDegree = SKETCH_SCALE * k;
    const pole = project({ azimuth: 0, altitude: SITE.latitude });
    const { dipper, lyra, pleiades } = n.chart;
    /** @type {{ id: string, kind: string, x: number, y: number, r: number, colour: string }[]} */
    const dots = [];
    const plot = (
      /** @type {string} */ kind,
      /** @type {string} */ id,
      /** @type {Point} */ at,
      /** @type {number} */ r,
      colour = '#ffffff',
    ) => {
      dots.push({ id, kind, x: at.x, y: at.y, r: Math.max(0.8, r * k), colour });
      return at;
    };
    const onDipper = (/** @type {{ x: number, y: number }} */ p) => ({
      x: pole.x + p.x * perDegree,
      y: pole.y - p.y * perDegree,
    });
    const onLyra = (/** @type {{ x: number, y: number }} */ p) => ({
      x: LYRA_AT[0] * k + p.x * perDegree,
      y: LYRA_AT[1] * k - p.y * perDegree,
    });
    const onPleiades = (/** @type {{ x: number, y: number }} */ p) => ({
      x: PLEIADES_AT[0] * k + p.x * PLEIADES_SCALE * perDegree,
      y: PLEIADES_AT[1] * k - p.y * PLEIADES_SCALE * perDegree,
    });
    for (const [x, y] of BACKGROUND) {
      plot(
        'background',
        `background-${dots.length}`,
        { x: x * k, y: y * k },
        dots.length % 3 ? 0.9 : 1.3,
        '#dfe8f7',
      );
    }
    for (const s of dipper.stars) {
      const [r, colour] = DIPPER_DOTS[s.id] ?? DIPPER_DOTS.other;
      plot('dipper', s.id, onDipper(s), r, colour);
    }
    for (const s of lyra.stars) plot('lyra', s.id, onLyra(s), LYRA_DOTS[s.id] ?? 1.4);
    lyra.epsilon.dots.forEach((d, i) => plot('lyra', `epsilon-${i + 1}`, onLyra(d), 1));
    for (const s of pleiades.stars) {
      plot(
        'pleiades',
        s.id,
        onPleiades(s),
        Math.min(1.6, Math.max(0.9, 1.6 - (s.magnitude - 2.85) * 0.27)),
        '#dbe6ff',
      );
    }
    const dot = (/** @type {string} */ id) => /** @type {any} */ (dots.find((d) => d.id === id));
    const chains = (
      /** @type {{ x: number, y: number }[][]} */ list,
      /** @type {typeof onDipper} */ to,
    ) => list.map((chain) => chain.map(to));
    const pointer = {
      line: [
        { x: dot('dubhe').x, y: dot('dubhe').y },
        { x: dot('polaris').x, y: dot('polaris').y },
      ],
      ticks: [1, 2, 3, 4].map((i) => ({
        x: dot('dubhe').x + ((dot('polaris').x - dot('dubhe').x) * i) / n.pointer.ratio,
        y: dot('dubhe').y + ((dot('polaris').y - dot('dubhe').y) * i) / n.pointer.ratio,
      })),
    };
    const segment = (
      /** @type {string} */ id,
      /** @type {string} */ a,
      /** @type {string} */ b,
    ) => ({
      id,
      a: { x: dot(a).x, y: dot(a).y },
      b: { x: dot(b).x, y: dot(b).y },
    });
    const measures = [
      segment('megrez-dubhe', 'megrez', 'dubhe'),
      segment('dubhe-merak', 'dubhe', 'merak'),
    ];
    // The boxes of the four regions, at the sizes of the sketch.
    const eps = onLyra(lyra.epsilon);
    const boxes = [
      [
        dot('megrez').x - 12 * k,
        dot('megrez').y - 20 * k,
        dot('dubhe').x - dot('megrez').x + 26 * k,
        dot('merak').y - dot('megrez').y + 32 * k,
      ],
      [dot('mizar').x - 14 * k, dot('mizar').y - 14 * k, 28 * k, 26 * k],
      [PLEIADES_AT[0] * k - 22 * k, PLEIADES_AT[1] * k - 20 * k, 46 * k, 38 * k],
      [eps.x - 12 * k, eps.y - 11 * k, 24 * k, 20 * k],
    ];
    const regions = n.regions.map((region, i) => ({
      id: region.id,
      x: boxes[i][0],
      y: boxes[i][1],
      width: boxes[i][2],
      height: boxes[i][3],
      chosen: region.id === chosen,
    }));

    // The names, at the offsets of the sketch, each in its own type.
    /** @type {Record<string, { size: number, colour: string, bold: boolean, end: boolean }>} */
    const texts = {};
    const text = (
      /** @type {string} */ id,
      /** @type {number} */ x,
      /** @type {number} */ y,
      /** @type {number} */ base,
      /** @type {string} */ colour,
      /** @type {{ bold?: boolean, end?: boolean }} */ { bold = false, end = false } = {},
    ) => {
      const size = Math.max(MIN_TEXT, base * k);
      texts[id] = { size, colour, bold, end };
      // The baseline is at y: the middle of the line stands a third of its height above it.
      anchors[id] = {
        x: end ? x + LABEL_GAP : x - LABEL_GAP,
        y: y - 0.3 * size,
        radius: 0,
        side: end ? 'left' : 'right',
      };
    };
    const NAME = '#dfe8f7';
    const PALE = '#9fb6dd';
    const ACCENT = '#f2ddb0';
    const pol = dot('polaris');
    const dub = dot('dubhe');
    const mer = dot('merak');
    const meg = dot('megrez');
    const miz = dot('mizar');
    text('polaris', pol.x + 9 * k, pol.y - 2 * k, 12, NAME);
    text('polaris-note', pol.x + 9 * k, pol.y + 12 * k, 10, PALE);
    text('dubhe', dub.x + 8 * k, dub.y - 4 * k, 10, NAME);
    text('merak', mer.x - 12 * k, mer.y + 14 * k, 10, NAME);
    text('ratio', (dub.x + pol.x) / 2 - 12 * k, (dub.y + pol.y) / 2, 12, ACCENT, { end: true });
    text('measure-megrez-dubhe', (dub.x + meg.x) / 2 - 10 * k, dub.y - 7 * k, 12, ACCENT, {
      bold: true,
    });
    text('measure-dubhe-merak', mer.x + 10 * k, (dub.y + mer.y) / 2 + 4 * k, 12, ACCENT, {
      bold: true,
    });
    text('big-dipper', dot('phecda').x - 66 * k, dot('phecda').y + 18 * k, 12, PALE);
    text('little-dipper', dot('hip75097').x - 62 * k, dot('hip75097').y + 4 * k, 12, PALE);
    text('mizar-alcor', miz.x - 40 * k, miz.y - 16 * k, 10, NAME);
    text('vega', dot('vega').x + 8 * k, dot('vega').y + 4 * k, 11, NAME);
    text('epsilon', eps.x - 16 * k, eps.y - 8 * k, 11, NAME);
    text('lyra', dot('gamma').x - 8 * k, dot('gamma').y + 18 * k, 12, PALE);
    text('pleiades', PLEIADES_AT[0] * k - 28 * k, PLEIADES_AT[1] * k + 38 * k, 12, PALE);
    const numbers = [
      [meg.x - 24 * k, meg.y - 10 * k],
      [miz.x - 26 * k, miz.y + 4 * k],
      [PLEIADES_AT[0] * k - 34 * k, PLEIADES_AT[1] * k - 6 * k],
      [eps.x + 16 * k, eps.y - 12 * k],
    ];
    numbers.forEach(([x, y], i) => text(`region-${i + 1}`, x, y, 12, ACCENT, { bold: true }));

    return {
      scale: k,
      dots,
      named: dots.filter((d) => d.kind === 'dipper'),
      chains: {
        dipper: chains(dipper.chains.big, onDipper),
        little: chains(dipper.chains.little, onDipper),
        lyra: chains(lyra.chains, onLyra),
      },
      pointer,
      measures,
      regions,
      texts,
    };
  }
}

/**
 * The labels in order of importance: where the picture is too small for all of them, the later
 * ones are the first to be left out (never moved). The grid labels come last.
 */
const IMPORTANCE = Object.freeze([
  'north',
  'east',
  'south',
  'west',
  'observer',
  'zenith',
  'mark-rim',
  'mark-front',
  'mark-zenith',
  'mark-sunMoon',
  'sun',
  'moon',
  'moon-45',
  'moon-90',
  'moon-135',
  'moon-180',
  'ahead',
  'behind',
  'polaris',
  'big-dipper',
  'little-dipper',
  'dubhe',
  'merak',
  'measure-megrez-dubhe',
  'measure-dubhe-merak',
  'ratio',
  ...[1, 2, 3, 4].map((n) => `region-${n}`),
  'mizar-alcor',
  'lyra',
  'vega',
  'epsilon',
  'pleiades',
  'polaris-note',
]);

/**
 * Where each label that has room comes to lie: the top left corner, from its size. A label that
 * would stand on a more important one is left out of the answer (see `labelsWithRoom`).
 * @param {ReturnType<typeof domeLayout>} found
 * @param {Record<string, { width: number, height: number }>} sizes @param {Size} stage
 */
export function domeLabels(found, sizes, stage) {
  const rank = (/** @type {string} */ id) => {
    const i = IMPORTANCE.indexOf(id);
    return i < 0 ? IMPORTANCE.length : i;
  };
  const items = Object.entries(found.anchors)
    .map(([id, anchor]) => ({ id, anchor, size: sizes[id] }))
    .sort((a, b) => rank(a.id) - rank(b.id));
  return labelsWithRoom(items, stage).places;
}

/** @param {CanvasRenderingContext2D} ctx @param {Point[]} points */
function trace(ctx, points) {
  ctx.beginPath();
  points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

/**
 * Draws a polyline, its part in front as it is and its part behind dashed.
 * @param {CanvasRenderingContext2D} ctx @param {{ x: number, y: number, front?: boolean }[]} points
 */
function strokeRuns(ctx, points) {
  for (let i = 1; i < points.length; i++) {
    const behind = points[i].front === false || points[i - 1].front === false;
    ctx.setLineDash(behind ? [6, 5] : []);
    ctx.beginPath();
    ctx.moveTo(points[i - 1].x, points[i - 1].y);
    ctx.lineTo(points[i].x, points[i].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/**
 * @param {CanvasRenderingContext2D} ctx @param {State} state @param {Size} size
 * @param {Options} [options]
 */
export function drawDome(ctx, state, size, options = {}) {
  const found = domeLayout(state, size, options);
  const COLOURS = THEMES[state.theme ?? 'day'];
  ctx.clearRect(0, 0, size.width, size.height);
  // The sky over the half in front.
  const sky = ctx.createLinearGradient(0, found.ground.cy - found.radius, 0, found.ground.cy);
  sky.addColorStop(0, COLOURS.skyTop);
  sky.addColorStop(0.75, COLOURS.skyMiddle);
  sky.addColorStop(1, COLOURS.skyLow);
  ctx.fillStyle = sky;
  trace(ctx, found.dome);
  ctx.closePath();
  ctx.fill();
  // The grid.
  ctx.strokeStyle = found.grid.kind === 'radec' ? COLOURS.radec : COLOURS.grid;
  ctx.lineWidth = 1;
  for (const line of found.grid.lines) {
    trace(ctx, line.points);
    ctx.stroke();
  }
  if (found.night) drawNight(ctx, found.night);
  // The way of the Moon.
  if (found.path.length) {
    ctx.strokeStyle = COLOURS.path;
    ctx.setLineDash([4, 4]);
    trace(ctx, found.path);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The ground, the landscape and the rim.
  const g = found.ground;
  ctx.fillStyle = COLOURS.ground;
  ctx.beginPath();
  ctx.ellipse(g.cx, g.cy, g.rx, g.ry, 0, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = COLOURS.hills;
  trace(ctx, [...found.hills, ...[...found.rim.front].reverse()]);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLOURS.hillEdge;
  ctx.lineWidth = 1;
  trace(ctx, found.hills);
  ctx.stroke();
  for (const t of found.trees) {
    // A conifer.
    ctx.fillStyle = COLOURS.trees;
    ctx.beginPath();
    ctx.moveTo(t.x - t.width, t.y);
    ctx.lineTo(t.x, t.y - t.height);
    ctx.lineTo(t.x + t.width, t.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = COLOURS.rim;
  ctx.lineWidth = 3;
  trace(ctx, found.rim.front);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  trace(ctx, found.rim.back);
  ctx.stroke();
  ctx.setLineDash([]);
  // The marked angles.
  for (const mark of found.marks) {
    ctx.strokeStyle = COLOURS.markEdge;
    ctx.lineWidth = 6;
    strokeRuns(ctx, mark.points);
    ctx.strokeStyle = COLOURS.mark;
    ctx.lineWidth = 3.5;
    strokeRuns(ctx, mark.points);
  }
  // The observer: a figure standing in the middle.
  const o = found.observer;
  ctx.strokeStyle = COLOURS.observer;
  ctx.fillStyle = COLOURS.observer;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(o.x, o.y - o.height * 0.9, o.height * 0.16, 0, 2 * Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(o.x, o.y - o.height * 0.72);
  ctx.lineTo(o.x, o.y - o.height * 0.28);
  ctx.moveTo(o.x, o.y - o.height * 0.28);
  ctx.lineTo(o.x - o.height * 0.2, o.y);
  ctx.moveTo(o.x, o.y - o.height * 0.28);
  ctx.lineTo(o.x + o.height * 0.2, o.y);
  ctx.moveTo(o.x - o.height * 0.26, o.y - o.height * 0.5);
  ctx.lineTo(o.x + o.height * 0.26, o.y - o.height * 0.5);
  ctx.stroke();
  // The Sun and the Moons, over everything.
  for (const b of found.bodies) {
    if (b.kind === 'sun') {
      ctx.fillStyle = COLOURS.sun;
      ctx.strokeStyle = COLOURS.sunEdge;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    } else {
      drawMoon(ctx, {
        x: b.x,
        y: b.y,
        r: b.r,
        fromSun: b.fromSun,
        lit: b.lit,
        face: b.face,
        shine: Math.abs(b.fromSun - Math.PI / 4) < 1e-9,
        night: COLOURS.night,
      });
      ctx.strokeStyle = COLOURS.body;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r + 1, 0, 2 * Math.PI);
      ctx.stroke();
    }
  }
}

/**
 * The figures, pointer line, measures and boxes of the night picture, as the approved sketch
 * draws them: the colours and line widths are the sketch's, scaled with the width of the picture.
 * @param {CanvasRenderingContext2D} ctx
 * @param {NonNullable<ReturnType<typeof domeLayout>['night']>} n
 */
function drawNight(ctx, n) {
  const k = n.scale;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, k);
  /** @param {Point[][]} chains @param {number} alpha */
  const figure = (chains, alpha) => {
    ctx.strokeStyle = `rgba(127, 160, 216, ${alpha})`;
    for (const chain of chains) {
      trace(ctx, chain);
      ctx.stroke();
    }
  };
  figure(n.chains.dipper, 0.75);
  figure(n.chains.little, 0.55);
  figure(n.chains.lyra, 0.75);
  for (const d of n.dots) {
    ctx.fillStyle = d.colour;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, 2 * Math.PI);
    ctx.fill();
  }
  // The pointer line: dashed, with a mark at each distance of Merak from Dubhe.
  ctx.strokeStyle = 'rgba(242, 221, 176, 0.75)';
  ctx.lineWidth = Math.max(1, 1.2 * k);
  ctx.setLineDash([4 * k, 5 * k]);
  trace(ctx, n.pointer.line);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const tick of n.pointer.ticks) {
    ctx.beginPath();
    ctx.moveTo(tick.x - 4 * k, tick.y - k);
    ctx.lineTo(tick.x + 4 * k, tick.y + k);
    ctx.stroke();
  }
  // The two measures of the bowl.
  ctx.strokeStyle = '#f2ddb0';
  ctx.lineWidth = Math.max(1.5, 2.5 * k);
  for (const m of n.measures) {
    ctx.beginPath();
    ctx.moveTo(m.a.x, m.a.y);
    ctx.lineTo(m.b.x, m.b.y);
    ctx.stroke();
  }
  // The boxes of the regions.
  for (const r of n.regions) {
    ctx.lineWidth = r.chosen ? 3 : Math.max(1, 1.5 * k);
    ctx.setLineDash(r.chosen ? [] : [5 * k, 4 * k]);
    ctx.strokeRect(r.x, r.y, r.width, r.height);
  }
  ctx.setLineDash([]);
}
