# SIM-010 Zdanlivý spätný pohyb Marsu (Apparent retrograde motion of Mars)

Status: APPROVED by the owner, 2026-12-04. Amended by owner instruction the same day:
SIM-010.11 (STOP 1 of epic E2.7), SIM-010.7 and the planned successor (STOP 3).

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `mars-retrograde-motion` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation on real dates, computed from the platform's
existing planetary model. Background stars are an illustration in version one.

## Learning goal

Mars does not really turn back. Seen from the faster Earth as it overtakes Mars, the
direction to Mars swings backwards for a few weeks, and its path among the stars makes a
loop or a zigzag. For centuries this motion was one of the main things any model of the
planets had to explain: with the Earth in the middle it needed an extra circle for every
planet, while with the Sun in the middle it follows from the Earth's own motion.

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
  longitude of Mars, whether it is moving forwards or backwards, or is stationary on the
  day of a stationary point, and for the chosen
  opposition the dates of the stationary points, the length of the backward interval in
  days and the length of the backward arc in degrees.
- SIM-010.8 Scale honesty near the picture: the orbits and positions are to scale with
  one another, the Sun and the planets are enlarged, and the sky view is a chart of
  directions, not a photograph.
- SIM-010.9 The page links to the comparison of the two historical models (SIM-009).
- SIM-010.10 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.
- SIM-010.11 Other planets in the sky view. Jupiter and Saturn are shown
  at their computed positions whenever they lie inside the field of the sky view, moving
  in step with the date. Each is a small symbol in its usual colour that is recognised at
  once: Jupiter with its bands, Saturn with its rings. The symbols are enlarged
  enormously: at the scale of the chart every planet would be a point, and the page says
  so. Their elements come from the same published table as those of the Earth and Mars.
  The moons of Jupiter are not drawn; the page on them (SIM-011) is linked instead.
  Mercury and Venus are never inside the field near an opposition of Mars, because they
  stay near the Sun; the page says so.
- SIM-010.12 The explanation says, with sources, why this motion mattered historically:
  how the geocentric model accounted for it and how the heliocentric model does.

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
| Ecliptic longitude and latitude of Mercury, Venus, Jupiter and Saturn on several dates | ephemeris values | tolerance in degrees stated with its reason |

## Planned successor (owner decision, 2026-12-04)

Version one uses an illustrative star field. Version two replaces it with real stars from
a published catalogue, down to about magnitude 4, so that the learner recognises the
constellations Mars is crossing. The brightest stars carry a label on two lines: the
designation, and under it the proper name in brackets, for example "α Leo" and under it
"(Regulus)". The magnitude down to which stars are labelled is set when version two is
contracted: Regulus, the owner's example, is fainter than magnitude 1, so the limit will
lie nearer 1.5. The catalogue needs a registry record and a licence read on its own page
(asset standard). Version two gets its own contract; nothing of it is built now.

Version two also brings:

- a filter of the list of oppositions by which other planets appear in the sky view:
  Jupiter, Saturn, both or none;
- a switch that shows and hides the constellations in the sky view, their lines and their
  names in Slovak, on the real stars. The Slovak names and the line figures need a cited
  source.

## Open points

- Whether a planet other than Mars can be chosen as the one whose loop is followed. Not
  part of this requirement.
