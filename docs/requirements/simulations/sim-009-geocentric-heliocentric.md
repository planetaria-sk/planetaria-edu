# SIM-009 Geocentrický a heliocentrický model (Geocentric and heliocentric models)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `geocentric-heliocentric` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation of two idealised models with circular orbits in
one plane. It compares two explanations of the same observation. It is not a
reconstruction of the historical tables of Ptolemy or Copernicus, and says so.

## Learning goal

Mars sometimes appears to stop and move backwards on the sky. A model with the Earth in
the middle explains this with a circle carried on a circle. A model with the Sun in the
middle explains it simply: the faster Earth overtakes Mars.

## Requirements

- SIM-009.1 Two model views side by side on one clock. Heliocentric: the Sun in the
  middle, the Earth and Mars on circular orbits. Geocentric: the Earth in the middle, the
  Sun on a circle around it, and Mars on an epicycle whose centre moves along a deferent.
- SIM-009.2 A third view, shared by both models: the direction of Mars among the stars as
  seen from the Earth, drawn as a moving point with its trail along a strip of sky.
- SIM-009.3 Both models are computed from the same two radii and two periods, taken from
  the shared constants with their sources. In the geocentric view the deferent turns with
  the period of Mars and the epicycle with the period of the Earth, and the ratio of the
  epicycle to the deferent equals the ratio of the two orbital radii.
- SIM-009.4 The line of sight from the Earth to Mars is drawn in both model views. The two
  lines stay parallel at every moment, and both agree with the point in the sky view. A
  test fails if the two models give different directions.
- SIM-009.5 The interval in which Mars moves backwards is marked in the same way in all
  three views: on the sky trail, on the loop of the geocentric path, and on the parts of
  the two orbits in the heliocentric view where the Earth is overtaking Mars.
- SIM-009.6 The path of Mars in the geocentric view can be traced, so that its loops are
  visible. The trace is the computed path, cleared by reset.
- SIM-009.7 Each model view can be shown alone and enlarged, and the two can be shown
  together.
- SIM-009.8 The page states the simplifications near the picture: circular orbits in one
  plane, uniform motion, sizes of the bodies enlarged. It states that the real orbits are
  ellipses, and links to the page that shows the real motion on real dates (SIM-010).
- SIM-009.9 The explanation says, with sources: that Ptolemy's model also used further
  devices not shown here; that Copernicus placed the Sun in the middle but kept circles;
  and that in this simplified form both models give the same direction to Mars, so that
  the difference lies in what they say is really moving. No historical claim is made
  without a source.
- SIM-009.10 Displayed: the time since the start in days, the angle between the Sun and
  Mars as seen from the Earth, and whether Mars is moving forwards or backwards. No
  calendar date is shown, because the model is idealised.
- SIM-009.11 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Time between two oppositions | 1 / (1/P_Earth - 1/P_Mars), about 780 days | synodic period from the two documented periods |
| Direction of Mars from the Earth | identical in both models at every time | exact, to numerical tolerance |
| Stationary points | where the rate of change of the direction is zero | analytic condition for circular coplanar orbits |
| Length of the backward interval and of the backward arc | analytic values for circular coplanar orbits | compared with published typical values for Mars; source and tolerance recorded in the contract, with the reason for the difference (real orbits are ellipses) |
| Opposition | lies in the middle of the backward interval | symmetry of the idealised model |

## Open points

- What decided between the two models. In this simplified form both models match what is
  seen of Mars, as the historical models did to the accuracy of their time: the backward
  motion of Mars did not refute the geocentric model. An observation that did tell them
  apart was the full set of phases of Venus, seen by Galileo in 1610. A second scene
  showing the phases of Venus as each model predicts them would let the learner see a
  real difference. Proposed as part of this page, or as a page of its own; the owner
  decides before approval.
- Whether a second planet (for example Jupiter, with smaller and more frequent loops) can
  be chosen. Not part of this requirement unless the owner asks at the first owner STOP.
