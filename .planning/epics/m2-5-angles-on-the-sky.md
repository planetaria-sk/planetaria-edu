# Epic E2.5: Angles on the sky (SIM-014)

Milestone: M2

Contract status: APPROVED 2026-12-05 by the owner, with the requirement file
`docs/requirements/simulations/sim-014-angles-on-the-sky.md`, the title "Uhly na oblohe" and
the address `angles-on-the-sky/`, under the batch rules.

## Scope

Revision 3 of the requirement (amendment A12) is the scope. Revision 2 is withdrawn.

A new page at `site/simulations/angles-on-the-sky/`, in three parts reached by a control of three
choices. The first two parts share one frame: a round horizon seen from a little above, the
observer in the middle, a landscape along the far rim, a dome over it, four letters on the rim,
and a grid of the horizon system on the half in front. Part 1 is by day (the 360, 180 and 90
degree steps, the Sun and the first-quarter Moon, four Moons at 45, 90, 135 and 180 degrees, and
the row of the phases). Part 2 is the same landscape by night, facing north (the Dippers, Lyra,
the Pleiades, a planet, and regions with an eyepiece view). Part 3 is a plain chart that compares
the smallest sizes. Beside the picture, always: the current angle in degrees, arcminutes,
arcseconds and milliarcseconds. Kind of content: mixed, labelled part by part; the landscape, the
observer and the drawings of the bodies are illustrations.

The work goes in stages with a STOP for the owner's eye after each. The first stage (this one) is
the common frame and part 1 (SIM-014.1 to .7), with the shared star catalogue. Parts 2 and 3
are not started before the owner's answer.

The page replaces the reserved page "Pripravujeme" at this address (its entry leaves the reserved
list). The parallax page is published (E2.6), so the link to it is a normal link.

NOT included (backlog): the later version of the requirement (looking around by dragging, one's
own place and time, measuring between any two stars); video files; an English locale.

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
- Revision 3: stage by stage, each ending in a STOP for the owner's eye. Rough is acceptable
  (the look of the landscape, the phone layout, the final strings); not acceptable even rough: a
  Moon lit on the wrong side, a body placed by hand where the projection can place it, a number
  without a source. No completion audit before the last stage is answered.
- Quick checks and this page's browser tests only, each as its own command.

## Decisions already made (owner and architect, 2026-12-06, from three sketches)

- Three parts, one control of three choices; parts 1 and 2 share one dome and one landscape.
- Everything drawn on the dome goes through one projection (SIM-014.4): an orthographic view of
  the sphere of directions from behind the observer and 10 degrees above the horizon; the
  horizon is a flattened ellipse, the 180 degrees in front solid, the 180 behind dashed.
- The star map, the projection mathematics, the separations and the sources of earlier revisions
  are reused; the presentation is rebuilt.
- The catalogue is the HYG database (CC BY-SA 4.0), one extract to about magnitude 6.5 under
  `site/assets/data/catalogues/`, loaded by shared code; the extract of Hipparcos is removed.
- The observer stands at latitude 48.7 degrees north; part 1 faces south, part 2 north.
- The Moon is placed on the ecliptic at the stated angle from the Sun; the tilt of its orbit is
  neglected and the model page says so.
- The Slovak names of the waxing phases: nov, dorastajúci kosáčik, prvá štvrť, dorastajúci
  Mesiac, spln.
- Pleiades photograph (part 2): Wikimedia Commons, CC0, Stephen Rahn; to be added in stage two.

## Decide and record

- The position of each Moon on the ecliptic, the date and the time of day of part 1.
- The tolerances of the validation table.
- Everything of parts 2 and 3 that the requirement leaves open, at their stages.

## Model

New pure code under `site/lib/physics/`: the dome projection, the grids, the face and phases of
the Moon, the shared catalogue reader; state in `site/lib/core/day-view.js`; drawing in
`site/lib/render/`. Model page `docs/models/sky-angles.md`.

## Acceptance criteria

- [ ] The page is served at `site/simulations/angles-on-the-sky/`; the home page lists it under
      "Simulácie"; the directory policy test lists the address.
- [ ] Stage one: SIM-014.1 to .7 each demonstrated by a named test or capture; the lit side of
      each Moon points at the Sun by a calculation, proved by a test per Moon.
- [ ] Stages two and three: SIM-014.8 to .16 likewise, at their stages.
- [ ] Validation table of the requirement complete: every reference with its source, the date it
      was opened and a tolerance with its reason; measured values in the handoff.
