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
- SIM-005.4 The light curve uses ONE common scale across all options, so that depths can
  be compared: the dip is smallest for Mars, a little larger for Earth, and much larger
  for the bigger planets. The scale need not be exactly proportional (owner, 2026-12-01),
  but it must be the same for every option, monotonic, and honestly labelled. The chart
  never auto-normalises each curve to fill the plot (the baseline does; that is a defect).
- SIM-005.5 The light-curve axis carries percent values; depths are also shown in ppm.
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

## Open points

- The common scale of SIM-005.4. On a strictly linear scale that shows Jupiter's 1 % dip,
  the dip of Mars is about 400 times smaller and invisible. Candidates for the epic's
  blueprint: a logarithmic depth axis with percent ticks; or a fixed set of labelled zoom
  levels. The owner chooses at the blueprint STOP.
