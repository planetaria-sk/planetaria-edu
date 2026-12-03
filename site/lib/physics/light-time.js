/**
 * Light travel time between moving bodies: a straight line at c, from where the sender was to
 * where the receiver will be. See docs/models/light-time.md.
 */

import { SPEED_OF_LIGHT } from './constants.js';
import { positionAt } from './planets.js';

const MAX_ITERATIONS = 20;
const CONVERGED = 1e-9; // s; each iteration gains about four digits (planet speed over c)

/** @param {number} metres @returns {number} Time light needs for a fixed distance, s. */
export function analyticDelay(metres) {
  return metres / SPEED_OF_LIGHT;
}

/** @typedef {(time: number) => number[]} Trajectory Heliocentric position at a time, m. */

/**
 * Solves |r_receiver(t1) - r_sender(t0)| = c (t1 - t0) for a signal sent at t0, between any two
 * moving ends.
 * @param {{ from: Trajectory, to: Trajectory, departure: number }} signal
 */
export function lightTimeBetween({ from, to, departure }) {
  const sendPosition = from(departure);
  let duration = 0;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const receiver = to(departure + duration);
    const next = analyticDelay(Math.hypot(...receiver.map((x, k) => x - sendPosition[k])));
    const change = Math.abs(next - duration);
    duration = next;
    if (change < CONVERGED) break;
  }
  const arrival = departure + duration;
  return { departure, arrival, duration, sendPosition, receivePosition: to(arrival) };
}

/**
 * The same between two planets.
 * @param {{ from: import('./planets.js').Planet, to: import('./planets.js').Planet,
 *   departure: number }} signal
 */
export function lightTime({ from, to, departure }) {
  return lightTimeBetween({
    from: (time) => positionAt(from, time),
    to: (time) => positionAt(to, time),
    departure,
  });
}

/**
 * A signal from Earth and the reply Mars sends at the moment it arrives.
 * @param {number} departure
 */
export function roundTrip(departure) {
  const outbound = lightTime({ from: 'earth', to: 'mars', departure });
  const reply = lightTime({ from: 'mars', to: 'earth', departure: outbound.arrival });
  return { outbound, reply, total: outbound.duration + reply.duration };
}
