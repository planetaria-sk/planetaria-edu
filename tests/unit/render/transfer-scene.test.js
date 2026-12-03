import { describe, it, expect } from 'vitest';
import {
  createProjection,
  sceneLayout,
  drawScene,
} from '../../../site/lib/render/transfer-scene.js';
import { computeState, planFlight } from '../../../site/lib/core/transfer-state.js';
import { LAUNCH_WINDOWS } from '../../../site/lib/physics/launch-window-table.js';
import { generateStars } from '../../../site/lib/render/starfield.js';
import { AU, DAY, at } from '../_helpers/orbit.js';

const DEFAULT = at(2026, 6, 1);
const INSIDE = at(2026, 10, 31);
const SIZE = { width: 600, height: 600 };

const flightState = (after) => {
  const flight = planFlight(INSIDE);
  return computeState({ time: INSIDE + after, flight });
};

/** A canvas context that records every call and every property written to it. */
function recorder() {
  const log = [];
  const ctx = new Proxy(
    {},
    {
      get: (_target, name) =>
        name === 'createRadialGradient'
          ? (...args) => {
              log.push([name, ...args]);
              return { addColorStop: (...a) => log.push(['addColorStop', ...a]) };
            }
          : (...args) => log.push([name, ...args]),
      set: (_target, name, value) => {
        log.push([`set ${String(name)}`, typeof value === 'object' ? 'gradient' : value]);
        return true;
      },
    },
  );
  return { ctx, log };
}

const draw = (state) => {
  const { ctx, log } = recorder();
  drawScene(ctx, state, SIZE, generateStars({ seed: 1, ...SIZE, count: 20 }));
  return log;
};

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** Every shape the log paints: how it was painted, in which colour and dashes, along what. */
function shapes(log) {
  const found = [];
  const style = {};
  let dash = '';
  let path = [];
  for (const [name, ...args] of log) {
    if (name.startsWith('set ')) style[name.slice(4)] = args[0];
    else if (name === 'setLineDash') dash = args[0].join(',');
    else if (name === 'beginPath') path = [];
    else if (['moveTo', 'lineTo', 'arc'].includes(name)) path.push([name, ...args]);
    else if (name === 'fill') found.push({ how: 'fill', colour: style.fillStyle, path });
    else if (name === 'stroke')
      found.push({ how: 'stroke', colour: style.strokeStyle, dash, path });
  }
  return found;
}

/** The stroked line that runs through exactly these points. */
const along = (painted, points) =>
  painted.filter(
    (s) =>
      s.how === 'stroke' &&
      s.path.length === points.length &&
      s.path.every(([, x, y], i) => x === points[i].x && y === points[i].y),
  );

/** Distance from a point to a closed or open line of points. */
function toLine(p, points) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.min(
      1,
      Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)),
    );
    best = Math.min(best, distance(p, { x: a.x + t * dx, y: a.y + t * dy }));
  }
  return best;
}

describe('transfer scene: projection', () => {
  it('top view, Sun in the centre, half the stage at 1.8 au', () => {
    const p = createProjection(SIZE);
    expect(p.toScreen([0, 0, 0])).toEqual({ x: 300, y: 300 });
    expect(p.toScreen([1.8 * AU, 0, 0]).x).toBeCloseTo(600, 9);
    expect(p.toScreen([0, 1.8 * AU, AU]).y).toBeCloseTo(0, 9);
  });
});

describe('transfer scene: layout', () => {
  it('without a flight there is no ship, transfer orbit or Earth to ship line', () => {
    const l = sceneLayout(computeState({ time: DEFAULT }), SIZE);
    expect(l.orbits.earth.length).toBeGreaterThan(300);
    expect([l.ship, l.transfer, l.link]).toEqual([null, null, null]);
  });

  it('the ship lies on the drawn ellipse, at the end of the flown arc', () => {
    const l = sceneLayout(flightState(120 * DAY), SIZE);
    expect(toLine(l.ship, l.transfer.ellipse)).toBeLessThan(0.5);
    expect(distance(l.ship, l.transfer.flown.at(-1))).toBeLessThan(1e-6);
    expect(distance(l.transfer.flown[0], l.transfer.ellipse[0])).toBeLessThan(1e-6);
    expect(l.transfer.flown.length).toBeGreaterThan(10);
  });

  it('the ship is on Mars at arrival', () => {
    const flight = planFlight(INSIDE);
    const l = sceneLayout(computeState({ time: flight.arrival, flight }), SIZE);
    expect(distance(l.ship, l.mars)).toBeLessThan(1e-3);
  });

  it('the Earth to ship line joins the two drawn positions of this instant', () => {
    for (const after of [30 * DAY, 200 * DAY]) {
      const l = sceneLayout(flightState(after), SIZE);
      expect(l.link.from).toEqual({ x: l.earth.x, y: l.earth.y });
      expect(l.link.to).toEqual({ x: l.ship.x, y: l.ship.y });
      expect(l.link.state).toBe('clear');
    }
  });

  it('keeps both orbits and every transfer ellipse inside the stage', () => {
    expect(LAUNCH_WINDOWS).toHaveLength(23);
    for (const { opens, closes } of LAUNCH_WINDOWS) {
      for (const departure of [opens, closes]) {
        const flight = planFlight(departure);
        const l = sceneLayout(computeState({ time: departure, flight }), {
          width: 358,
          height: 358,
        });
        const all = [...l.orbits.earth, ...l.orbits.mars, ...l.transfer.ellipse];
        for (const q of all) {
          expect(Math.min(q.x, q.y)).toBeGreaterThan(2);
          expect(Math.max(q.x, q.y)).toBeLessThan(356);
        }
      }
    }
  });
});

