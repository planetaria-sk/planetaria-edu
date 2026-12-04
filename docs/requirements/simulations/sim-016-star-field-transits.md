# SIM-016 Od hviezdneho poľa k exoplanéte (From a star field to an exoplanet)

Status: APPROVED 2026-12-04 by the owner, as written.
Amended 2026-12-04 by owner instruction after the second review of the page: SIM-016.2, .3, .6,
.10, .11 and the reference values.
Amended 2026-12-04 by owner instruction on the larger window: SIM-016.3 (short periods, no
flicker); and on the choice of the window: SIM-016.3 (the source for hot Jupiters).

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `star-field-transits` (address approved by the owner 2026-12-04; permanent) ·
Baseline mode: none

Kind of content: Authentic observation with an illustration on top. The star field is a
real image from the TESS space telescope with a verified licence. The dimming of the
chosen stars, their periods and their light curves are an illustration: they are not
measurements of those stars, and the dimming is exaggerated enormously so that it can be
seen. The page says all of this near the picture.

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
- SIM-016.3 Six stars dim. Each has its own period and its own first moment of dimming,
  taken from a seeded generator, so that every run is identical. Their periods differ widely,
  one illustrative class each: two short ones of 10 to 13 days, standing for hot Jupiters, of
  which some complete an orbit "in as little as a few Earth days" (NASA Science, Exoplanet Watch
  glossary, https://science.nasa.gov/citizen-science/exoplanet-watch/exoplanet-watch-glossary/,
  opened 2026-12-04), and drawn no shorter so that they do not flicker; two of 20 to 100 days
  (super-Earths or giant planets farther out); one that dips exactly twice in the run; one of
  about a year (an Earth-like planet) that dips exactly once. No two first dips coincide and
  every star ends the run at normal brightness. The drawn depth follows the size of the planet
  in order, all exaggerated. No star flickers: at the default speed none is dimmed for more than
  about a quarter of the time, and none dips more than about twice a second.
- SIM-016.4 The dimming is drawn on the image as a partly transparent dark disc over the
  star for the length of the dip. The page says that this is an exaggeration: a real
  transit dims a star by about one percent or less, and cites that figure.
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
- SIM-016.7 Each library row shows, on its left, a small enlarged cut-out of the star
  (the real pixels, with the same dimming drawn on it at the same moments) and, on its
  right, the star's light curve being recorded live from the moment the row appears. When
  the star dims again, the dip appears in the curve at that moment.
- SIM-016.8 The light curve and the dimming on the image come from one state: a dip is in
  the curve exactly while the star is dimmed on the image. The curve's vertical axis is
  labelled as relative brightness with the exaggeration stated; the horizontal axis is
  time on the stated scale. All rows share one time axis so that the different periods
  can be compared.
- SIM-016.9 Choosing a row highlights its star on the image, and choosing a marked star
  highlights its row, by pointer and by keyboard.
- SIM-016.10 The page says that both the depth and the duration of the drawn dips are
  strongly exaggerated, and does not suggest that the run is one of the 27-day strips of TESS.
  The explanation says in plain words: why a regular repetition matters; that
  the period of the dips is the planet's year; that the depth tells the size of the
  planet compared with its star; and that other things can also dim a star, so a
  candidate must be confirmed. Statements about TESS and real discoveries carry sources.
  The page links to the page on planetary transits (SIM-005) and to the page on cut-outs
  (SIM-015).
- SIM-016.11 Playback controls (start, pause, resume, reset), the stated time scale, the
  label switch (PL-4.6) for the numbers on the image, and a stepped mode for reduced
  motion in which each step goes to the next change of state of any star, then to the end.
- SIM-016.12 Labels keep a fixed position relative to the thing they name.
- SIM-016.13 The image file respects the repository's size limit.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Dips within the run | each star its class: many, several (at least 3), exactly 2, exactly 1 | from the seeded parameters |
| Curve against image | a dip in the curve if and only if the star is dimmed on the image at that time | one state |
| Same seed | identical stars, periods, first moments and frames on every run | determinism |
| Chosen stars | each is one of the objects the detection returns for this image | no typed position |
| Each cut-out | pixel-identical to the image at the star, before the dimming is drawn | browser test |
| Typical real transit depth quoted on the page | published value | source recorded in the contract |

## Open points

- The image, the six stars, the time scale (400 days at 1 s = 20 days) and the drawn depths
  are decided; see epic E2.9, A15, A16, A23, A28 to A30 and A32.
- A later version could use real planet-hosting stars of the field with their published
  periods. Not part of this requirement.
