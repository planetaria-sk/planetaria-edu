# Chore: three fixes from the owner's review of the live site (SIM-003, SIM-005, SIM-007)

Contract status: APPROVED 2026-12-05 by the owner.

Status: Complete - 50fe5bd (v0.0.19), 2026-12-06

## Scope

Three fixes of published pages (owner, 2026-12-05, from the review of the live site). Branch
`fix/owner-review-2026-12-05`. Built on top of chore c9 (the number format as a visitor
setting): every measured value added or changed in a text goes through the formatter by a
placeholder, never typed into a locale string or page code.

1. **Cepheids and distance (SIM-007): the change of brightness is too hard to see.**
   - The two stars are brighter on the sky view and the swing between faintest and brightest is
     clearly visible at a glance, at every preset including the tenfold distance. The mapping
     from flux to drawn brightness stays one stated, monotonic function for both stars; it may
     be steeper and may be applied to the variation around each star's own mean, so that a
     distant star still visibly pulses. The page says that the swing on screen is exaggerated
     and that the true values are in the table.
   - If that is not enough for an obvious pulsation: the drawn disc may grow and shrink with
     the brightness by 10 to 20 percent in area. The page says this is a display aid.
   - Amend SIM-007.2, .6 and .10 for exactly this (fixed position; brightness, and optionally
     size within the stated range, as display aids; the statement).
   - Test first: a measurable minimum contrast between the drawn minimum and maximum of each
     star at each preset, stated in the test.
2. **Planetary transits (SIM-005): the dip looks like a vertical drop, and Saturn with rings
   looks like Jupiter.**
   - The curve stays computed from the overlap of the discs; nothing is reshaped by hand.
   - The time axis by default fits the chosen transit: about 1.5 times its total duration
     (including rings or a moon), centred, with round tick values. A switch restores the
     common time axis of the group for comparing durations. The axis never rescales during
     playback.
   - Marks on the curve at the contacts: where the rings (or the moon) first and last touch
     the star's limb, and where the planet does, each named in the legend, so that the shoulders
     of the rings and the step of the moon are identified.
   - A test that Saturn with rings and Saturn without differ as the model says (longer ingress,
     shoulders, deeper maximum) and that the difference is visible on the default axis, with the
     measured widths in px at 1440 and 390.
   - Examine how the logarithmic depth axis draws the first moments of ingress (the jump from
     the level to the first drawn value). If that jump makes the drop look vertical, propose a
     remedy that keeps one common, honestly labelled depth scale, with two captures, in the
     report. The depth scale is not changed without the owner's word.
   - Amend SIM-005.12 for the default time axis and the switch.
3. **Kepler's second law (SIM-003): no outline of an area before the planet has swept it.** In
   the comparison panel each area appears as it is swept. The final comparison is unchanged.
   Test first.

For each: the module still fits 1440x900 and 1024x768, also with the wider font of the CI
machine; labels keep fixed positions (PL-4.7); reduced motion is unchanged in meaning; a row
of buttons and the control under it keep the normal gap.

## Not in scope

Pushing, CI, merging, the whole browser suite and the full gate: they run later, in another
session. A change of the depth scale of SIM-005.

## Acceptance criteria

- [x] SIM-007: stars brighter, minimum contrast per star and preset tested; statement on the
      page; SIM-007.2, .6, .10 amended.
- [x] SIM-005: default fitted time axis, switch to the common axis, contact marks named in the
      legend, rings versus no rings test with widths at 1440 and 390; SIM-005.12 amended; the
      depth axis examined and reported.
- [x] SIM-003: no outline of an unswept area in the comparison; final comparison unchanged.
- [x] Numbers in texts through the formatter; locale strings listed for the owner's read.

## Amendments (approved mid-chore)

- [x] 2026-12-05 SIM-007: decision under the contract. The mean of each star is drawn by
  `0.5 + 0.3 x / (1 + x)` (x the root of the mean flux relative to magnitude 7) and the swing
  adds 0.6 of the scale for each magnitude brighter than the star's own mean. Over a pulsation
  each star changes by about 0.46 of the scale (before: 0.085) and by a factor of at least 2.0
  between faintest and brightest, at every preset. The optional size change of the disc was
  not needed and is not used. The SIM-007 requirement file was amended for this (owner's
  instruction in this contract).
