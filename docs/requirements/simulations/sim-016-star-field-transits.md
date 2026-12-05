# SIM-016 Od hviezdneho poľa k exoplanéte (From a star field to an exoplanet)

Status: APPROVED 2026-12-04 by the owner, as written.
Amended 2026-12-04 by owner instruction after the second review of the page: SIM-016.2, .3, .6,
.10, .11 and the reference values.
Amended 2026-12-04 by owner instruction on the larger window: SIM-016.3 (short periods, no
flicker); and on the choice of the window: SIM-016.3 (the source for hot Jupiters).
Amended 2026-12-04 by owner instruction, recorded afterwards (epic E2.9, A41): SIM-016.1 (the
sentence that left the image to the first owner STOP removed), SIM-016.4 (cites the real figure),
SIM-016.6 (the symbol beside each circle) and the open points; and (A40) the drawn depths raised
so that every dip was seen on a phone, since replaced.
Amended 2026-12-04 by owner instruction after the third review (epic E2.9, A43 to A47):
SIM-016.3 (seven stars, varied lengths of the dips, moderate depths, the planet with a large moon,
the variable star), .4, .7, .8 (the scatter of the curves), .10, the reference values and the open
points.
Amended 2026-12-04 by owner instruction after the checkpoint (epic E2.9, A50 to A52): SIM-016.3
(a plain star dips first), .7, .9 and .10 (the catalogue as an accordion).
Amended 2026-12-05 by owner instruction (epic E2.9, A59 to A61): the kind of content, SIM-016.3,
.4, .7, .8, .9, the reference values and the open points (the planet with rings, the early single
dip and the eruption).
Amended 2026-12-05 by owner instruction (epic E2.9, A63): SIM-016.3, .9 and the open points
(the step of the planet with a large moon changes from transit to transit).

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `star-field-transits` (address approved by the owner 2026-12-04; permanent) ·
Baseline mode: none

Kind of content: Authentic observation with an illustration on top. The star field is a real
image from the TESS space telescope with a verified licence. The dimming of the chosen
stars, the eruption of one of them, their periods and their light curves are an
illustration: they are not measurements of those stars, and the dimming is exaggerated
enormously so that it can be seen. The page says all of this near the picture.

## Learning goal

A telescope such as TESS watches thousands of stars at once, for weeks. A star that dims
slightly again and again, at regular intervals, may have a planet passing in front of it.
Each such star is picked out and its brightness is recorded over time as a light curve;
the repeating dips are the signal astronomers and computer programs look for.

## Requirements

- SIM-016.1 The stage shows one authentic TESS image of a star field, at a magnification
  at which single stars are seen, with its credit and licence beside it and a registry
  record (asset standard).
- SIM-016.2 A button, "Začať pozorovanie", starts the run. Time runs on the injected
  clock at a stated, illustrative time scale. The run covers about one year of observation,
  by default at 1 s = 20 days.
- SIM-016.3 Seven stars dim. Each has its own period, its own first moment of dimming and its own
  length of dip, taken from a seeded generator, so that every run is identical. Their periods
  differ widely: two short ones of 30 to 36 days, standing for hot Jupiters, of which some
  complete an orbit "in as little as a few Earth days" (NASA Science, Exoplanet Watch glossary,
  https://science.nasa.gov/citizen-science/exoplanet-watch/exoplanet-watch-glossary/, opened
  2026-12-04), drawn far longer here so that their dips can be seen and do not flicker; one of 52
  to 68 days, a planet with rings, each of whose transits shows a shallow shoulder, then the full
  dip, then the shallow shoulder again; one of 76 to 100 days, a planet with a large moon that
  circles it on an illustrative orbit with a period of its own: the planet's transits are
  strictly periodic, and at each of them the moon stands behind the planet or ahead of it along
  the motion, farther or nearer, or in line with it. The moon's own crossing lasts the same every
  time and the curve is the planet's dip with the moon's, at about a third of its depth, added
  where they do not overlap: a step after the planet's dip or before it, longer the farther apart
  the two are, and none when they are in line; a step never becomes a dip of its own. Over the
  run a step after, a step before, the missing step and two clearly different step lengths are
  seen; one variable star, whose brightness varies smoothly and regularly on a period of its own
  and, in addition, dips by a planet of 38 to 46 days; one that dips exactly twice in the run;
  one that dips exactly once, within the first third of the run, as a planet of about a year
  would; long after that dip it has an eruption, a sudden slight rise in brightness that returns
  slowly to the level, which is no dip: it changes no state and adds no mark. A dip has sloping
  sides and a flat bottom, and dips differ in length. The first star to dip is a plain one: neither the variable star nor the one with the moon or the
  one with rings. No two first dips coincide, no dip
  overlaps the end of the run and every star ends it at normal brightness. The drawn depth
  follows the size of the planet in order, all exaggerated, but moderate: about half the light.
  No star flickers: at the default speed none is in a dip for more than a quarter of the time,
  and none dips more than twice a second.
