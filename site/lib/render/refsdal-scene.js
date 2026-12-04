/**
 * The two views of the Supernova Refsdal ILLUSTRATION (SIM-006): a side view of light on its way
 * and a schematic of what a telescope would see. Nothing is to scale and nothing is computed
 * about the lens. Drawing is a pure function of state and size; whatever looks random comes from
 * a generator with a fixed seed. No text is drawn.
 */

import { LEFT, PATHS, RIGHT, VIEW } from '../core/refsdal-scene.js';
import { createRng } from '../core/rng.js';
import { drawStars } from './starfield.js';

export const COLOURS = Object.freeze({
  pulse: '#9be5ff',
  image: '#fff3b0',
  supernova: '#fff8e1',
  path: 'rgba(120, 160, 210, 0.55)',
  zoneEdge: 'rgba(200, 175, 240, 0.65)',
  zoneInner: 'rgba(170, 140, 220, 0.34)',
  zoneOuter: 'rgba(170, 140, 220, 0.09)',
  clusterGalaxy: '#d8b98a',
  elliptical: '#f0d7a8',
  earth: '#69b4ee',
  host: 'rgba(130, 175, 235, 0.75)',
  hostKnot: '#b9d4ff',
});

/** Radii in drawing units, chosen for visibility only. */
const SIDE = { supernova: 0.016, earth: 0.018, pulse: 0.0095 };
const IMAGE_RADIUS = 0.012;
const ZONE_DASH = [4, 5];
const SCATTER_SEED = 20261215;

/** @typedef {{ width: number, height: number }} Size */
/** @typedef {{ x: number, y: number }} Point */
/** @typedef {import('../core/refsdal-scene.js').SceneState} State */
/** @typedef {import('./starfield.js').Star} Star */

/**
 * The view, as large as it fits, in the middle of the stage.
 * @param {Size} size
 */
export function viewTransform({ width, height }) {
  const scale = Math.min(width / VIEW.width, height / VIEW.height);
  const left = (width - VIEW.width * scale) / 2;
  const top = (height - VIEW.height * scale) / 2;
  return {
    scale,
    /** @param {Point} p In drawing units. */
    toScreen: (p) => ({ x: left + p.x * scale, y: top + p.y * scale }),
  };
}

/**
 * @template {Point & { radius: number }} T
 * @param {ReturnType<typeof viewTransform>} view
 * @param {T} body
 */
const placed = ({ scale, toScreen }, body) => ({
  ...body,
  ...toScreen(body),
  radius: body.radius * scale,
});

/**
 * The galaxies of the cluster in the side view: a scatter from a fixed seed inside the cluster,
 * and one in its middle. In drawing units.
 */
const MEMBERS = (() => {
  const rng = createRng(SCATTER_SEED);
  const { x, y, radius } = LEFT.cluster;
  const scattered = Array.from({ length: 11 }, () => {
    const angle = rng.range(0, 2 * Math.PI);
    const reach = rng.range(0.15, 0.85) * radius;
    return {
      x: x + reach * Math.cos(angle),
      y: y + reach * Math.sin(angle),
      radius: rng.range(0.006, 0.0115),
      tilt: rng.range(-1.5, 1.5),
    };
  });
  return [...scattered, { x, y, radius: 0.018, tilt: -0.4 }];
})();

/**
 * Where everything of the side view sits on a stage, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function sideLayout(state, size) {
  const view = viewTransform(size);
  return {
    source: placed(view, { ...LEFT.source, radius: 0.05 }),
    supernova: placed(view, { ...LEFT.source, radius: SIDE.supernova }),
    earth: placed(view, { ...LEFT.earth, radius: SIDE.earth }),
    cluster: placed(view, LEFT.cluster),
    members: MEMBERS.map((member) => placed(view, member)),
    galaxy: placed(view, LEFT.galaxy),
    zone: placed(view, LEFT.zone),
    paths: PATHS.map(({ id, points }) => ({ id, points: points.map(view.toScreen) })),
    pulses: state.paths.flatMap(({ id, pulse }) =>
      pulse ? [{ id, ...view.toScreen(pulse), radius: SIDE.pulse * view.scale }] : [],
    ),
  };
}

/**
 * Where everything of the telescope view sits on a stage, in logical pixels.
 * @param {State} state
 * @param {Size} size
 */
