# SIM-003 Keplerov druhý zákon (Kepler's second law)

Status: PROPOSED 2026-12-01 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `kepler-laws` · Baseline mode: `kepler`

## Learning goal

A planet sweeps out equal areas in equal times: it moves faster near the Sun and slower
far from it, and the two swept areas really are equal.

## Requirements

- SIM-003.1 Correct focus and eccentric-anomaly convention: with the Sun at the origin,
  x = a(cos E - e), y = b sin E, and M = E - e sin E.
- SIM-003.2 Motion is uniform in mean anomaly.
- SIM-003.3 Two equal-time sectors are shown, one near perihelion and one near aphelion.
- SIM-003.4 The extracted comparison shapes have exactly the same geometry as the sectors
  drawn in the orbit.
- SIM-003.5 Sector area is A = a b dM / 2. Numerical area agreement is tested across
  eccentricities.
- SIM-003.6 Comparison of the areas: one sector is transformed into the other, or both
  into equal rectangles, by an AREA-PRESERVING subdivision or dissection, then moved and
  overlaid exactly. No arbitrary scaling at any intermediate step. (The baseline's
  intermediate steps are an illustrative morph that does not preserve area; that is a
  defect to remove.)
- SIM-003.7 The eccentricity slider recomputes the geometry and resets the comparison.
- SIM-003.8 Displayed: time, both areas and their ratio.
- SIM-003.9 Nothing is clipped at any eccentricity in the slider range.
- SIM-003.10 If normalised units are used, the page says so and explains them.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Ratio of the two sector areas | 1 | for every eccentricity tested, within numerical tolerance |
| Sector area | a b dM / 2 | analytic value against numerically integrated polygon |
| Area at every step of the transformation | constant | SIM-003.6 |
