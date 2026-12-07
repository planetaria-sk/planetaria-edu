import { describe, it, expect } from 'vitest';
import { recorder } from '../_helpers/recorder.js';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import { MARIA } from '../../../site/lib/physics/moon-face.js';
import { drawMoon } from '../../../site/lib/render/moon-scene.js';

const draw = (options) => {
  const { ctx, log } = recorder();
  drawMoon(ctx, { x: 100, y: 80, r: 20, fromSun: 90 * DEGREE, lit: 0, face: 0, ...options });
  return log;
};
const calls = (log, name) => log.filter(([n]) => n === name);

describe('the drawing of a Moon', () => {
  it('turns the lit side to the angle given, the face to its own angle', () => {
    const log = draw({ lit: 0.7, face: -0.3 });
    const rotations = calls(log, 'rotate').map(([, angle]) => angle);
    expect(rotations).toContain(0.7);
    // From the frame of the lit side to the frame of the face.
    expect(rotations.some((a) => Math.abs(a - (-0.3 - 0.7)) < 1e-12)).toBe(true);
  });

  it('draws the terminator as an ellipse as wide as the cosine of the angle from the Sun', () => {
    for (const [degrees, width] of [
      [45, Math.SQRT1_2 * 20],
      [135, Math.SQRT1_2 * 20],
    ]) {
      const log = draw({ fromSun: degrees * DEGREE });
      const ellipses = calls(log, 'ellipse').filter(([, , , rx]) => Math.abs(rx - width) < 1e-9);
      expect(ellipses.length, `${degrees}`).toBeGreaterThan(0);
    }
  });

  it('draws the terminator of a crescent bulging to the lit side, of a gibbous Moon away from it', () => {
    const crescent = calls(draw({ fromSun: 45 * DEGREE }), 'ellipse').find(
      ([, , , rx]) => Math.abs(rx - Math.SQRT1_2 * 20) < 1e-9,
    );
    const gibbous = calls(draw({ fromSun: 135 * DEGREE }), 'ellipse').find(
      ([, , , rx]) => Math.abs(rx - Math.SQRT1_2 * 20) < 1e-9,
    );
    // ellipse(x, y, rx, ry, rotation, from, to, anticlockwise)
    expect(crescent[8]).toBe(true);
    expect(gibbous[8]).toBe(false);
  });

  it('draws all ten seas, once on the lit part and once for the earthshine where asked', () => {
    const lit = draw({});
    expect(calls(lit, 'ellipse').length).toBeGreaterThanOrEqual(MARIA.length);
    const shine = draw({ fromSun: 45 * DEGREE, shine: true });
    const without = draw({ fromSun: 45 * DEGREE });
    expect(calls(shine, 'ellipse').length).toBeGreaterThan(calls(without, 'ellipse').length);
    // A sea is drawn as the sketch has it: at its place on the disc, with its own half axes,
    // scaled by the radius, y downward, not turned.
    const crisium = MARIA.find((m) => m.name === 'Crisium');
    const at = calls(lit, 'ellipse').some(
      ([, x, y, rx, ry, turn]) =>
        Math.abs(x - crisium.x * 20) < 1e-9 &&
        Math.abs(y - crisium.y * 20) < 1e-9 &&
        Math.abs(rx - crisium.rx * 20) < 1e-9 &&
        Math.abs(ry - crisium.ry * 20) < 1e-9 &&
        turn === 0,
    );
    expect(at).toBe(true);
  });

  it('draws a new Moon with nothing lit and a full Moon wholly, and writes no text', () => {
    const none = draw({ fromSun: 0 });
    const full = draw({ fromSun: Math.PI });
    expect(calls(none, 'clip').length).toBeGreaterThan(0);
    expect(calls(full, 'ellipse').some(([, , , rx]) => Math.abs(rx - 20) < 1e-9)).toBe(true);
    for (const log of [none, full]) expect(log.filter(([n]) => /Text/.test(n))).toEqual([]);
  });

  it('draws the quarter with a straight terminator', () => {
    const log = draw({ fromSun: 90 * DEGREE });
    expect(calls(log, 'lineTo').length).toBeGreaterThan(0);
  });

  it('draws in the colours of the day or of the night', () => {
    const day = draw({ night: false }).filter(([n]) => n === 'set fillStyle');
    const night = draw({ night: true }).filter(([n]) => n === 'set fillStyle');
    expect(day).not.toEqual(night);
  });
});
