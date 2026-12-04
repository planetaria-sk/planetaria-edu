import { describe, it, expect } from 'vitest';
import {
  COLOURS,
  drawSideView,
  drawTelescopeView,
  sideLayout,
  telescopeLayout,
  viewTransform,
} from '../../../site/lib/render/refsdal-scene.js';
import { LEFT, PATHS, RIGHT, sceneState } from '../../../site/lib/core/refsdal-scene.js';
import { generateStars } from '../../../site/lib/render/starfield.js';

const SIZE = { width: 600, height: 450 };
const SIZES = [
  SIZE,
  { width: 358, height: 268.5 },
  { width: 800, height: 400 },
  { width: 400, height: 400 },
];
const MOMENTS = [0, 0.2, 0.39, 0.42, 0.47, 0.52, 0.7, 0.89, 1];

/** A canvas context that records every call and every property written to it. */
function recorder() {
  const log = [];
  const gradient = { addColorStop: (...a) => log.push(['addColorStop', ...a]) };
  const ctx = new Proxy(
    {},
    {
      get:
        (_target, name) =>
        (...args) => {
          log.push([String(name), ...args]);
          return String(name).startsWith('create') ? gradient : undefined;
        },
      set: (_target, name, value) => {
        log.push([`set ${String(name)}`, typeof value === 'object' ? 'gradient' : value]);
        return true;
      },
    },
  );
  return { ctx, log };
}

const draw = (view, progress, size = SIZE) => {
  const { ctx, log } = recorder();
  view?.(ctx, sceneState(progress), size, generateStars({ seed: 1, ...size, count: 20 }));
  return log;
};

/** The opacity under which each shape of a colour was filled. */
function filled(log, colour) {
  const style = {};
  const found = [];
  for (const [name, ...args] of log) {
    if (name.startsWith('set ')) style[name.slice(4)] = args[0];
    else if (name === 'fill' && style.fillStyle === colour) found.push(style.globalAlpha);
  }
  return found;
}

const inside = (p, size, margin = 0) =>
  p.x >= margin - 1e-6 &&
  p.y >= margin - 1e-6 &&
  p.x <= size.width - margin + 1e-6 &&
  p.y <= size.height - margin + 1e-6;

describe('refsdal renderer', () => {
  it.each([
    ['side', drawSideView],
    ['telescope', drawTelescopeView],
  ])('the %s view is a pure function of state and size and draws no text', (_name, view) => {
    for (const progress of MOMENTS) {
      const log = draw(view, progress);
      expect(log.length).toBeGreaterThan(50);
      expect(draw(view, progress)).toEqual(log);
      expect(log.filter(([name]) => /fillText|strokeText/.test(name))).toEqual([]);
    }
  });

  it('draws one pulse for every light still under way, none before the start', () => {
    for (const progress of MOMENTS) {
      const under =
        progress === 0 ? 0 : sceneState(progress).paths.filter((p) => !p.arrived).length;
      expect(filled(draw(drawSideView, progress), COLOURS.pulse)).toHaveLength(under);
    }
  });

  it('draws exactly the visible images, each at its fade', () => {
    for (const progress of [...MOMENTS, PATHS[2]?.arrival ?? 0]) {
      const fades = sceneState(progress)
        .images.filter((i) => i.visible)
        .map((i) => i.fade);
      expect(filled(draw(drawTelescopeView, progress), COLOURS.image)).toEqual(fades);
    }
  });

  it('shows the zone where light is slowed, with its edge', () => {
    const { zone } = sideLayout(sceneState(0), SIZE);
    const log = draw(drawSideView, 0);
    const circles = log.filter(
      ([name, x, y, r]) => name === 'arc' && x === zone.x && y === zone.y && r === zone.radius,
    );
    expect(circles.length).toBeGreaterThanOrEqual(2);
    expect(log.some(([name, dash]) => name === 'setLineDash' && dash.length > 0)).toBe(true);
  });

  it.each(SIZES)('keeps both views whole in a stage of $width by $height', (size) => {
    const { scale, toScreen } = viewTransform(size);
    expect(scale).toBeCloseTo(Math.min(size.width, size.height / 0.75), 9);
    expect(inside(toScreen({ x: 0, y: 0 }), size)).toBe(true);
    expect(inside(toScreen({ x: 1, y: 0.75 }), size)).toBe(true);
    const side = sideLayout(sceneState(0.3), size);
    expect(side.paths.flatMap((p) => p.points).every((p) => inside(p, size))).toBe(true);
    for (const body of [side.source, side.earth, side.galaxy, side.cluster]) {
      expect(inside(body, size, body.radius)).toBe(true);
    }
    expect(inside(side.zone, size, side.zone.radius)).toBe(true);
    expect(side.pulses).toHaveLength(5);
    const telescope = telescopeLayout(sceneState(1), size);
    expect(telescope.images).toHaveLength(RIGHT.images.length);
    for (const body of [telescope.lens, ...telescope.images, ...telescope.hosts]) {
      expect(inside(body, size, body.radius)).toBe(true);
    }
  });

  it('says where the galaxies of the cluster are, the same ones it draws', () => {
    const side = sideLayout(sceneState(0), SIZE);
    expect(side.members).toHaveLength(12);
    for (const member of side.members) {
      const away = Math.hypot(member.x - side.cluster.x, member.y - side.cluster.y);
      expect(away + member.radius).toBeLessThanOrEqual(side.cluster.radius);
    }
    const drawn = draw(drawSideView, 0)
      .filter(([name]) => name === 'ellipse')
      .map(([, x, y]) => `${x} ${y}`);
    for (const member of side.members) expect(drawn).toContain(`${member.x} ${member.y}`);
    expect(sideLayout(sceneState(1), SIZE).members).toEqual(side.members);
  });

  it('draws the light of the cluster and three images of the host galaxy as arcs', () => {
    const log = draw(drawTelescopeView, 0);
    const { clusterLight, hosts } = telescopeLayout(sceneState(0), SIZE);
    const lights = log
      .filter(([name]) => name === 'createRadialGradient')
      .map((call) => call.slice(4).join(' '));
    for (const { x, y, radius } of [clusterLight, ...hosts]) {
      expect(lights).toContain(`${x} ${y} ${radius}`);
    }
    for (const host of hosts) {
      const arms = log.filter(
        ([name, x, y, r]) => name === 'arc' && x === host.x && y === host.y && r <= host.radius,
      );
      expect(arms.length, host.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('places things where the scene has them', () => {
    const { toScreen } = viewTransform(SIZE);
    const side = sideLayout(sceneState(0.3), SIZE);
    expect(side.earth).toMatchObject(toScreen(LEFT.earth));
    expect(side.source).toMatchObject(toScreen(LEFT.source));
    expect(side.pulses[0]).toMatchObject(toScreen(sceneState(0.3).paths[0].pulse));
    expect(telescopeLayout(sceneState(0), SIZE).images).toEqual([]);
  });
});
