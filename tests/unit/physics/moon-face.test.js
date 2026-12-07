import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import {
  MARIA,
  SYNODIC_MONTH_DAYS,
  moonAgeDays,
  phaseNameIndex,
  seaIsLit,
  terminatorWidth,
} from '../../../site/lib/physics/moon-face.js';

const named = (name) => MARIA.find((m) => m.name === name);

describe('the ten seas of the Moon, the schematic set of the approved sketch', () => {
  it('has the ten seas of the requirement, with the ellipses of the sketch (x, y, rx, ry, y downward)', () => {
    expect(MARIA.map((m) => [m.name, m.x, m.y, m.rx, m.ry])).toEqual([
      ['Imbrium', -0.22, -0.4, 0.3, 0.24],
      ['Procellarum', -0.56, -0.02, 0.24, 0.42],
      ['Serenitatis', 0.22, -0.32, 0.17, 0.16],
      ['Tranquillitatis', 0.34, -0.06, 0.19, 0.16],
      ['Crisium', 0.62, -0.24, 0.1, 0.13],
      ['Fecunditatis', 0.56, 0.12, 0.11, 0.16],
      ['Nectaris', 0.36, 0.26, 0.08, 0.08],
      ['Nubium', -0.12, 0.36, 0.17, 0.13],
      ['Humorum', -0.44, 0.38, 0.1, 0.1],
      ['Frigoris', 0, -0.72, 0.4, 0.07],
    ]);
  });

  it('puts them on the disc as seen from the northern hemisphere: north up, Crisium on the right', () => {
    expect(named('Imbrium').x).toBeLessThan(0);
    expect(named('Imbrium').y).toBeLessThan(-0.3);
    expect(named('Crisium').x).toBeGreaterThan(0.4);
    expect(named('Humorum').y).toBeGreaterThan(0);
    expect(named('Frigoris').y).toBeLessThan(named('Imbrium').y);
  });

  it('has the centre of every sea on the unit disc', () => {
    // The drawing clips the seas to the disc and the lit part, so a sea may reach the limb.
    for (const sea of MARIA) expect(Math.hypot(sea.x, sea.y), sea.name).toBeLessThan(0.8);
  });
});

describe('the age and the phase of the Moon', () => {
  it('takes the synodic month of the NASA Moon fact sheet, 29.53 days', () => {
    expect(SYNODIC_MONTH_DAYS).toBe(29.53);
  });

  it('is the fraction of the month for the angle from the Sun', () => {
    expect(moonAgeDays(0)).toBe(0);
    expect(moonAgeDays(90 * DEGREE)).toBeCloseTo(29.53 / 4, 12);
    expect(moonAgeDays(180 * DEGREE)).toBeCloseTo(29.53 / 2, 12);
    expect(moonAgeDays(360 * DEGREE)).toBeCloseTo(29.53, 12);
    // Rounded to whole days, as the page shows them: 0, 4, 7, 11 and 15.
    expect([0, 45, 90, 135, 180].map((a) => Math.round(moonAgeDays(a * DEGREE)))).toEqual([
      0, 4, 7, 11, 15,
    ]);
  });

  it('names the five phases of the waxing Moon by the angle from the Sun', () => {
    expect([0, 45, 90, 135, 180].map((a) => phaseNameIndex(a * DEGREE))).toEqual([0, 1, 2, 3, 4]);
    expect(() => phaseNameIndex(50 * DEGREE)).toThrow(RangeError);
  });

  it('has the terminator as an ellipse as wide as the cosine of the angle from the Sun', () => {
    expect(terminatorWidth(0)).toBeCloseTo(1, 12);
    expect(terminatorWidth(45 * DEGREE)).toBeCloseTo(Math.SQRT1_2, 12);
    expect(terminatorWidth(90 * DEGREE)).toBeCloseTo(0, 12);
    expect(terminatorWidth(135 * DEGREE)).toBeCloseTo(-Math.SQRT1_2, 12);
    expect(terminatorWidth(180 * DEGREE)).toBeCloseTo(-1, 12);
  });
});

describe('whether a sea lies in the lit part of the drawn Moon', () => {
  const sea = (name) => MARIA.find((m) => m.name === name);
  const standing = { lit: 0, face: 0 };

  it('has Mare Crisium lit on every waxing Moon, with the lit side to the right', () => {
    for (const degrees of [45, 90, 135, 180]) {
      expect(seaIsLit(sea('Crisium'), { ...standing, fromSun: degrees * DEGREE }), degrees).toBe(
        true,
      );
    }
  });

  it('has Oceanus Procellarum in the dark at 45 and 90 degrees (the terminator lies beyond it), reached by the light at 135 at its eastern edge, and lit at the full', () => {
    expect(seaIsLit(sea('Procellarum'), { ...standing, fromSun: 45 * DEGREE })).toBe(false);
    expect(seaIsLit(sea('Procellarum'), { ...standing, fromSun: 90 * DEGREE })).toBe(false);
    // The schematic Procellarum reaches x = -0.32; the terminator of the gibbous Moon stands at -0.71.
    expect(seaIsLit(sea('Procellarum'), { ...standing, fromSun: 135 * DEGREE })).toBe(true);
    expect(seaIsLit(sea('Procellarum'), { ...standing, fromSun: 180 * DEGREE })).toBe(true);
  });

  it('turns with the lit side: the face turned the same way keeps the same seas lit', () => {
    const turned = { lit: 2.1, face: 2.1 };
    expect(seaIsLit(sea('Crisium'), { ...turned, fromSun: 90 * DEGREE })).toBe(true);
    expect(seaIsLit(sea('Procellarum'), { ...turned, fromSun: 90 * DEGREE })).toBe(false);
    // A face turned half a turn from the lit side puts the seas on the wrong side.
    expect(seaIsLit(sea('Crisium'), { lit: 2.1, face: 2.1 + Math.PI, fromSun: 90 * DEGREE })).toBe(
      false,
    );
  });
});