- [ ] Every dataset has a registry record and terms read at its source; the catalogue extract is
      rebuilt by a script from the full file named by address and checksum.
- [ ] The page states its kind of content, what is and is not to scale, what is composed, and its
      assumptions, near the picture.
- [ ] The label rule (PL-4.7) holds, proven by a test.
- [ ] The module fits 1440x900 and 1024x768 without scrolling, also with a wider font.
- [ ] Standard browser tests for this page: no console errors, every control, nothing shifts
      layout, subpath, four viewports, label switch, number format (chore c9).
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; completion audit by a fresh
      read-only agent after the last stage is answered. The complete gate in CI is run by the
      integrating session.

## Amendments (decisions made under the batch rules, and anything approved later)

- [x] A1 (owner, 2026-12-05, answering a question about SIM-014.10, whose target page did
      not exist): the parallax page is reserved with the mechanism of chore c2. Approved: the
      address `stellar-parallax/` and the title "Paralaxa hviezd". It gets its entry on the
      reserved list with a one-sentence description, its entry under "Pripravujeme" on the
      home page, and the directory and reserved-page tests, test first, one entry in each
      shared file. The address line of
      `docs/requirements/simulations/sim-013-stellar-parallax.md` is set to approved and
      nothing else in that file changes. The page on angles ends with the link to
      `../stellar-parallax/`. This replaces the scope sentence "The reserved-page list is
      not touched". Another session is removing the other reserved pages; when current main
      is brought in, this one reserved page stays listed.
- [x] A2 (decided), the side view. Each example has one enlargement of the height of its object,
  which draws an angle below 10 degrees as `10 degrees x (angle / 10 degrees)^0.1`; an example of
  10 degrees or more is drawn true. The drawn height follows the size slider alone and the drawn
  place the distance slider alone, so the drawing never contradicts a control. The scale statement
  gives the enlargement. Different examples are not to one scale. For a pair of stars the object
  is as wide as spans their separation at the distance of the first star, and the page says so.
- [x] A3 (decided), the ladder (SIM-014.4). Each sky field with a narrower step below shows that
  field as a mark, at least 4 pixels large (on the diagram of the phases an arc); the legend
  gives the factor. The zoom runs only between neighbouring steps with different fields, 0.8 s,
  evenly in the logarithm; with reduced motion it is one step. At arcminutes and arcseconds the
  field is shown twice, to the unaided eye and in a telescope.
- [x] A4 (decided), stars and values. Big Dipper: Dubhe with Merak (about 5 degrees) and with
  Megrez (about 10 degrees). Step 8: R Doradus, and the parallax of Proxima Centauri. Catalogue:
  Hipparcos, epoch J1991.25; the close pairs of Epsilon Lyrae are dated on the page and the
  separations of 2025 from the Washington Double Star Catalog stand beside them.
- [x] A5 (decided), controls and values. Size and distance from half to double the
  example, evenly in the logarithm. The table shows four significant figures, two for
  R Doradus. The latitude runs
  from 0 to 90 degrees north. The thick arc of one hour is centred on noon. The waxing Moon is
  lit on the right, as seen from the northern hemisphere.
- [x] A6 (decided), names. Units as in the model page; "uhlová milisekunda" and four of the
  eight names of phases were not found in the sources opened and are recorded choices.
- [x] A7 (decided), the reserved parallax page has a description of one sentence, as A1 says;
  the test that asked for two or three sentences has an exception for this one page. The page on
  angles draws no field of random stars.
- [x] A8 (decided, after the completion audit). The diagram of the phases has no ruler: it is a
  diagram of angles, which a bar of length would not measure (SIM-014.1 asks for a ruler in the
  sky view; every other view has one). The charts of the whole sky say that their scale holds
  from the middle outward only. An enlarged mark says that it is enlarged.
- [x] A9 (owner and architect, 2026-12-05, at the handoff). The waning phases are "ubúdajúci
  Mesiac" and "ubúdajúci kosáčik"; this replaces the choice of those two names under A6. The
  sentence that a larger dot is a brighter star stands only under a field that draws dots of stars.
  With it (decided): the sentence stands last in its legend, the legend of the two views of the eye
  begins "Tá istá obloha" to keep its length, and the name of the June path stands above its noon,
  clear of the name of the measured angle also where the view is low.
