# Epic E2.6: Stellar parallax (SIM-013)

Milestone: M2

Contract status: APPROVED 2026-12-05 by the owner, with the requirement file
`docs/requirements/simulations/sim-013-stellar-parallax.md`, the title "Paralaxa hviezd" and
the address `stellar-parallax/`, under the batch rules.

## Scope

A page at `site/simulations/stellar-parallax/`. As the Earth goes around the Sun, a nearby
star shifts against the distant stars behind it. A view from above shows the Sun, the
Earth's orbit, the star and the line of sight; a telescope view shows the star among the
background stars and the path it traces in a year. The learner sets the distance, from the
nearest star outwards, and chooses the instrument that measures: telescopes on the ground,
Hipparcos, the Hubble Space Telescope, Gaia. The page shows how far each can measure. Kind
of content: Scientific simulation; the background stars are an illustration.

The address is reserved by the epic for angles on the sky (E2.5), which may or may not be
on `main` when this epic starts. If the reserved page is there, this epic replaces it and
takes its entry off the reserved list. If it is not there yet, this epic creates the page;
the integrating session removes the reserved entry when both branches meet.

NOT included (backlog): the star's own motion across the sky (proper motion); real star
fields behind the star; other distance methods; video files; an English locale.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`, with these changes
(owner, 2026-12-05):

- The building session does NOT push a CI branch, does not run or wait for CI, and does not
  merge. The complete gate runs later, once for several finished pieces, in the integrating
  session.
- Stop rule: a command refused because of its form (a chain, a loop, a check joined to a
  commit, an inline program) is repeated in the plain form, as separate commands. A plain,
  single command refused twice means stop and report. A refusal is never worked around by
  other means.
- Web sources are read in a plain form: one simple request per source saved to a file in the
  scratch directory and read with the Read tool, or the read-only web-fetch agent.

## Decisions already made (owner and architect, 2026-12-05)

- Layout: several views. Left: the view from above and the telescope view side by side.
  Right, from the top: playback, the position of the Earth in the year, the distance slider
  with the instrument limits marked on it, the star presets, the instrument presets, the
  table of values. The explanation and sources full width below.
- The distance slider is logarithmic and starts at the nearest star, about 4 light years
  (owner). Its upper end lies beyond the largest of the four instrument limits, so that
  every limit is seen on it.
- The four instruments are those of SIM-013.14, in that order.
- Proper motion is not shown.
- Angles use the units, symbols and Slovak names of the page on angles on the sky
  (SIM-014); if that page is on `main`, reuse its unit formatting without changing it.

## Decide and record

- The instrument limits. For each of the four: a published figure for the precision of its
  parallaxes, from a source you open (the mission's own documentation or a review), and the
  rule that turns it into a distance, stated on the page (for example: the distance at
  which the uncertainty is one tenth of the parallax). One rule for all four. **Nothing is
  typed from memory.** If no figure can be opened for an instrument, that preset is left
  out and the page says nothing about it; if fewer than two remain, stop and report.
- The preset stars: four to six real nearby stars with published parallaxes from a source
  you open, spread over the range, the nearest among them; and at least one star that a
  ground telescope could not measure but a satellite can.
- The comparison of SIM-013.8 that a learner can picture, computed on the page.
- How the telescope view is magnified when the shift is small (SIM-013.7): stated steps,
  with the scale bar following.
- How the measurement uncertainty is drawn against the shift (SIM-013.14), and the wording
  of "can be measured" and "cannot be measured" in the table.
- The history of SIM-013.11: who first measured a stellar parallax, when and of which star,
  from a source you open.
- The time scale of the year's motion; the steps of the reduced-motion mode.
- Units and precision of the table.

## Model

New pure code under `site/lib/physics/`: the parallax from the distance; the apparent
offset of the star for a position of the Earth and an ecliptic latitude of the star; the
yearly path; the distance limit of an instrument from its precision and the stated rule.
The Earth's position comes from the platform's existing orbital code where it fits; a
circular orbit of 1 au is acceptable if the page says so. Model page in `docs/models/`.

## Acceptance criteria

- [x] The page is served at `site/simulations/stellar-parallax/`; the home page lists it
      under "Simulácie"; the address is not on the reserved list; the directory policy test
      lists the address.
- [x] SIM-013.1 to .14 each demonstrated by a named test or capture.
- [x] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [x] Every instrument limit on the page traces to a quoted sentence or table entry of a
      source that was opened.
- [x] The page states its kind of content, what is and is not to scale, and its
      assumptions, near the picture.
- [x] The label rule (PL-4.7) holds, proven by a test; in the ready state and in each
      preset no two labels lie on each other.
- [x] The module fits 1440x900 and 1024x768 without scrolling, also with reduced motion and
      with a wider font; a row of buttons and the control under it are separated by the
      normal gap.
- [x] Standard browser tests for this page: no console errors, every control, playback,
      nothing shifts layout, everything stays in frame, subpath, four viewports, label
      switch, reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; completion audit by a
      fresh read-only agent. The complete gate in CI is run by the integrating session.

## Amendments (decisions made under the batch rules, and anything approved later)

Decisions of the building session, 2026-12-05. Sources, quoted sentences and validation:
`docs/models/stellar-parallax.md`.

- A1, the rule of the limits: the distance at which the typical (mean or median) published
  parallax uncertainty is one tenth of the parallax, `d = 1 / (10 sigma)`. Where a source gives
  a range or several samples, the larger value is used. sigma: optical telescopes on the ground
  1.14 mas (arXiv:1706.00709), Hipparcos 0.97 mas (Perryman et al. 1997, Table 2), Hubble
  0.045 mas (arXiv:1801.01120), Gaia 0.03 mas (arXiv:2012.03380). All four instruments have a
  source. Radio interferometry is named in the explanation as far more precise and is no preset.
- A2, the preset stars: Proxima Centauri, 61 Cygni A, delta Cephei and RS Puppis from Gaia DR3,
  Vega from the Hipparcos catalogue (VizieR). delta Cephei and RS Puppis cannot be measured from
  the ground or by Hipparcos under the rule and can by Hubble and Gaia.
- A3, the comparison of scale: how far the star would be if the orbit of the Earth had a radius
  of 1 cm, computed for the star shown (2.7 km for Proxima).
- A4, magnification: powers of ten, the largest that keeps the greatest parallax shown within
  0.45 of the half width of a field of 2 arcsec half width; the factor is written in the view and
  the scale bar, half the half width, follows (1, 0.1, 0.01, 0.001 arcsec).
- A5, uncertainty: a circle of radius sigma around the star at the scale of the view, the star
  then drawn as a small point; under 3 px of radius the circle is left out and a sentence says
  that the uncertainty is smaller than the mark of the star. The table says "dá sa zmerať" when
  the parallax is at least ten sigma, otherwise "nedá sa zmerať".
- A6, history: Bessel, 1838, 61 Cygni, 0.314 +- 0.020 arcsec, from Reid and Menten 2020
  (arXiv:2009.11913).
- A7, time: a year in 12 s, a month a second, counted from the position of the Earth towards the
  star; the page opens at 3 months. Reduced motion: steps through 0, 3, 6, 9 and 12 months.
- A8, table: distance in pc and light years, parallax and the largest shift over six months
  (2p) in arcseconds, to three significant figures; the smallest measurable parallax in
  arcseconds and the reach of the instrument in pc and light years, to two, because the
  precisions are published to no more; the verdict in words. The light year is c times a Julian
  year (JPL, Astrodynamic Parameters).
- A9, model: a circular orbit of 1 au, stated on the page; no proper motion. The distance slider
  runs from the nearest preset (1.302 pc) to 10 000 pc.
- A10, layout: on wide windows the column of controls stands beside the header and the views, so
  that it has the whole height; the time scale is stated under the views.
- A11, the page links `../angles-on-the-sky/`, the page of epic E2.5, which was not on `main`
  when this branch was built: until it is, that link leads to no page.

Instructions of the owner after the review of the handoff, 2026-12-05:

- A12, replaces the drawing of A5: the uncertainty is a disc filled with the colour of its star at
  50 per cent opacity, with a thin outline, under all four instruments, so that it reads as the
  area in which the star lies. Where it would be smaller than the mark of the star, the sentence of
  A5 stays. Built so that names, paths and the scale bar stay readable: lines and the point of the
  star lie above the disc on a dark edge; names and notes have a dark ground while discs are
  drawn; the field leaves room for the largest disc (half the field 0.49 of the view, 0.31 of its
  height with two stars). Near a pole of the ecliptic the disc of a far star measured from the
  ground can reach under the magnification note, and two such discs can overlap.
- A13, replaces A11: the address `angles-on-the-sky/` is reserved (title "Uhly na oblohe" and
  address approved by the owner; one sentence of description, draft wording), seed 20261219,
  listed on the home page under "Pripravujeme". The link of this page leads there and reads
  "Uhly na oblohe (pripravujeme)".
- A14, accepted as built: the rule of the limits and its four values with their statement on the
  page; two significant figures for the reach; "nedá sa zmerať" with the rule beside the buttons;
  the name of the star lying on its path at moments; a circular orbit of 1 au, stated.

## Status

- 2026-12-05: built on `feature/stellar-parallax`, completion audit done and its findings
  addressed.
- 2026-12-06: complete. Squashed into 0d6f0d1 (v0.0.18) with its page adapted to chore c9, and
  merged after the complete gate was green in CI (run 47638972699).
