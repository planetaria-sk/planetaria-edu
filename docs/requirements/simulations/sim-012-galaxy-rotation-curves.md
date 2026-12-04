# SIM-012 Rotačné krivky galaxií (Galaxy rotation curves)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `galaxy-rotation-curves` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation of a documented, simple mass model of a spiral
galaxy. Measured points of a real galaxy, if shown, are an authentic observation with
their source. The stars drawn in the galaxy are an illustration that moves at the
computed speeds.

## Learning goal

Far from the centre of a galaxy, stars and gas should orbit more slowly, as the outer
planets do around the Sun. They do not: the measured speeds stay high. The visible matter
alone cannot hold them, which is strong evidence for dark matter.

## Requirements

- SIM-012.1 Two views driven by one state. Chart: orbital speed against distance from the
  centre. Galaxy seen from above: markers orbiting at the speeds the chart shows for
  their distances.
- SIM-012.2 The mass model has named parts, each with its formula, its parameters and
  their sources in `docs/models/`: the visible matter (a disc, and a central bulge if
  used) and a dark halo. The circular speed is v(r) = sqrt(G M(<r) / r) for the spherical
  parts, with the documented formula for the disc.
- SIM-012.3 The dark halo can be switched on and off. The chart shows the curve of the
  visible matter alone, the curve of the halo alone and the total, each labelled. The
  markers in the galaxy view follow the total that is switched on.
- SIM-012.4 A comparison with the Solar System is available on the same page: the speeds
  of the planets against their distances from the Sun, falling as 1 / sqrt(r). It is a
  separate chart with its own axes, never drawn on the galaxy's axes.
- SIM-012.5 Measured points of one real, named galaxy are shown on the chart with their
  uncertainties if the data and its terms of use permit, with the source cited. The model
  parameters are those documented for that galaxy. Without usable data the page shows no
  points at all: measurements are never invented or drawn by hand.
- SIM-012.6 The chart axes are fixed for all settings and labelled with units (kpc and
  km/s). They do not rescale when the halo is switched.
- SIM-012.7 The learner can change the mass of the halo within a documented range and see
  the total curve respond, with the documented value marked.
- SIM-012.8 A marker at a chosen distance can be selected. The page shows its distance,
  its speed with and without the halo, its orbital period, and the mass inside its orbit
  with and without the halo.
- SIM-012.9 Scale honesty near the picture: the galaxy view is a schematic; the markers
  are not individual real stars; the time scale of the motion is stated; spiral arms, if
  drawn, are an illustration and the page says that they are not rigid structures.
- SIM-012.10 The explanation says, with sources: who measured such curves and when; that
  flat curves are evidence for dark matter and not a direct detection; and that what dark
  matter is made of is not known.
- SIM-012.11 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Point mass | v = sqrt(G M / r) | analytic; also checked with the Earth's orbital speed around the Sun |
| Planet speeds in the comparison chart | published mean orbital speeds | source recorded in the contract |
| Disc alone | peak of the curve at the radius the documented disc formula gives | analytic property of the chosen profile, with its source |
| Halo alone | behaviour at large radius as the chosen profile requires | analytic limit |
| Total speed | sqrt of the sum of the squared speeds of the parts | exact |
| Mass inside a radius from speed | M = v^2 r / G | consistency with the model's own mass profile |
| Model against the measured points of the chosen galaxy | within the published uncertainties over the stated range | source and tolerance recorded in the contract |

## Open points

- Which galaxy, which published mass model and which data set. Proposed at the first
  owner STOP, with the terms of use of the data read on its own page.
- Which halo profile. The simplest profile that the cited source uses for that galaxy.
