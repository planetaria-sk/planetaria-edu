# SIM-012 Rotačné krivky galaxií (Galaxy rotation curves)

Status: Accepted 2026-12-04 (revision 2) - approved by the owner.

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
- SIM-012.3 The amount of dark matter is set by a slider, from none upwards. The readout
  beside it gives the share of dark matter in the total mass inside a stated radius, in
  percent. The chart shows, for the chosen amount, the curve of the visible matter alone,
  the curve of the halo alone and the total, each labelled. The markers in the galaxy
  view follow the total. The amount documented for the chosen galaxy is marked on the
  slider and is the default.
- SIM-012.4 A comparison with the Solar System is available on the same page: the speeds
  of the planets against their distances from the Sun, falling as 1 / sqrt(r). It is a
  separate chart with its own axes, never drawn on the galaxy's axes.
- SIM-012.5 The observed rotation curve of one real, named galaxy stays on the chart for
  comparison at every setting of the slider, so that the learner sees which amount of dark
  matter the observations require. It is shown as measured points with their
  uncertainties, with the source cited, if the data and its terms of use permit. If they
  do not, the chart shows instead the curve of the published model fitted to those
  observations, labelled plainly as a published fit and not as measurements, with its
  source. Measurements are never invented or drawn by hand.
- SIM-012.6 The chart axes are fixed for all settings and labelled with units (kpc and
  km/s). They do not rescale when the halo is switched.
- SIM-012.7 With the slider at none, the total equals the visible matter and falls away
  from the observed curve at large distances; at the documented amount it follows it. A
  test proves both.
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

- Which galaxy, which published mass model and which data set. The implementer looks first
  at published collections of rotation curves that are offered for reuse, reads the terms
  on the collection's own page, and falls back to the published fit (SIM-012.5).
- Which halo profile: the simplest one the cited source uses for that galaxy.
