# Lambert's problem and two-body propagation

Modules: `site/lib/physics/lambert.js`, `two-body.js`. Used by SIM-002 through
`launch-windows.js` (see `launch-windows.md`). All sources on this page were opened on
2026-12-03.

## Equations

- Lambert's problem: given two heliocentric positions r1, r2 and a flight time dt, find the
  velocities of the two-body orbit around the Sun that joins them.
- Universal-variable formulation after Bate, Mueller and White. With transfer angle theta,
  `A = sqrt(2 r1 r2) cos(theta / 2)`, the Stumpff functions C(z), S(z) and
  `y(z) = r1 + r2 + A (z S - 1) / sqrt(C)`, the flight time is
  `t(z) = ((y / C)^1.5 S + A sqrt(y)) / sqrt(mu)`. z is found by bisection. Then
  `f = 1 - y / r1`, `g = A sqrt(y / mu)`, `gDot = 1 - y / r2`, `v1 = (r2 - f r1) / g`,
  `v2 = (gDot r2 - r1) / g`.
- The half-angle form of A is used because the form with `1 - cos(theta)` loses all accuracy
  within about 0.00001 deg of a half turn. theta comes from `atan2` of the cross and dot
  products.
- Prograde: theta is measured counterclockwise seen from the north ecliptic pole.
- Propagation (`two-body.js`): semi-major axis from the energy, eccentric anomaly of the start,
  Kepler's equation for the later time (`kepler.js`), then the f and g functions in the
  difference of eccentric anomalies.
- Gravitational parameter of the Sun: 1.32712440041279419e20 m^3/s^2 (DE440).

## Assumptions

- Two bodies: the Sun and a massless ship. No planetary gravity, no other forces.
- Departure and arrival are instantaneous changes of velocity.

## Validity

- Prograde transfers of less than one revolution.
- Propagation: bound (elliptic) orbits only; an unbound state is refused.
- Geometry with `abs(sin theta) < 1e-8` is refused, with or without a plane change: at 0 and
  180 deg the two positions do not fix a plane, and next to them the answer is dominated by
  rounding. Nothing is returned for it.
- A flight time that cannot be reproduced to 1e-8 of itself is refused.

## Limitations

- Near a half turn with a plane change the transfer plane tilts steeply. That is the true
  two-body answer, and such a transfer is expensive; the search of `launch-windows.js` avoids
  it by its cost.
- No multi-revolution transfers.

## References

- R. A. Braeunig, "Rocket and Space Technology", Orbital Mechanics, worked problems 5.3 and
  5.4, http://www.braeunig.us/space/problem.htm, opened 2026-12-03. This is an online
  reference, not a textbook.
- R. R. Bate, D. D. Mueller, J. E. White, "Fundamentals of Astrodynamics", the formulation's
  origin. **The book itself was not opened**; the formulation was read in the two sources below.
- D. de la Torre Sangra and E. Fantino, review of Lambert solvers,
  https://arxiv.org/pdf/2104.05283
- Stumpff functions and universal variables,
  https://orbital-mechanics.space/time-since-periapsis-and-keplers-equation/universal-variables/
- JPL Solar System Dynamics, Astrodynamic Parameters, https://ssd.jpl.nasa.gov/astro_par.html

## Validation

| Quantity | Reference | Model | Tolerance | Test |
|---|---|---|---|---|
| Worked example, departure velocity, m/s | (28996.2, 15232.7, 1289.2) | (28996.23, 15232.68, 1289.17) | 0.5 | `lambert.test.js` |
| Worked example, arrival velocity, m/s | (-21147.0, 3994.5, -663.3) | (-21147.05, 3994.41, -663.33) | 0.5 | `lambert.test.js` |
| Worked example, transfer angle, deg | 149.770967 | 149.770970 | 0.00005 | `lambert.test.js` |
| Printed departure state propagated 207 d, distance from printed arrival | 0 | 1 687 km | 3 000 km | `two-body.test.js` |
| Lambert departure state propagated, distance from the target | 0 | at most 0.25 m (all 1 983 window departures) | 100 m | `two-body.test.js`, `launch-windows.test.js` |
| Energy and angular momentum equal at both ends | exact | agree | 1e-9 relative | `lambert.test.js` |

The tolerance of the worked example was **fixed after the prototype results had been seen**;
the 3 000 km of the propagation was fixed at STOP 1, before that check had been run. The worked example is printed to 0.1 m/s from rounded intermediates.
The independent minimum departure energies of two NASA handbooks (see `launch-windows.md`) are
a stronger check of this solver than the worked example.

## Slovak terminology

| English | Slovak |
|---|---|
| transfer orbit | dráha letu |
| ship | loď |

Draft, subject to the owner's copy pass.
