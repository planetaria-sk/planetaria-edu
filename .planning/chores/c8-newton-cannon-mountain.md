# Chore: a lower mountain for Newton's cannon (SIM-004)

Status: Complete - b8605b5 (v0.0.17), 2026-12-05

Contract status: APPROVED 2026-12-05 by the owner.

## Scope

A fix of the page at `site/simulations/newton-cannon/` (owner, 2026-12-05).

1. **Launch altitude 2 km** instead of 10 km. The fall from rest then lasts about 20 s
   (20.2 s with the constants module), and the page says so for the car. The circular and
   escape speeds are recomputed (about 7.91 and 11.18 km/s). The scale statement is updated:
   the mountain's exaggeration factor changes.
2. **Presets:** Mach 1 becomes Mach 3 (3 675 km/h) and Mach 5 becomes Mach 10
   (12 250 km/h), from the same reference speed of sound. The order and the other six
   presets stay.
3. **The close-up:** the mountain's height is marked "2 km" on a vertical scale of its own,
   which is not the horizontal scale; the horizontal scale bar reads a round 5 or 10 km. The
   page states beside the close-up that heights are stretched against distances, and by what
   factor. The ground is drawn with its real curvature at these scales, so that it visibly
   falls away under the Mach 10 shot (about 450 m over 76 km). For the Mach 10 shot the
   flat-Earth landing point is shown as a faint, labelled mark beside the real one, with both
   distances; the page says in one sentence why the real flight is longer. Both distances are
   computed by the model, not typed.
4. **Reference values** to test against, computed by the architect with
   mu = 3.986004418e14 m^3/s^2, R = 6371 km, a = 340.29 m/s; to be recomputed with the
   repository's constants, with a stated tolerance:

   | Quantity | Expected |
   |---|---|
   | Fall time over a flat Earth | 20.18 s |
   | Car | 0.67 km |
   | Aeroplane | 5.05 km |
   | Mach 3 | 20.60 km flat, 20.78 km round |
   | Mach 10 | 68.68 km flat in 20.18 s, 76.09 km round in 22.36 s |

5. By the owner's instruction, `docs/requirements/simulations/sim-004-newton-cannon.md` is
   amended for exactly these points: the altitude, the two presets, the close-up with two
   scales and the flat-Earth mark. Nothing else in that file changes.
6. The module still fits 1440x900 and 1024x768; no two labels lie on each other in the ready
   state and with all shots fired; the close-up stays readable at 390; there is room for the
   CI machine's wider font. Labels keep fixed positions (PL-4.7).

NOT included: anything else on the page; a push or a merge. The complete gate runs later,
once, together with other finished work, on the owner's word.

## Acceptance criteria

- [x] Points 1 to 3 and 6 each demonstrated by a named test or capture.
- [x] The values of point 4 reproduced by the model within a stated tolerance.
- [x] The requirement file amended for the points of point 5 only; the model page and the
      changelog updated.
- [x] Quick checks and the browser tests of this page, the label spec included, green.
- [x] The complete gate green in the combined run.

## Test plan outline

Unit tests of the model, the state and the drawing; policy tests of the strings and the
documents; the browser tests of the page and the shared label spec; captures at 1440, 1024
and 390.

## Amendments (approved mid-chore)

Decided while building, 2026-12-05, for the owner's review:

1. **Scales of the close-up.** Heights are stretched by a factor of the series 2, 2.5, 3, 4, 5, 6,
   8, 10, 12, 15 and on, the largest that fits the stage, so that the factor written is exact. The
   close-up reaches at least 20 km beyond the cannon, and the farthest fall ends at 0.9 of it. The
   scale bar is 5 km, or 10 km where 5 km would be under 40 px. The close-up is taller than before
   (42 % of the stage, 230 to 320 px).
2. **Flat-Earth mark.** Shown once the shot at Mach 10 has landed, and while it is kept: a faint
   level line, a cross, and one label above it with both distances and a leader. Each speed of a
   fall now ends at its impact, so that no leader of a farther shot runs through it. The flat Earth
   has the gravity of the surface, `mu / R^2`.
3. **Buttons.** "12 250 km/h" did not fit a quarter of the row: the four columns have unequal
   widths, and below 600 px the buttons have 12 px type.
4. **The requirement's status line** still reads revision 3: nothing outside the points of
   point 5 was changed.
5. **Tidy-up (owner, 2026-12-05).** The assumptions no longer name Mach 1, which has no button:
   Mach 3 and Mach 10 are said to be multiples of the stated speed of sound. In the reference
   table of the requirement the period at the surface reads about 84.3 min, as its own formula
   gives (84.35 min), in place of 84.5.

## Validation (measured 2026-12-05)

Model: `mu` = 398600.435507 km^3/s^2, `R` = 6371 km, `a` = 340.29 m/s. Tolerance 0.005 s and
0.005 km, half of the last digit given.

| Quantity | Expected | Measured |
|---|---|---|
| Fall time over a flat Earth | 20.18 s | 20.182 s |
| Car, flat and round | 0.67 km | 0.6727 and 0.6729 km |
| Aeroplane, flat and round | 5.05 km | 5.0456 and 5.0489 km |
| Mach 3, flat and round | 20.60 and 20.78 km | 20.603 and 20.781 km |
| Mach 10, flat | 68.68 km | 68.678 km |
| Mach 10, round | 76.09 km in 22.36 s | 76.094 km in 22.364 s |
| Circular and escape speed at 2 km | about 7.91 and 11.18 km/s | 7.909 and 11.184 km/s |

## Demonstration

| Point | Test or capture |
|---|---|
| 1 | `cannon-state.test`: the launch, how far a fall goes; `sim004-page`: states kind and scale, says of the car |
| 2 | `cannon-state.test`: the presets; `sim004-page`: the eight speeds |
| 3 | `cannon-scene.test`: the close-up; `sim004-page`: close-up with its scales, flat-Earth mark; captures 03 to 08 |
| 6 | `sim004-page`: fit, every label in place, no label on another, every speed inside its button; `labels.spec` |

## Status

Kickoff received 2026-12-05 (implementer, branch `fix/newton-cannon-mountain`). The chore was
handed over as a message of the owner's, with these points; there is no separate kickoff prompt.

Squashed onto `main` as b8605b5, last in one batch with E1.6 and E1.7. The complete gate was green
in CI on that commit (run 47520671874 on commit b8605b5, tree c84ee6c). Merged and tagged v0.0.17
on the owner's word, 2026-12-05.