describe('transfer scene: drawing', () => {
  it('same state, same calls', () => {
    const state = flightState(100 * DAY);
    const log = draw(state);
    expect(log.length).toBeGreaterThan(300);
    expect(draw(state)).toEqual(log);
  });

  it('never writes text', () => {
    const log = draw(flightState(100 * DAY));
    expect(log.length).toBeGreaterThan(300);
    expect(log.filter(([name]) => /Text|font/.test(name))).toEqual([]);
  });

  it('draws the transfer orbit dashed, the Earth to ship line dotted differently', () => {
    const dashes = (log) => log.filter(([n]) => n === 'setLineDash').map(([, d]) => d.join(','));
    const flying = dashes(draw(flightState(100 * DAY)));
    expect(new Set(flying.filter((d) => d !== '')).size).toBe(2);
    expect(dashes(draw(computeState({ time: DEFAULT }))).filter((d) => d !== '')).toEqual([]);
  });

  it('draws a disrupted or blocked line differently (constructed state)', () => {
    const state = flightState(100 * DAY);
    const styles = ['clear', 'disrupted', 'blocked'].map((link) =>
      JSON.stringify(draw({ ...state, link })),
    );
    expect(new Set(styles).size).toBe(3);
  });

  it.each([0, 100, 250])('paints the planets and the ship where they are, day %i', (day) => {
    const state = flightState(day * DAY);
    const { earth, mars, ship } = sceneLayout(state, SIZE);
    const painted = shapes(draw(state));
    for (const [body, colour] of [
      [earth, '#69b4ee'],
      [mars, '#e28d65'],
    ]) {
      const disc = painted.filter(
        (s) => s.how === 'fill' && s.colour === colour && s.path[0]?.[0] === 'arc',
      );
      expect(
        disc.map((s) => s.path[0].slice(1, 4)),
        colour,
      ).toEqual([[body.x, body.y, body.radius]]);
    }
    const diamond = painted.filter((s) => s.how === 'fill' && s.colour === '#f4f1ff');
    expect(diamond).toHaveLength(1);
    expect(diamond[0].path.map(([, x, y]) => [x, y])).toEqual([
      [ship.x, ship.y - ship.radius * 1.3],
      [ship.x + ship.radius, ship.y],
      [ship.x, ship.y + ship.radius * 1.3],
      [ship.x - ship.radius, ship.y],
    ]);
  });

  it('paints the flown arc solid, up to the ship, over the dashed transfer orbit', () => {
    const state = flightState(150 * DAY);
    const { transfer } = sceneLayout(state, SIZE);
    const painted = shapes(draw(state));
    const [flown, ...more] = along(painted, transfer.flown);
    expect(more).toEqual([]);
    expect(flown).toMatchObject({ colour: '#cec4ff', dash: '' });
    const [ellipse] = along(painted, transfer.ellipse);
    expect(ellipse.dash).toBe('7,6');
    expect(painted.indexOf(flown)).toBeGreaterThan(painted.indexOf(ellipse));
  });

  // Visual standard 8: never colour alone.
  it('tells the three states of the Earth to ship line apart by their dashes too', () => {
    const state = flightState(100 * DAY);
    const dashes = ['clear', 'disrupted', 'blocked'].map((link) => {
      const flying = { ...state, link };
      const { link: line } = sceneLayout(flying, SIZE);
      const [painted] = along(shapes(draw(flying)), [line.from, line.to]);
      return painted.dash;
    });
    expect(new Set(dashes).size).toBe(3);
    for (const dash of dashes) expect(['', '7,6']).not.toContain(dash);
  });

  it('leaves nothing of a finished flight behind', () => {
    const flight = planFlight(INSIDE);
    const after = computeState({ time: flight.arrival + DAY, flight });
    expect(draw(after)).toEqual(draw(computeState({ time: flight.arrival + DAY })));
    expect(draw(after).length).toBeGreaterThan(300);
  });
});
