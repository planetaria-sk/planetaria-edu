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
- SIM-014.4 A ladder of scales, as presets. The learner switches between named presets
  that run from the whole circle down to one milliarcsecond. Each preset sets the field
  of the sky view, the unit of the ruler and the examples shown. Moving between two
  neighbouring presets zooms, and keeps the previous field visible as a small marked
  area inside the next one, so that the factor between them is seen and not only read.
- SIM-014.5 The presets and their examples, from large to small. Every angle is computed
  from published positions or sizes, or is a published value, with its source:
  1. The whole circle: 360 degrees around the horizon, and 90 degrees from the horizon
     to the zenith.
  2. The daily path of the Sun: at an equinox the Sun rises due east and sets due west,
     180 degrees apart, and its path above the horizon is half a circle. At the summer
     solstice the path above the horizon is longer than half a circle and at the winter
     solstice shorter. The three are shown together for a stated latitude, which the
     learner can change; the page gives the equinox and solstice dates and says that the
     sky turns 15 degrees in an hour.
  3. The phases of the Moon: eight phases, each 45 degrees further from the Sun on the
     sky than the one before, from new Moon at 0 degrees to full Moon at 180 degrees.
  4. Hand-sized angles on a familiar star pattern: distances between named stars of the
     Big Dipper of about 10 and about 5 degrees, beside the fist and the fingers at
     arm's length.
  5. Half a degree: the Moon and the Sun.
  6. Arcminutes: the pair Mizar and Alcor, which a good eye separates, with the limit of
     the unaided eye.
  7. Arcseconds: Mizar itself, which a small telescope splits into two stars; and
     Epsilon Lyrae, two stars to the eye or binoculars, each of which a telescope splits
     again into a close pair. A planet's disc for comparison.
  8. Milliarcseconds: the disc of a large nearby star and the parallax of the nearest
     star.
  The presets of steps 6 and 7 show the view of the unaided eye and the view through a
  telescope side by side, to the scale of the ruler. That the stars of a pair appear
  close on the sky does not by itself mean they are close in space; the page says for
  each pair what is known.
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
| Each real example of the ladder | its published angular size or separation | source recorded in the contract |
| Separations of the named stars (Big Dipper, Mizar and Alcor, Mizar, Epsilon Lyrae) | computed from catalogue positions, compared with published separations | catalogue and tolerance recorded in the contract |
| Length of the Sun's path above the horizon at the equinoxes | 180 degrees at every latitude | geometric, without refraction; the page says so |
| Length of the Sun's path above the horizon at the solstices for the default latitude | value from the standard sunrise equation, compared with published day lengths | 15 degrees per hour |
| Angle between the Sun and the Moon at the eight phases | multiples of 45 degrees | by definition of the phases |
| Distance at which the named coin spans 1 arcsec | diameter times 206 265 | computed, checked by hand in the contract |

## Open points

- The address `angles-on-the-sky` and the title "Uhly na oblohe" need the owner's approval.
- The exact stars of the Big Dipper used in step 4, the planet and the star of steps 7
  and 8, the default latitude of step 2, and the coin. Proposed at the first owner STOP
  with sources.