- [x] 2026-12-05 SIM-005: decisions under the contract. (1) The fitted axis counts the rings
  whether they are shown or not, so that taking them off moves nothing and the dip of Saturn
  without rings is seen narrower on the same axis; it is centred on the middle of the whole
  transit (for the Moon that is not the planet's middle). (2) The ticks are the multiples of
  the first of 1, 2 and 5 times a power of ten that leaves at most 8 steps. (3) The switch is
  kept while another option is chosen, so that durations can be compared, and a reset puts it
  back. (4) The contacts marked are the first and last of the planet, of the rings and of the
  moon, in three shapes and three colours, named in a legend under the curve. This part is not
  in the SIM-005 requirement text; it follows the owner's instruction in this contract and is
  reported for the owner's confirmation. (5) The depth axis is untouched; see the report.

- [x] 2026-12-06 SIM-005 (owner's decisions on the report): (1) the common depth axis is the
  square root of the depth, from 0 to 2 %, labelled 0, 0.1, 0.5 and 1 %; the 0.02 % mark was
  left out because at 1024 x 768 it touched the 0. The page says what the axis is, that small
  dips are small and that the enlarged view (Earth with the Moon only, as before) shows them.
  (2) The contact marks and their legend are confirmed. (3) SIM-005.4 and .7 amended; .5 does
  not name the axis and is unchanged. (4) The moments of the computed curve are placed closer
  together at every contact (cosine spacing between contacts, 2400 in all), so that no step of
  the drawn curve is large; every value is still the overlap of the discs. (5) The star view
  20 px lower at 1440 x 900, the Cepheid mapping without the size aid, the Kepler fix and the
  keyboard order with the new switch are accepted.

- [x] 2026-12-06 ADDITION (owner, second reply): SIM-005, simulated measurements as an optional
  layer. A switch "Simulované merania" adds dots scattered about the computed curve, one per
  stated interval of time, from the seeded generator (identical every run and frame), appearing
  as the playback reaches them. A second control chooses the precision: a telescope on the
  ground and one in space, each with a typical photometric precision per measurement from an
  opened, quoted source (one level, labelled illustrative, if both cannot be sourced). The dots
  are named simulated in the chart's legend and in the page's statement of content, never
  observations or data. One sentence says the purpose: the dip of Jupiter stands out in both,
  the 84 ppm of the Earth is lost in the noise from the ground and shows only from space. The
  axis has room above the level for dots that scatter upward, the scale kept honest and
  symmetric about the level, and the page says what was done. With the switch off the page is
  exactly as before. SIM-005.4, .5 (if it names the axis), .7 and .10 are amended for it.
- [x] 2026-12-06 ADDITION (owner, second reply): SIM-007, the distance view becomes a map of
  three places on one stated logarithmic distance scale: the Milky Way with the Sun, the
  Magellanic Clouds, the Andromeda galaxy, drawn by the page and labelled as illustrations.
  Star A stays in the Milky Way; star B is placed in any of the three by a three-choice control
  and by the distance slider (range extended to Andromeda), which agree. Each place has a
  sourced distance with its published uncertainty. New presets: B in the Magellanic Clouds at
  the period of A; B in Andromeda at the period of A; "Hubblova hviezda V1" (31.4 d) in
  Andromeda. The table shows the factor by which B in Andromeda is fainter than A. Two or three
  sentences are added to the explanation (Leavitt's stars at one distance; Hubble's star), with
  sources. A validation row for V1 (the page's relation from the published period and mean
  apparent magnitude against the published distance of Andromeda, extinction neglected) if the
  magnitude can be sourced; otherwise the row is left out and the report says so. The drawn
  brightness with B in Andromeda keeps B visible and pulsing; the drawn values are stated in a
  test. SIM-007.2, .8, .9 and a validation row are amended for it.

- [x] 2026-12-06 decisions under the additions: (1) The two telescopes are both offered,
  both labelled illustrative: ground 0.004 mag (WASP), space 20 ppm in 6.5 h scaled to ten
  minutes (Kepler requirement). The sources were opened through a summarising fetch; this is
  said on the page and in `docs/models/planetary-transits.md`. (2) The dots are not drawn in
  the enlarged view (their scatter exceeds its 100 ppm scale); the switch is greyed there and
  a note says why. (3) Room above the level is 1 % on the same square-root scale, taken
  symmetrically; the dips are drawn smaller while the dots are on. (4) The validation row for
  V1 is left out: no opened source states its mean apparent magnitude. (5) The Magellanic
  place stood at the distance of the Large Cloud; corrected below.

- [x] 2026-12-06 round 3 (owner's corrections): (1) The middle place of the map is the Small
  Magellanic Cloud at 62.44 kpc (Graczyk et al. 2020), not the Large one; the preset, the texts
  and the sources follow. (2) The chart of the Cepheids is broken into two bands, one per star,
  when the means differ by more than 3 mag: 2 mag a band, one scale in both, the difference told
  in the gap; one band as before when they are close. (3) The place of B has a row of its own,
  wide enough for its longest name. (4) With the simulated measurements the depth axis is linear
  and fitted (rule in `docs/models/planetary-transits.md`), the mean of each hour is drawn, the
  caption says depths are then not comparable; the enlarged view is not used with them, and the
  Moon's step stays below the noise. (5) The two precisions were read again: the ground one is in
  the text of the paper; the 20 ppm of the space one could not be checked and is said so.
  (6) SIM-005.10 amended again. SIM-007.11 (one common axis for the chart) is NOT amended: the
  broken axis departs from its words, and the amendment waits for the owner's word.
  Amended afterwards by the owner's instruction at integration (SIM-007.11 now allows the
  broken axis).
- [x] 2026-12-06 the commit `e340714` is recorded in `.planning/DEVIATIONS.md`.


## Status
