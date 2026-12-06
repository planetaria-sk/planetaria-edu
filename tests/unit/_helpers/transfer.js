// Independent helpers for the transfer tests.
import { lambert } from '../../../site/lib/physics/lambert.js';
import { positionAt } from '../../../site/lib/physics/planets.js';
import { DAY, norm, sub } from './orbit.js';

/** Sun's gravitational parameter, m^3/s^2: JPL SSD, https://ssd.jpl.nasa.gov/astro_par.html */
export const GM = Number('1.32712440041279419e20');

export const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const energy = (r, v, mu = GM) => dot(v, v) / 2 - mu / norm(r);

/** Planet velocity by a central difference of the position model, independent of the module. */
export function velocityOf(planet, time, half = 30) {
  const before = positionAt(planet, time - half);
  return sub(positionAt(planet, time + half), before).map((x) => x / (2 * half));
}

/** Departure and arrival excess speeds (m/s) of the transfer between two instants. */
export function excess(departure, duration) {
  const arrival = departure + duration;
  const r = lambert({
    from: positionAt('earth', departure),
    to: positionAt('mars', arrival),
    duration,
    mu: GM,
  });
  const out = norm(sub(r.departureVelocity, velocityOf('earth', departure)));
  const into = norm(sub(r.arrivalVelocity, velocityOf('mars', arrival)));
  return { departure: out, arrival: into, cost: out + into, c3: out * out };
}

/** Mars at an arrival: its position and its velocity by the central difference, kept once. */
const marsAt = new Map();
function marsOn(arrival) {
  let state = marsAt.get(arrival);
  if (!state) {
    state = { position: positionAt('mars', arrival), velocity: velocityOf('mars', arrival) };
    marsAt.set(arrival, state);
  }
  return state;
}

/**
 * The cheapest cost of a departure by a plain scan of whole-day flight times, 100 to 450 d. The
 * Earth is taken once for the departure, and Mars once for each arrival (the departures of a
 * sweep share most of them); the arithmetic is that of `excess`, value for value.
 */
export function bruteBestCost(departure, lastArrival) {
  const from = positionAt('earth', departure);
  const earth = velocityOf('earth', departure);
  let best = Infinity;
  for (let days = 100; days <= 450 && departure + days * DAY <= lastArrival; days++) {
    const duration = days * DAY;
    const mars = marsOn(departure + duration);
    const r = lambert({ from, to: mars.position, duration, mu: GM });
    const cost =
      norm(sub(r.departureVelocity, earth)) + norm(sub(r.arrivalVelocity, mars.velocity));
    if (cost < best) best = cost;
  }
  return best;
}
