# SIM-010 Zdanlivý spätný pohyb Marsu (Apparent retrograde motion of Mars)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `mars-retrograde-motion` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation on real dates, computed from the platform's
existing planetary model. Background stars are an illustration unless a real star
catalogue is added under the asset standard.

## Learning goal

Mars does not really turn back. Seen from the faster Earth as it overtakes Mars, the
direction to Mars swings backwards for a few weeks, and its path among the stars makes a
loop or a zigzag.

## Requirements

- SIM-010.1 Two views driven by one clock. View from above: the Sun, the orbits of the
  Earth and Mars, both planets at their computed positions for the date, and the line of
  sight from the Earth through Mars. Sky view: the path of Mars among the stars as seen
  from the Earth, growing in step with the motion in the first view.
- SIM-010.2 Positions come from the planetary model already used by the published
  simulations (`site/lib/physics/planets.js`), unchanged. The page states its accuracy.
- SIM-010.3 The sky view plots ecliptic longitude and latitude of Mars as seen from the
  Earth, so that the loop or zigzag has its real shape. The two axes may use different
  scales; if they do, the page says so near the picture. The whole path for the chosen
  opposition lies inside the sky view with padding, at every viewport.
- SIM-010.4 The current date is shown and can be changed by playback, by scrubbing and by
  choosing an opposition from a list. The list covers several past and coming oppositions
  and is computed by the model, not typed.
- SIM-010.5 The backward interval is marked in both views: on the sky path, and on the
  parts of both orbits travelled during it. The two stationary points and the opposition
  are marked with their computed dates.
- SIM-010.6 Lines of sight at regular steps of time can be kept on the stage (a fan of
  lines), so that the learner sees the direction swing back while both planets keep
  moving forwards.
- SIM-010.7 Displayed: the date, the distance between the Earth and Mars, the ecliptic
  longitude of Mars, whether it is moving forwards or backwards, and for the chosen
  opposition the dates of the stationary points, the length of the backward interval in
  days and the length of the backward arc in degrees.
- SIM-010.8 Scale honesty near the picture: the orbits and positions are to scale with
  one another, the Sun and the planets are enlarged, and the sky view is a chart of
  directions, not a photograph.
- SIM-010.9 The page links to the comparison of the two historical models (SIM-009).
- SIM-010.10 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.

## Reference values for validation

Reference dates and angles are taken from a published ephemeris, opened by the
implementer and recorded in the contract with the address and the date of access. Nothing
is typed from memory.

| Quantity | Expected | Note |
|---|---|---|
| Dates of at least three oppositions | published dates | tolerance stated with its reason (accuracy of the model) |
| Dates of both stationary points for at least two oppositions | published dates | as above |
| Ecliptic longitude and latitude of Mars on several dates across one loop | ephemeris values | tolerance in degrees stated with its reason |
| Length of the backward interval and arc for at least two oppositions | published values | shows that they differ from one opposition to the next |
| The opposition lies inside the backward interval | always | |

## Open points

- Real stars in the sky view. A real catalogue of bright stars would let the learner
  recognise the constellation Mars is crossing. It needs a registry record and a licence
  read on the catalogue's own page (asset standard). Proposed at the first owner STOP;
  without it the star field is a labelled illustration.
- Whether other planets can be chosen later. Not part of this requirement.
