# SIM-013 Paralaxa hviezd (Stellar parallax)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `stellar-parallax` (proposed; an address is permanent once the owner approves it) ·
Baseline mode: none

Kind of content: Scientific simulation. The direction to the nearer star and its shift on
the sky are computed from the position of the Earth and the distance of the star. The
view from above compresses the distance to the star enormously, and says so. Background
stars are an illustration.

## Learning goal

As the Earth goes around the Sun, a nearby star appears to shift against the far more
distant stars behind it. The nearer the star, the larger the shift. Measuring this tiny
angle gives the distance to the star, and it is the first step of every distance in the
universe.

## Requirements

- SIM-013.1 Split view driven by one state. Left, seen from above: the Sun, the orbit of
  the Earth, the Earth, one nearer star, a band of distant background stars, and the line
  of sight from the Earth through the nearer star to the background. Right: the view
  through a telescope, with the nearer star among the background stars.
- SIM-013.2 The learner moves the Earth along its orbit by dragging it and by a slider,
  and can let it run through the year. Both views follow at once.
- SIM-013.3 The shift is computed: the parallax angle p of a star at distance d satisfies
  tan p = 1 au / d, so that p in arcseconds is 1 / d in parsecs. The position of the star
  in the telescope view is the direction from the Earth to the star, relative to the
  direction from the Sun to the star.
- SIM-013.4 The path of the star in the telescope view over one year is drawn as the
  learner moves the Earth. Its shape depends on where the star lies relative to the plane
  of the Earth's orbit: a line for a star in that plane, a circle for a star at its pole,
  an ellipse between. The learner can change this.
- SIM-013.5 The distance of the star is set by a slider and by presets of real nearby
  stars, each with its published parallax and the source. The shift shrinks as the
  distance grows, in step with the left view.
- SIM-013.6 A second star at another distance can be shown at the same time, so that the
  two shifts can be compared directly.
- SIM-013.7 The telescope view carries a scale bar in arcseconds that is correct for the
  shift drawn. If the view is magnified so that a small shift stays visible, the scale bar
  changes with it and the page says so; the magnification never changes silently.
- SIM-013.8 Scale honesty near the picture: in the view from above the star is drawn far
  nearer than it is, because on the true scale it would lie kilometres off the screen;
  the angles in that view are therefore much too large. The page gives one comparison a
  learner can picture, with its source or its calculation.
- SIM-013.9 The two positions of the Earth six months apart can be marked, with the two
  lines of sight and the angle between them, which is twice the parallax.
- SIM-013.10 Displayed in a stable table: the distance in parsecs and in light years, the
  parallax in arcseconds, and the total shift over six months.
- SIM-013.11 The explanation says, with sources: when a stellar parallax was first
  measured and by whom; why it could not be measured earlier; how far this method reaches
  today; and that the parsec is defined by it.
- SIM-013.12 The page links to the page on angles (SIM-014), which explains arcseconds
  and milliarcseconds and comes before this one, and to the Cepheid page (SIM-007) as the
  next step in measuring distances.
- SIM-013.13 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.
- SIM-013.14 Range of distances and limits of measurement. The distance slider starts at
  the nearest star, about 4 light years, and is logarithmic so that the whole range is
  usable. Four presets choose the instrument that measures: telescopes on the ground, the
  Hipparcos satellite, the Hubble Space Telescope, and the Gaia satellite. For the chosen
  instrument the page shows the smallest parallax it can measure and the distance that
  this corresponds to, marked on the distance slider. Combined with the distance of the
  star, the page shows whether the shift of that star is larger or smaller than what the
  instrument can measure: in the telescope view the measurement uncertainty is drawn to
  the same scale as the shift, and the table says in words whether the distance can be
  measured. All four limits can be shown on the slider together for comparison. Each
  limit is a published value with its source, and the page says what "limit" means here
  (for example the distance at which the uncertainty reaches a stated fraction of the
  parallax).

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Parallax at 1 pc | 1 arcsec | definition of the parsec |
| 1 pc in astronomical units | 648 000 / pi, about 206 265 au | exact by definition |
| Parallax against distance | p = 1 / d (arcsec, pc) | for every distance in the slider range |
| Angle between the two lines of sight six months apart | 2 p | for a star in the direction perpendicular to that baseline |
| Shape of the yearly path | line, ellipse, circle | axis ratio equals the sine of the star's ecliptic latitude |
| Parallax of each preset star | published value | source and tolerance recorded in the contract |
| Limit and precision of each of the four instruments | published values | source recorded in the contract; nothing typed from memory |

## Open points

- The address `stellar-parallax` and the title "Paralaxa hviezd" need the owner's approval.
- Which nearby stars are the presets. Proposed at the first owner STOP with their sources.
- Whether the proper motion of the star (its own drift across the sky, which turns the
  yearly ellipse into a wavy line) is shown as an option. Not part of this requirement
  unless the owner asks.
