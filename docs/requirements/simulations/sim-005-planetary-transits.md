# SIM-005 Tranzity planét (Planetary transits)

Status: PROPOSED 2026-12-01 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `planetary-transits` · Baseline mode: `transit`

## Learning goal

A planet too faint to see can still be found: when it crosses its star it blocks a tiny,
measurable fraction of the light, and the size of the dip tells us the size of the planet.

## Requirements

- SIM-005.1 Planet selector: Mars, Earth, Neptune, Jupiter, a documented hot Jupiter, a
  documented super-Earth or mini-Neptune, and two ILLUSTRATIVE systems, one with a moon
  and one with a ring, clearly labelled as not confirmed objects.
- SIM-005.2 Default host star is Sun-like. All radii are documented with sources.
- SIM-005.3 Central transit depth for a uniform disc is (Rp/Rs)^2.
- SIM-005.4 One common linear percentage scale for the light curve across all options, so
  that depths can be compared. An optional magnification must be explicitly labelled, or
  be a fixed user-chosen zoom. The chart never auto-normalises each curve.
- SIM-005.5 The axis is in percent; values are also shown in ppm.
- SIM-005.6 The planet can be dragged or moved by a slider across the star, and animated.
  The light curve is computed from the actual overlap of the discs, including ingress and
  egress.
- SIM-005.7 Moon and ring: projected blocking area including overlaps; ring tilt and
  transparency.
- SIM-005.8 Displayed: both radii, their ratio, maximum and current depth, relative
  brightness.
- SIM-005.9 Limb darkening, noise and impact parameter are optional and come only after
  the basics are correct.

## Reference values for validation

| Planet (Sun-like star) | Central depth | Note |
|---|---|---|
| Mars | about 0.0024 % | (Rp/Rs)^2 |
| Earth | about 0.0084 % | |
| Neptune | about 0.125 % | |
| Jupiter | about 1 % | |
| Disc overlap during ingress and egress | analytic two-circle overlap area | against numerical integration |
