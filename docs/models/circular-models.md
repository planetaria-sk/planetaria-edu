# Idealised circular models: the Sun in the middle, or the Earth

Code: `site/lib/physics/circular-models.js`, `site/lib/physics/circular-retrograde.js` (Mars),
`site/lib/physics/venus-phase.js` (Venus). Used by SIM-009. The constants are in
`site/lib/physics/constants.js`.

## Equations

Positions lie in one plane. A body on a circle of radius `a` and period `P` stands at the angle
`theta = 2 pi t / P + phase`, counterclockwise.

**The Sun in the middle.** The Earth `E` and Mars `M` move on circles about the Sun, both with
the phase 0, so that `t = 0` is an opposition.

**The Earth in the middle.** The Sun moves on a circle of radius `a_E` and stands opposite to the
heliocentric place of the Earth. The centre of the epicycle moves on the deferent, of radius
`a_M`, with the period of Mars. Mars moves on the epicycle, of radius `a_E`, with the period of
the Earth; the radius of the epicycle stays parallel to the line from the Earth to the Sun. The
sum equals `M - E`, so that the direction and the distance of Mars are those of the other model.
The code builds this construction from its own angles, so that a test can find the two apart.

**Synodic period.** `1 / |1/P_a - 1/P_b|`.

**Stationary points.** With `n` and `N` the angular rates of Mars and of the Earth, `a` and `A`
the radii, and `D` the angle between the two planets seen from the Sun, the rate of change of the
direction from the Earth to Mars is zero where

`cos D = (a^2 n + A^2 N) / (a A (n + N))`.

The stationary points lie `D / (2 pi)` synodic periods before and after the opposition. This is
the derivative of the direction of `M - E` set to zero; the tests check it against a numerical
rate of change.

**Venus, the Sun in the middle.** The Earth starts with the phase 0, Venus with the phase `pi`,
so that `t = 0` is a superior conjunction.

**Venus, Ptolemy's arrangement.** With `R = a_E` the radius of the Sun's circle and `s` the unit
vector from the Earth to the Sun, the centre of the epicycle stands at `D s`; Venus goes round it
on a circle of radius `D a_V / a_E`, turning as Venus turns about the Sun in the other model. The
whole sum is `D / R` times `V - E`: the direction of Venus is that of the other model, its
distance `D / R` times that distance. The arrangement requires only that Venus stay below the
Sun: `D < R / (1 + a_V / a_E) = 0.580 R`. The page uses `D = 0.5 R`.

**What is seen.** The lit fraction is `(1 + cos i) / 2`, with `i` the angle at Venus between the
Sun and the Earth. The apparent size is inversely proportional to the distance; relative to its
largest in a model it does not depend on `D`. The greatest angle from the Sun is
`asin(a_V / a_E)`, reached `(pi - acos(a_V / a_E)) / (2 pi)` synodic periods after and before a
superior conjunction.

**What depends on the size of the deferent.** The direction, the greatest elongation, the
relative apparent size and the unlit disc at both conjunctions do not. The lit fraction does,
because the Sun stays at `R` while Venus moves at `D`: its largest value over a cycle is 0.16 at
`D = 0.01 R`, 0.23 at `0.3 R`, 0.34 at `0.5 R` and 0.40 at `0.55 R`. It stays below one half for
every admissible `D`.

## Assumptions and simplifications

- Circles in one plane, uniform motion. The real orbits are ellipses, slightly inclined.
- The two radii and two periods are independent published values; Kepler's third law is not
  imposed on them.
- The model with the Earth in the middle has one deferent and one epicycle. It is not
  Ptolemy's: his also used further devices.
- No light time. Venus is taken not to shine by itself, only to reflect sunlight. The glare of
  the Sun near a conjunction is not modelled.

## Validity

Any time. The model describes no particular date.

## Limitations

Every opposition of the model is alike. Real ones differ: see
`docs/models/geocentric-directions.md`.

## References

NASA planetary fact sheets, opened 2026-12-04, under
https://nssdc.gsfc.nasa.gov/planetary/factsheet/ : earthfact.html (149.598 million km,
365.256 d), marsfact.html (227.956 million km, 686.980 d, synodic period 779.94 d),
venusfact.html (108.210 million km, 224.701 d, synodic period 583.92 d).

## Validation

| Quantity | Reference | Model | Tolerance and reason |
|---|---|---|---|
| Time between two oppositions | 779.94 d (Mars fact sheet) | 779.93 d | 0.02 d: rounding of the published periods and result |
| Direction of Mars in both models | analytic identity | equal | 1e-9 rad: floating point |
| Stationary points | zero of a numerical rate of change | 36.363 d either side | 0.001 d: precision of the numerical rate and root |
| Opposition in the middle | symmetry | day 0 | 1e-6 d |
| Length of the backward motion | real values, 61.715 to 81.054 d | 72.73 d | inside the range |
| Arc of the backward motion | real values, 10.611 to 19.505 deg | 15.92 deg | inside the range |

The real values are the stationary points table of `docs/models/geocentric-directions.md`
(oppositions of 2018, 2020, 2027 and 2033), from JPL Horizons (DE441, mar099) with the settings
recorded on that page. The idealised values must lie inside their range and cannot match any one
of them: the real orbits are ellipses, these are circles.

### Venus

| Quantity | Reference | Model | Tolerance and reason |
|---|---|---|---|
| Synodic period | 583.92 d (Venus fact sheet) | 583.92 d | 0.02 d: rounding |
| Direction of Venus in both models | analytic identity | equal | 1e-9 rad: floating point |
| Greatest angle from the Sun | 45.4 to 47.3 deg, https://earthsky.org/astronomy-essentials/greatest-elongation-definition-venus-mercury/ ; 45 to 47 deg, https://www.timeanddate.com/astronomy/what-is-greatest-elongation.html (both opened 2026-12-04) | 46.33 deg, in both models | inside the range: real orbits vary |
| Lit fraction, Sun in the middle | 1 at superior, 0 at inferior conjunction | 1, 0 | 1e-9: analytic |
| Lit fraction, Ptolemy's arrangement | never above 0.5 | largest 0.34 | exact bound, tested for D / R from 0.01 to 0.579 |
| Nearest distance | 41.39 million km at a mean inferior conjunction (Venus fact sheet) | 41.388 | 0.01 million km: rounding |
| Apparent size, near side against far side | 66.1 / 9.7 = 6.81 (Venus fact sheet) | 6.23 | 10 %: the published figures are extremes of elliptical orbits |

## Slovak terminology

`deferent` and `epicykel` for the carrying and the carried circle; `Ptolemaiovo usporiadanie` for
the arrangement with the Earth in the middle; `zastávka` for a stationary point, `priamy pohyb`
and `spätný pohyb` for direct and retrograde motion; `opozícia`; `konjunkcia`; `fázy` and
`osvetlená časť` for the phases and the lit fraction; `zdanlivá veľkosť` for the apparent size.