- [ ] A10 (owner, 2026-12-05, after reviewing the first build): revision 1 of SIM-014 is
  withdrawn: a side view of size and distance beside a sky view with a ruler, and eight
  presets. It is replaced by revision 2 of the requirement file (one view of the sky in
  perspective, a tour of ten steps). The scope, the decisions and the acceptance criteria above
  are rewritten for it. Nothing of the first build is published. Of the amendments above, A1
  holds, as do the catalogue, star choices and units of A4 and A6 and the phase names of A9;
  A2, A3, A5, A8 and the rest of A9 went with revision 1.
- [x] A11 (decided, revision 2; withdrawn with revision 2 by A12, and the Hipparcos extract by A13). Data: an extract of 1634 stars of the
  Hipparcos Catalogue to about magnitude 5, with the fainter members of the Pleiades the step
  needs, under CC BY-NC 3.0 IGO (registry record `esa-hipparcos-bright`); the Yale catalogue is
  not used because of its terms. Figures of 26 constellations are the page's own lines. Names
  of constellations from the Slovak Wikipedia list. Observer 19.5 degrees east; times of 15 and
  16 March 2027: 16:40 UT (steps 1 to 3), 17:30 (new to full Moon), 19:00 (steps 5 to 7), 02:00
  on the 16th (steps 8 to 10), 04:15 (waning Moon). Stereographic projection, true to scale in
  the middle; movement 2.5 s, evenly in the logarithm of the field, drawing back for a wide
  turn; the narrower field is marked while it lies in the view. Steps 9 and 10 are composed
  too and say so. The Sun and the Moon of steps 3 and 4 are enlarged and say so.

- [ ] A12 (owner, 2026-12-06, after reviewing the build of revision 2): revision 2 of SIM-014 is
  withdrawn. His review: a flight through a real sky across nine orders of magnitude does not
  work. Replaced by revision 3 of the requirement file, from three sketches: three parts (by day
  in a landscape, by night in the same landscape, a chart of sizes). The scope, the decisions and
  the acceptance criteria above are rewritten for it. Reused: the table of four units, the
  separations, the sources, the sky-position model, the catalogue code in shape. Edits listed in
  the Status below.
- [ ] A13 (decided, stage one; for the owner's eye). Data: the HYG database v4.2 (CC BY-SA 4.0,
  read on its page 2026-12-06); extract of 8920 stars to magnitude 6.5, record
  `hyg-bright-extract`, rebuilt by `scripts/build-star-catalogue.js`; the full file is named by
  address and checksum and not stored. Its right ascensions follow Hipparcos to 0.6 arcsec once
  proper motion is applied (the database does not divide the proper motion in right ascension by
  the cosine of the declination); the page applies the proper motion itself. Open: the terms of
  the upstream catalogues inside HYG are not restated by it (reported to the owner).
- [ ] A14 (decided, stage one). Place and time of part 1: 48.7 degrees north, 19.5 degrees east,
  15 March 2027 at 16:40 UT (17:40 CET), the Sun on the western horizon, the day of the first
  quarter (16:25 UT, U.S. Naval Observatory). The Moons at 45, 90, 135 and 180 degrees stand on
  the ecliptic, which at that hour and near the equinox rises 64.7 degrees over the southern
  horizon, so the Moon of 90 degrees is nearly overhead; the sketch drew a smaller tilt by hand
  and the page follows the calculation. The Sun and the Moons are drawn about ten times larger
  than they are and the page says so. Seas at published centres, drawn at 0.45 of the published
  diameters. Synodic month 29.53 days (NASA Moon Fact Sheet).
- [x] A15 (owner, 2026-12-06, after stage one). SUPERSEDED by A23. The date of part 1 was to be
  the evening of the winter solstice, 21 December 2026, at sunset; it was built so (Moons at
  23.9, 34.9, 23.9, 0.0 degrees altitude) and replaced the next day.
- [x] A16 (owner, 2026-12-06). WITHDRAWN by A23. The landscape was to be snow, with a measured
  contrast test of the labels. It was built and taken out again in its own commit; the landscape
  is the green one of stage one. The labels keep their dark pills, and the contrast of the labels
  of the night picture stays measured.
- [x] A17 (owner, 2026-12-06). The grid is on by default in the steps 360 and 180/90 and off in
  Sun-and-Moon and the phases, and by night on; the default holds until the learner touches a
  switch, then the choice holds until the reset.
- [x] A18 (owner, 2026-12-06). One rule for the Moon's face: the lit side points at the Sun on the
  picture and the face is fixed to it by the position angle of the bright limb; tested on Mare
  Crisium and Oceanus Procellarum, on the picture and in the row.
