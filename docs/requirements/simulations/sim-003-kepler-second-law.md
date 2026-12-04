# SIM-003 Druhý Keplerov zákon (Kepler's second law)

Status: Accepted 2026-12-03 (revision 2) - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `kepler-second-law` (address approved by the owner 2026-12-03) · Baseline mode: `kepler`

Kind of content: Scientific simulation. Every position, sector and area is computed.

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
- SIM-003.6 Comparison of the areas without any step that changes an area. Accepted form
  (owner, 2026-12-04): (c) on the learner's request a copy of each sector is transformed
  continuously into a rectangle of one common width while it moves below the sectors. Every
  intermediate shape has exactly the area of its sector; this is guaranteed by construction
  and proven by a test. An equals sign between the two rectangles states the result. A
  transformation that passes through a shape of a different area is not allowed. (The
  baseline's morph does not preserve area; that is a defect to remove.)
- SIM-003.7 The eccentricity slider recomputes the geometry and resets the comparison.
- SIM-003.8 Displayed: time, both areas and their ratio.
- SIM-003.9 Nothing is clipped at any eccentricity in the slider range.
- SIM-003.10 The page states the orbit it shows (semi-major axis and period) and the units
  of the displayed areas. If normalised units are used, it says so and explains them.
- SIM-003.11 The length of the equal time interval can be changed, and the two sectors
  stay equal in area for every setting.
- SIM-003.12 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Ratio of the two sector areas | 1 | for every eccentricity tested, within numerical tolerance |
| Sector area | a b dM / 2 | analytic value against numerically integrated polygon |
| Area at every step of the transformation | constant | SIM-003.6 |
