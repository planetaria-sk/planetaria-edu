// Independent helpers for the physics and state tests. Calendar arithmetic here uses the
// platform's Date with explicit arguments, so it does not share code with the model under test.

export const DAY = 86400;
export const AU = 149597870700;

/** Seconds from J2000.0 (2000-01-01 12:00) to 00:00 of a calendar date, plus extra hours. */
export function at(year, month, day, hours = 0) {
  return (Date.UTC(year, month - 1, day, hours) - Date.UTC(2000, 0, 1, 12)) / 1000;
}

export const norm = (v) => Math.hypot(...v);
export const sub = (a, b) => a.map((x, i) => x - b[i]);