- [x] A19 (owner, 2026-12-06). Accepted as built: the orthographic dome, the lit side along the
  chord, the two-button choice of 180 and 90, a click on a phase of the row, the right-ascension
  proper-motion correction of HYG (recorded on the model page). The seas take centre and diameter
  from the IAU Gazetteer (USGS), which opened with plain requests and equals the earlier values.
  The terms of the catalogues upstream of HYG stay in the backlog.
- [x] A20 (owner, 2026-12-06). The control of three choices, parts 2 and 3 as in the sketches
  (`sketch-2-night.png`, `sketch-3-sizes.png`); the night picture states its date and hour and the
  lean of the pointer line (see A23 for the final ones). Requirement file edits, by the owner's
  instruction only; the list of A20 (SIM-014.1 snow, the winter solstice) was replaced by A23.
- [x] A21 (owner, 2026-12-06). The Pleiades photograph by Stephen Rahn (CC0, Wikimedia Commons)
  is added with a registry record and the credit, although none is required. Its scale is not
  stated by the author: measured by fitting seven catalogue stars (2.392 arcsec per pixel,
  residual 19 arcsec) and recorded on the model page.
- [ ] A22 (decided, stage two). Polaris's note gives the latitude, 48.7 degrees, as the
  requirement says; Polaris itself stands at 48.9 on that evening. The planet is Jupiter shown
  as its published range of sizes (30.5 to 50.1 arcsec), not for a date. Venus from circular
  orbits, five states at phase angles 0, 60, 90, 120 and 155 degrees, largest drawn 56.3 arcsec
  (published greatest 66.1 for the nearest approach, which is a nearly dark disc). The table of
  four units in part 3 shows the parallax of Proxima Centauri. The distance of the Pleiades is
  that of the description of the photograph on Commons (a source to improve is in the backlog).

- [x] A23 (owner, 2026-12-06, change of mind). The date is the autumn equinox, 23 September 2026,
  after two dates tried: 15 March 2027 as first built (the owner's note calls it 20 March, the
  equinox of March; the build used the day of the first quarter near it) and 21 December 2026 as
  first instructed in stage two. The reason for the final one: the Sun sets due west and the full
  Moon rises due east, both on the rim, and the path of the Moon is low (12.5, 17.9 and 12.5
  degrees at 45, 90 and 135 degrees), which the owner accepts. The page's figures, from its own
  model: Sun at azimuth 269.6 degrees at 16:33 UT (18:33 CEST); Moons at altitude 12.5, 17.9,
  12.5, 0.0 and azimuth 226.0, 179.6, 133.2, 89.6 (the architect's: 12.5, 17.9, 12.5 and 226, 180,
  134). The texts say that the Sun sets in the west. The Moons stand clear of the hills and
  conifers without a change of the landscape (a unit test at three sizes of the picture). The
  snow of A16 is withdrawn, with its day contrast test (its own commit). The night picture is the
  same date later that night: 20:45 UT, 22:45 CEST, the hour at which the pointer line drawn from
  Merak to Polaris leans closest to the sketch's 17 degrees on the picture while the Sun is below
  -18 degrees (16.9 on the picture, 10.2 on the sky; Dubhe at 20.8 degrees, in the sketch 20.7).
  About ten in the evening, the owner's estimate, would put the Dipper higher and the line at
  about 30 degrees; the page keeps the hour of the sketch and says so. The times are stated in
  Central European Summer Time (SELČ). Requirement file edits, by the owner's instruction only:
  SIM-014.5 names the date and the Sun setting due west; SIM-014.9 says that the night picture
  shows the same date later that night, at a stated hour. SIM-014.1 is unchanged.

