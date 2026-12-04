# SIM-014 Uhly na oblohe (Angles on the sky)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `angles-on-the-sky` (proposed; an address is permanent once the owner approves it) ·
Baseline mode: none

Kind of content: Scientific simulation. Every angle is computed from a size and a
distance. The sizes and distances of real objects are published values with sources. The
drawings of the objects are illustrations.

This page comes before the parallax page (SIM-013) in the order a learner should meet
them: it explains the units that every later page about distances uses.

## Learning goal

On the sky we cannot measure how far apart or how large things are in kilometres, only
the angle they span as seen from here. Astronomers divide a degree into 60 arcminutes,
an arcminute into 60 arcseconds, and an arcsecond into 1000 milliarcseconds. The same
angle can belong to a small thing nearby or a huge thing far away.

## Requirements

- SIM-014.1 Two views driven by one state. Side view: an observer, an object of a given
  size at a given distance, and the angle it spans, drawn as the two lines of sight to
  its edges. Sky view: what the observer sees, the object in a circular field with a
  ruler marked in the unit that fits the current field.
- SIM-014.2 The learner changes the size and the distance of the object by sliders. The
  angle follows in both views: angle = 2 atan(size / (2 distance)), and for small angles
  size / distance in radians. The page shows that doubling the distance halves the angle.
- SIM-014.3 The angle is displayed in all four units at once, in a stable table: degrees,
  arcminutes, arcseconds and milliarcseconds, with the conversions 1 degree = 60
  arcminutes, 1 arcminute = 60 arcseconds, 1 arcsecond = 1000 milliarcseconds. The symbols
  are shown and named.
- SIM-014.4 A ladder of scales. The learner zooms the sky view in steps from the whole
  sky down to one milliarcsecond. Each step keeps the previous field visible as a small
  marked square inside the next one, so that the factor between them (60, 60, 1000) is
  seen and not only read.
- SIM-014.5 Each step of the ladder shows at least one real example with its published
  angular size and source, for example: the distance from the horizon to the zenith; the
  width of a fist and of a finger at arm's length; the Moon and the Sun; the smallest
  detail the unaided eye separates; a planet's disc; the disc of a large nearby star; the
  parallax of the nearest star. The final list is proposed at the first owner STOP.
- SIM-014.6 The small-angle steps also show one everyday comparison that is computed on
  the page, not quoted: a named coin of stated diameter, and the distance at which it
  spans one arcsecond and one milliarcsecond.
- SIM-014.7 The Sun and the Moon as a pair: the learner can switch between them and see
  that they span nearly the same angle although one is about 400 times larger and about
  400 times farther. The values are published means; the page says that both angles vary
  a little.
- SIM-014.8 Hand measures are stated as approximations that differ from person to person,
  with a source.
- SIM-014.9 Scale honesty near the picture: the side view cannot show a small angle to
  scale, so below a stated angle it draws the angle enlarged and says so, while the
  numbers and the sky view stay exact.
- SIM-014.10 The page ends with a link to the parallax page (SIM-013): the angles
  measured there are fractions of an arcsecond.
- SIM-014.11 The label switch (PL-4.6), reset, and keyboard operation of every control.
  The zoom between ladder steps is animated; with reduced motion it changes in one step.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Conversions | 1 degree = 60 arcmin = 3600 arcsec = 3 600 000 mas | exact |
| One radian | 648 000 / pi arcsec, about 206 265 arcsec | exact |
| Angle of an object whose size equals its distance | about 53.13 degrees | 2 atan(1/2); shows where the small-angle form stops holding |
| Small-angle form against the exact form | agree within a stated tolerance below a stated angle | the page uses the exact form everywhere |
| Mean angular diameters of the Moon and the Sun | published values | source recorded in the contract |
| Each real example of the ladder | its published angular size | source recorded in the contract |
| Distance at which the named coin spans 1 arcsec | diameter times 206 265 | computed, checked by hand in the contract |

## Open points

- The address `angles-on-the-sky` and the title "Uhly na oblohe" need the owner's approval.
- The list of real examples and the coin. Proposed at the first owner STOP with sources.
