import { describe, it, expect } from 'vitest';
import { DEGREE } from '../../../site/lib/physics/angles.js';
import { equatorialGrid, horizonGrid } from '../../../site/lib/physics/sky-grid.js';
import { greenwichSiderealTime } from '../../../site/lib/physics/sky-position.js';

const SOUTH = Math.PI;
const LATITUDE = 48.7 * DEGREE;
const LONGITUDE = 19.5 * DEGREE;
// 15 March 2027, 16:40 universal time, seconds from J2000.
const TIME = (27 * 365 + 7 + 31 + 28 + 14 - 0.5 + 16 / 24 + 40 / 1440) * 86400;
const inFront = (p) => Math.cos(p.azimuth - SOUTH) >= -1e-12;

describe('the grid of the horizon, on the half of the sky in front of the observer', () => {
  const grid = horizonGrid(SOUTH);

  it('has circles of equal altitude every 15 degrees up to 75, each from the east to the west', () => {
    expect(grid.altitudes.map((c) => Math.round(c.altitude / DEGREE))).toEqual([
      15, 30, 45, 60, 75,
    ]);
    for (const circle of grid.altitudes) {
      for (const p of circle.points) expect(p.altitude).toBe(circle.altitude);
      expect(circle.points[0].azimuth).toBeCloseTo(90 * DEGREE, 12);
      expect(circle.points.at(-1).azimuth).toBeCloseTo(270 * DEGREE, 12);
      expect(circle.points.every(inFront)).toBe(true);
    }
  });

  it('has lines of equal azimuth every 30 degrees from the east to the west, up to the zenith', () => {
    expect(grid.azimuths.map((l) => Math.round(l.azimuth / DEGREE))).toEqual([
      90, 120, 150, 180, 210, 240, 270,
    ]);
    for (const line of grid.azimuths) {
      for (const p of line.points) expect(p.azimuth).toBe(line.azimuth);
      expect(line.points[0].altitude).toBe(0);
      expect(line.points.at(-1).altitude).toBeCloseTo(Math.PI / 2, 12);
    }
  });

  it('turns with the direction faced', () => {
    const north = horizonGrid(0);
    expect(north.azimuths.map((l) => (Math.round(l.azimuth / DEGREE) + 360) % 360)).toEqual([
      270, 300, 330, 0, 30, 60, 90,
    ]);
  });
});

describe('the grid of right ascension and declination, on the sky of a place and time', () => {
  const lines = equatorialGrid({
    latitude: LATITUDE,
    longitude: LONGITUDE,
    time: TIME,
    facing: SOUTH,
  });
  const lst = greenwichSiderealTime(TIME) + LONGITUDE;

  // Independent: the declination and the hour angle of a direction from its altitude and azimuth.
  const declinationOf = ({ azimuth, altitude }) =>
    Math.asin(
      Math.sin(LATITUDE) * Math.sin(altitude) +
        Math.cos(LATITUDE) * Math.cos(altitude) * Math.cos(azimuth),
    );
  const hourAngleOf = (p) => {
    const dec = declinationOf(p);
    const sin = (-Math.sin(p.azimuth) * Math.cos(p.altitude)) / Math.cos(dec);
    const cos =
      (Math.sin(p.altitude) - Math.sin(LATITUDE) * Math.sin(dec)) /
      (Math.cos(LATITUDE) * Math.cos(dec));
    return Math.atan2(sin, cos);
  };
  const wrapped = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

  it('keeps only what is above the horizon and in front of the observer', () => {
    expect(lines.length).toBeGreaterThan(10);
    for (const line of lines) {
      for (const p of line.points) {
        expect(p.altitude).toBeGreaterThanOrEqual(-1e-12);
        expect(inFront(p)).toBe(true);
      }
    }
  });

  it('has circles of equal declination every 15 degrees, each point at its declination', () => {
    const circles = lines.filter((l) => l.kind === 'dec');
    const values = [...new Set(circles.map((l) => Math.round(l.value / DEGREE)))];
    expect(values.every((v) => v % 15 === 0)).toBe(true);
    // Those that reach the front half of the sky of this latitude: the circle of declination -45
    // never rises (its highest point stands 90 - 48.7 - 45 = -3.7 degrees), and those of 60 and
    // more lie too near the pole, behind the observer.
    for (const wanted of [-30, -15, 0, 15, 30, 45]) expect(values).toContain(wanted);
    for (const absent of [-45, -60, 60, 75]) expect(values).not.toContain(absent);
    for (const line of circles) {
      for (const p of line.points) expect(declinationOf(p)).toBeCloseTo(line.value, 9);
    }
  });

  it('has lines of equal right ascension every 2 hours, each point at its right ascension', () => {
    const meridians = lines.filter((l) => l.kind === 'ra');
    const values = new Set(meridians.map((l) => Math.round(l.value / DEGREE)));
    expect(values.size).toBeGreaterThan(5);
    expect([...values].every((v) => v % 30 === 0)).toBe(true);
    for (const line of meridians) {
      for (const p of line.points) {
        expect(Math.abs(wrapped(lst - hourAngleOf(p) - line.value))).toBeLessThan(1e-9);
      }
    }
  });

  it('has the celestial equator culminate in the south as high as the colatitude', () => {
    const equator = lines.filter((l) => l.kind === 'dec' && l.value === 0);
    const top = equator.flatMap((l) => l.points).filter((p) => Math.abs(p.azimuth - SOUTH) < 0.06);
    expect(top.length).toBeGreaterThan(0);
    expect(Math.max(...top.map((p) => p.altitude)) / DEGREE).toBeCloseTo(90 - 48.7, 1);
  });

  it('breaks a line where it leaves the picture, into runs with no gap inside', () => {
    for (const line of lines) {
      for (let i = 1; i < line.points.length; i++) {
        const [a, b] = [line.points[i - 1], line.points[i]];
        const gap = Math.hypot(
          (a.azimuth - b.azimuth) * Math.cos((a.altitude + b.altitude) / 2),
          a.altitude - b.altitude,
        );
        expect(gap).toBeLessThan(6 * DEGREE);
      }
    }
  });
});