- [x] A24 (owner, 2026-12-06, stage four, after he viewed stage three): the night picture is
  rebuilt exactly as the approved sketch; the architect's rule that everything on the dome goes
  through the dome's projection is withdrawn for it. (a) The dome, the landscape, the observer,
  the four letters and the horizon grid are kept. (b) The figures are flat charts, each a
  azimuthal equidistant chart (about a catalogue position) from catalogue positions, at ONE scale, the sketch's: 6.27 px per degree at
  820 px, scaled with the width; the Pleiades alone at 3 times. The two Dippers are one rigid chart
  centred on Dubhe (so that distances from Dubhe are true), with Polaris at the pole point, turned
  so that the line from Dubhe to Polaris leans 17 degrees to the right of the vertical; the hour at
  which the pointers lean by that angle on the real sky is found by a search over each minute of
  17:00 to 24:00 UT: 23 September 2026, 20:06 UT, 22:06 CEST (lean 17.03 degrees), stated under the
  picture. Lyra: north up, Vega at (575, 165) at 820 px, Epsilon as two dots side by side. The
  Pleiades: north up, Alcyone at (89, 302), eight named stars, "Plejády (3×)". Alcor is moved
  outward from Mizar along its true direction to 0.9 degrees (the sketch's); the text of region 2
  says so and the enlarged view shows the gap truly. (c) No planet: Jupiter leaves the picture, the
  list and the regions; four regions remain. (d) No catalogue field stars: twelve faint dots at
  fixed places proportional to the sketch's, stated as an illustration; the thinning rule of stage
  three goes with the field stars. (e) Type and colours as the sketch: no pills, regular weight,
  constellation names 12 px pale blue, star names 10 to 11 px near white, angles and region numbers
  in the accent, bold, dashed accent boxes; sizes scale with the picture, 10 px at least; a label
  without room is left out, never moved; the contrast test (4.5) is unchanged. (f) Under the
  picture three short lines: the date and hour; the flat charts at one scale placed on the dome;
  the Pleiades three times larger and the dots an illustration. The pole and Polaris, the lean and
  the rest moved to the explanation below the module. (g) Region views: the Pleiades in a round
  view with the Moon's disc and the 60 arcminute bar outside the circle, to the same scale;
  Epsilon Lyrae in one view (the two further views go): the wide pair at the left, 208 arcseconds,
  a small circle round each, each repeated as a large circle eight times larger, joined by a line,
  showing the close pair with its separation, the enlargement stated. (h) Day part: the doubled
  degree sign of the row of the phases is fixed ("45°°"; a page test that no text has two); at
  1024 to 1199 px the day picture keeps the proportions of 1440 (1.95 to 1): one line of the kind
  above the module, the scale and the assumptions directly under the picture, a narrower column on
  the right (23 rem), the grid switches in two columns beside the row of the phases; at 1024 x 768
  the picture is 598 x 307 px, the row of the phases ends at 750 px and the table at 618 px. The
  requirement file is amended by the owner's instruction, SIM-014.4, .9, .10 and .11, as listed.
  Accepted as they were: the flaky-test cause and fix; labels without room left out; the Pleiades
  photograph turned 17 degrees with north stated; the 2.4 arcsecond bar; Procellarum partly lit at
  135 degrees; the four minor points of the audit.

- [x] A25 (owner, 2026-12-07, last round, from the approved sketch of epsilon Lyrae, variant A):
  the small and large circles and the yellow lines of region 4 are replaced. From each star, as the
  tip, a beam (a triangle to the two tangent points on the round view; a gradient from 5 per cent
  to 30 per cent of a blue) opens into a round view, a filled disc a little lighter than the
  eyepiece with no outline, showing that star as its close pair at 8 times the scale, the short
  line between the two and its value; "zväčšené 8×" between the views, in the pale blue and not in
  the accent. On the left each star is two dots just touching in the direction of the position
  angle of its pair, by the same function (`pairDirection`) as the pair in the round view, tested
  for both stars. The name of the first star stands above its dots, that of the second below them.
  The text under the view says that each beam opens into an enlarged view and keeps the sentence
  that the two dots on the left are drawn farther apart than they are. The Pleiades: the disc of
  the Moon moves into the round eyepiece, to its dark area at the bottom right, clear of the
  dashed circle and of every star name (a unit test and a browser test at 1440, 1024 and 390), to
  the scale of the photograph; the bar of 60 arcminutes stays under the eyepiece. SIM-014.11 is
  amended by the owner's instruction only where it describes these two views.

## Status

Revision 3, stage two (parts 2 and 3 built, part 1 changed after review) is built on
`feature/angles-on-the-sky` and stands at the second checkpoint for the owner's eye. Not audited,
phone layout not reworked, not pushed and not merged.

Edits for revision 3: the requirement file replaced unchanged; main merged in (parallax page
published, reserved entries of both pages removed); the contract rewritten as above; the
Hipparcos extract, its registry record, `sky-stars.js`, `sky-tour.js`, `sky-view-scene.js`,
`perspective.js` (kept only as `directions.js`), the tour tests and the tour browser tests
removed; new shared catalogue, dome, grids, Moon face and day-view code with tests; the page
rebuilt; the model page rewritten.