export function telescopeLayout(state, size) {
  const view = viewTransform(size);
  return {
    clusterLight: placed(view, RIGHT.clusterLight),
    lens: placed(view, RIGHT.lens),
    hosts: RIGHT.hosts.map((host) => placed(view, host)),
    galaxies: RIGHT.galaxies.map((galaxy) => placed(view, galaxy)),
    images: RIGHT.images.flatMap(({ id, x, y }) => {
      const image = state.images.find((i) => i.id === id);
      if (!image?.visible) return [];
      return [{ id, fade: image.fade, ...placed(view, { x, y, radius: IMAGE_RADIUS }) }];
    }),
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {string | CanvasGradient} fill
 */
function disc(ctx, { x, y }, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

/**
 * A soft round light: opaque in the middle, gone at the radius.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {string} rgb Three channels, as "r, g, b".
 * @param {number} strength Opacity in the middle.
 */
function glow(ctx, centre, radius, rgb, strength) {
  const fill = ctx.createRadialGradient(centre.x, centre.y, 0, centre.x, centre.y, radius);
  fill.addColorStop(0, `rgba(${rgb}, ${strength})`);
  fill.addColorStop(0.45, `rgba(${rgb}, ${strength * 0.35})`);
  fill.addColorStop(1, `rgba(${rgb}, 0)`);
  disc(ctx, centre, radius, fill);
}

/**
 * A galaxy seen at a slant: a soft halo and a bright elliptical body.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {number} tilt
 * @param {string} colour
 */
function galaxy(ctx, centre, radius, tilt, colour) {
  glow(ctx, centre, radius * 2.2, '240, 205, 150', 0.45);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(centre.x, centre.y, radius, radius * 0.62, tilt, 0, 2 * Math.PI);
  ctx.fill();
}

/**
 * A four-pointed light, so that a supernova is told by its shape as well as by its colour.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {string} colour
 */
function spark(ctx, centre, radius, colour) {
  const { x, y } = centre;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 2.3 * radius, y);
  ctx.lineTo(x + 2.3 * radius, y);
  ctx.moveTo(x, y - 2.3 * radius);
  ctx.lineTo(x, y + 2.3 * radius);
  ctx.stroke();
  disc(ctx, centre, radius, colour);
}

/**
 * The side view: the host galaxy with the supernova, the cluster, the elliptical galaxy, the
 * Earth, the zone where light is slowed, the five paths and the pulses on them.
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {Star[]} stars
 */
export function drawSideView(ctx, state, size, stars) {
  const layout = sideLayout(state, size);
  const { toScreen } = viewTransform(size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);

  const { zone, cluster, source, supernova, earth } = layout;
  const shade = ctx.createRadialGradient(zone.x, zone.y, 0, zone.x, zone.y, zone.radius);
  shade.addColorStop(0, COLOURS.zoneInner);
  shade.addColorStop(1, COLOURS.zoneOuter);
  disc(ctx, zone, zone.radius, shade);
  ctx.strokeStyle = COLOURS.zoneEdge;
  ctx.lineWidth = 1;
  ctx.setLineDash(ZONE_DASH);
  ctx.beginPath();
  ctx.arc(zone.x, zone.y, zone.radius, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.setLineDash([]);

  glow(ctx, cluster, cluster.radius, '240, 200, 140', 0.55);
  for (const m of layout.members) galaxy(ctx, m, m.radius, m.tilt, COLOURS.clusterGalaxy);
  galaxy(ctx, layout.galaxy, layout.galaxy.radius, -0.5, COLOURS.elliptical);

  ctx.strokeStyle = COLOURS.path;
  ctx.lineWidth = 1.25;
  for (const { points } of layout.paths) {
    ctx.beginPath();
    points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }

  // The galaxy of the supernova: a small spiral behind it.
  glow(ctx, source, source.radius, '130, 170, 235', 0.7);
  hostArcs(ctx, source, source.radius * 0.8, 0.6, 2.6);
  spark(ctx, supernova, supernova.radius * 0.6, COLOURS.supernova);

  disc(ctx, earth, earth.radius, COLOURS.earth);
  const sea = toScreen({ x: LEFT.earth.x - 0.006, y: LEFT.earth.y - 0.005 });
  disc(ctx, sea, earth.radius * 0.35, '#bfe0f7');

  // At the start all five lie on the supernova and are not drawn over it.
  for (const pulse of state.progress > 0 ? layout.pulses : []) {
    glow(ctx, pulse, pulse.radius * 2.4, '155, 229, 255', 0.6);
    disc(ctx, pulse, pulse.radius, COLOURS.pulse);
  }
}

/**
 * Two curved arms around a centre.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Point} centre
 * @param {number} radius
 * @param {number} angle Where the first arm begins.
 * @param {number} sweep How far an arm reaches around.
 */
function hostArcs(ctx, { x, y }, radius, angle, sweep) {
  ctx.strokeStyle = COLOURS.host;
  ctx.lineCap = 'round';
  for (const [turn, reach, width] of /** @type {const} */ ([
    [0, 1, 0.13],
    [Math.PI, 0.78, 0.1],
    [0.5, 0.55, 0.07],
  ])) {
    ctx.lineWidth = Math.max(1, radius * width);
    ctx.beginPath();
    ctx.arc(x, y, radius * reach, angle + turn, angle + turn + sweep);
    ctx.stroke();
  }
}

/**
 * The schematic of the telescope view: the light of the cluster, a few of its galaxies, three
 * images of the host galaxy as arcs, the elliptical lens galaxy and the images of the supernova.
 * @param {CanvasRenderingContext2D} ctx
 * @param {State} state
 * @param {Size} size
 * @param {Star[]} stars
 */
export function drawTelescopeView(ctx, state, size, stars) {
  const layout = telescopeLayout(state, size);
  const { scale } = viewTransform(size);
  ctx.clearRect(0, 0, size.width, size.height);
  drawStars(ctx, stars);

  const { clusterLight, lens } = layout;
  glow(ctx, clusterLight, clusterLight.radius, '235, 190, 120', 0.5);
  for (const g of layout.galaxies) galaxy(ctx, g, g.radius, g.tilt, COLOURS.clusterGalaxy);

  const rng = createRng(SCATTER_SEED + 1);
  for (const host of layout.hosts) {
    const around = host.id === 'cross';
    glow(ctx, host, host.radius, '120, 165, 230', around ? 0.2 : 0.45);
    ctx.globalAlpha = around ? 0.5 : 1;
    // The arms of the host around the cross pass inside and outside the ring of its images.
    hostArcs(ctx, host, host.radius * (around ? 0.95 : 0.75), host.angle, around ? 2.1 : 2.5);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 14; i++) {
      const angle = host.angle + rng.range(0, 2 * Math.PI);
      // Around the cross the knots lie outside the ring in which the images appear.
      const reach = (around ? rng.range(0.78, 0.95) : rng.range(0.45, 0.9)) * host.radius;
      const at = { x: host.x + reach * Math.cos(angle), y: host.y + reach * Math.sin(angle) };
      disc(ctx, at, rng.range(0.0015, 0.0035) * scale, COLOURS.hostKnot);
    }
    if (!around) galaxy(ctx, host, host.radius * 0.16, host.angle, '#e8ddc4');
  }

  galaxy(ctx, lens, lens.radius, -0.7, COLOURS.elliptical);

  for (const image of layout.images) {
    ctx.globalAlpha = image.fade;
    glow(ctx, image, image.radius * 2.6, '255, 236, 150', 0.7);
    spark(ctx, image, image.radius * 0.75, COLOURS.image);
  }
  ctx.globalAlpha = 1;
}