- SIM-016.4 The dimming is drawn on the image as a partly transparent dark disc over the star, as
  opaque as the share of light the star lacks at that moment, by a dip and, for the variable
  star, by its own variation. During the eruption a partly transparent light disc lies over its
  star, as opaque as the share of light it has in excess. The page says that this is an
  exaggeration: a real transit dims a star by about one percent or less, and cites that figure.
- SIM-016.5 The stars that dim are real stars of the image: their positions come from a
  computation on the image's pixels (the object detection of SIM-015), never typed by
  hand. Which of the detected stars are chosen is decided by the seeded generator. The
  page says plainly that these stars were chosen for the demonstration and that nothing
  is claimed about them.
- SIM-016.6 When a star dims for the first time, a circle marks it on the image and a row
  for it appears in a library panel beside the image. The marking does not rely on colour
  alone: each circle and each row carries a number. A star has three states, shown by the
  circle and by a mark in its row, which the page draws itself: after the first dip red with a
  cross, "jeden pokles, nepotvrdené"; after the second amber with a question mark,
  "kandidát"; after the third green with a tick, "opakovanie potvrdené". The green state
  confirms that the signal repeats regularly, not that there is a planet. Beside each circle
  stands the same symbol as in its row, also with labels off.
- SIM-016.7 Each library row shows, on its left, a small enlarged cut-out of the star (the real
  pixels, with the same dimming drawn on it at the same moments) and, on its right, the star's
  light curve being recorded live from the moment the row appears. When the star dims again, the
  dip appears in the curve at that moment. The eruption shows in the cut-out and the curve of its
  star as it does on the image.
- SIM-016.8 The light curve and the dimming on the image come from one state: a dip is in the
  curve exactly while the star is dimmed on the image, and a brightening exactly while it is
  brightened there, sample for sample. The recorded curve carries in addition a small
  illustrative scatter, seeded and the same on every run, clearly smaller than the shallowest
  dip; the picture and the cut-outs do not flicker with it, and the page says that it is
  illustrative. The curve's vertical axis is labelled as relative brightness with the
  exaggeration stated and has room above the level for the eruption and the scatter; the
  horizontal axis is time on the stated scale. All rows share one time axis so that the different
  periods can be compared.
- SIM-016.9 Choosing a star, by its row or by its marked circle, by pointer and by keyboard,
  highlights it on the image and opens its row where it stands; the rows are an accordion with a
  button for each and keep their order. At most one row is open; choosing it again, or the reset,
  closes it. The open row draws its light curve taller on the common time axis, still recorded
  live, and says in two or three sentences what the case of its star is, following its kind (an
  ordinary planet, the planet with a large moon and why its step changes, the planet with rings
  and its shoulders, the variable star and its two rhythms, the star that dims once and the two
  possibilities a single dip leaves) and its state; after one dip or two it says what is still
  missing. For the star that dims once it says that its dip may have been a single event that was
  no transit, or the transit of a planet with a very long year, and that one dip cannot tell them
  apart; once its eruption has begun, one sentence explains it. From 1024 px up the catalogue
  keeps its height: the other rows become slimmer and the controls do not move. Below that the
  open row makes the page longer. Nothing else shifts during a run.
- SIM-016.10 The page says that both the depth and the duration of the drawn dips are strongly
  exaggerated, and does not suggest that the run is one of the 27-day strips of TESS. The
  explanation says in plain words: why a regular repetition matters; that the period of the dips
  is the planet's year; that the depth tells the size of the planet compared with its star; and
  that other things can also dim a star, so a candidate must be confirmed. What the step of the
  planet with a large moon is, and that a star's own variation and a planet's dips can be told
  apart because they repeat differently, is said in the open rows (SIM-016.9). Statements about
  TESS and real discoveries carry sources. The page links to the page on planetary transits
  (SIM-005) and to the page on cut-outs (SIM-015).
- SIM-016.11 Playback controls (start, pause, resume, reset), the stated time scale, the
  label switch (PL-4.6) for the numbers on the image, and a stepped mode for reduced
  motion in which each step goes to the next change of state of any star, then to the end.
- SIM-016.12 Labels keep a fixed position relative to the thing they name.
- SIM-016.13 The image file respects the repository's size limit.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Dips within the run | each star its class: many (short), at least 3 (with the moon, with rings, variable), exactly 2, exactly 1 | from the seeded parameters |
| Scatter of a curve | the same on every run, at most 0.03 of the brightness, none on the picture | seeded |
| Curve against image | a dip or a brightening in the curve if and only if the picture shows it at that time | one state |
| Same seed | identical stars, periods, first moments and frames on every run | determinism |
| Chosen stars | each is one of the objects the detection returns for this image | no typed position |
| Each cut-out | pixel-identical to the image at the star, before the dimming is drawn | browser test |
| Typical real transit depth quoted on the page | published value | source recorded in the contract |

## Open points

- The image, the seven stars, the time scale (400 days at 1 s = 20 days) and the drawn depths
  are decided; see epic E2.9, A15, A28 to A30, A32, A43 to A47, A59 to A61 and A63.
- A later version could use real planet-hosting stars of the field with their published
  periods. Not part of this requirement.
