# Backlog

> Deferrals recorded at decision time: what, why, target. Every new epic or chore begins by
> checking this file for items assigned to it.

## Deferred work

- **Branch and worktree wrapper scripts (2026-12-01)** - WORKFLOW currently uses raw git
  commands for worktree start and squash finish. Replace with guarded scripts. Target:
  a later tooling chore (retargeted 2026-12-03: not part of chore c2).
- **Release script (2026-12-01)** - tagging with a gate preflight. The gate and CI
  themselves are in chore c1. Target: a later tooling chore (retargeted 2026-12-03).
- **Registry validation (2026-12-01)** - a check that every file under `site/assets/` has a
  valid registry record, wired into the gate. Target: a later tooling chore (retargeted
  2026-12-03).
- **Typeface (2026-12-01, retargeted 2026-12-02)** - c1 uses the system font stack, and so
  does the first simulation (E1.1, owner decision). Choosing and self-hosting a typeface is
  an owner design decision, no longer tied to the first publication. Target: not scheduled.
- **Video frame export (2026-12-02)** - E1.1 proves that any frame can be reproduced; the
  export tool is not part of it. Target: a later chore.
- **English locale (2026-12-02)** - E1.1 is Slovak only, with no hard-coded string. Target:
  not scheduled.
- **Other planets, spacecraft trajectories and relay satellites for SIM-001 (2026-12-02)** -
  outside E1.1. Target: not scheduled.
- **Site icon (2026-12-02)** - E1.1 pages carry an empty inline favicon so that no request
  fails. A real icon is an asset and needs a record in `assets/registry/`. Target: not
  scheduled.
- **SIM-001 test gaps (2026-12-03)** - minor gaps from the second audit of E1.1; the page
  behaves correctly today. Target: a later chore on shared page layout
  (retargeted 2026-12-04, owner decision in chore c6).
  - (a) No test fails if the hidden copy that reserves the room of the orbital time-scale line
    becomes visible or is read by a screen reader.
  - (b) The browser test of the orbital speed cannot tell a frame driver that uses timestamps
    from one with a fixed step of 1/60 s, because the test browser runs at 60 Hz.
  - (c) The 2 s hold of "reply received" is not tested at 20 days per second.
- **Communication delay over the journey, SIM-002.10 (2026-12-03)** - the optional graph is not
  part of E1.2. Target: not scheduled.
- **Planetary orbits and burns in SIM-002 (2026-12-03)** - parking orbits, planetary gravity,
  departure and capture burns. Target: not scheduled.
- **Other transfers (2026-12-03)** - return flights, other planets, gravity assists and faster
  high-energy crewed trajectories. Target: not scheduled.
- **Shared simulation layout (2026-12-03)** - the page styles of SIM-001 and SIM-002 repeat each
  other (the frame rules are repeated a third time in `site/lib/ui/reserved-page.css`);
  moving them into the kit would touch SIM-001, outside E1.2. Target: a later chore on shared
  page layout (retargeted 2026-12-04, owner decision in chore c6).
- **Tooling hardening candidates (2026-12-02)** - found by the c1 completion audit. Target:
  the next tooling chore.
  - (a) A lint rule that catches `new Date()` and aliasing of `Math.random`, `Date.now` and
    `performance.now` (for example via `no-restricted-globals` or equivalent). The current rule
    only catches direct property access; a text-scan test covers `new Date()`.
  - (b) A test asserting that the manual preview ports (4173, 4174) and the browser-test ports
    (4373, 4374) differ.
  - (c) A test that the frame driver is the only module touching frame timestamps.
  - (d) A browser test of the formatter under a non-default browser locale.
- **Disabled buttons are 2 px wider (2026-12-03)** - the kit gives a disabled button a 1 px
  border that an enabled one has not, so the reduced-motion step button changes width when it
  is enabled. Nothing else moves. Target: a later chore on shared page layout
  (retargeted 2026-12-04, owner decision in chore c6).

- **Slug lines of two requirement files (2026-12-03)** - SIM-003 says `kepler-laws` and
  SIM-007 says `cepheid-variables`; the approved addresses are `kepler-second-law` and
  `cepheids-and-distance`. Requirement files are protected. Target: the architect corrects
  them.
- **Session-link guard: identifiers without a link (2026-12-03)** - the hooks look for the
  link only; a bare session identifier passes. Target: the next tooling chore.
- **Session-link guard: branch names and tag messages (2026-12-03)** - the hooks read commit
  messages and added lines, not the name of a pushed ref or the message of a tag. Target: the
  next tooling chore.
- **Session-link guard: commits made on GitHub (2026-12-03)** - a commit or merge made in the
  web interface passes no local hook. A check in CI would see it. Target: the next tooling
  chore.
- **Denylist scan and merge commits (2026-12-03)** - the pre-push scan for confidential terms
  reads `git log -p`, which shows no diff for a merge commit, so a line added only while
  resolving a merge is not scanned. Merges here are squashed. Target: the next tooling chore.

- **One-letter prepositions at line ends (2026-12-03)** - a platform-wide rule: a no-break
  space (written as its escape) after one-letter prepositions and conjunctions in locale text,
  with a test. Target: the next chore that touches the i18n layer.

- **Denylist scan and legacy-encoded text (2026-12-03)** - found by the c2 completion audit:
  the scan for confidential terms searches in the user's locale, where a byte that is not valid
  UTF-8 can hide the rest of its line. The session-link check reads bytes; the older scan was
  not changed, because reading bytes there would also change how it matches letters with
  diacritics in another case. Target: the next tooling chore (owner decision 2026-12-03: not
  part of chore c2; the architect writes the contract).
- **Session-link guard: other forms (2026-12-03)** - also not caught: the host without the
  slash that follows it, with a port or with a trailing dot; a percent-encoded link or one
  split over two lines; a UTF-16 file; the path of an empty file; an author name. Target: the
  next tooling chore.
- **Reserved pages: copy rules that rest on reading (2026-12-03)** - the test of the form of
  address misses imperatives, the plural and some pronouns, and no test can tell that a
  description promises a date. Target: the owner's copy pass.
- **Reserved pages link to two of three published simulations (2026-12-04)** - each reserved
  page links to the home page, SIM-001 and SIM-002, not to the Supernova Refsdal illustration
  published by epic E1.3. Target: the next epic or chore that touches the reserved pages.

- **Supernova Refsdal, computed version, and the move of the illustration (2026-12-03)** - a
  later version computes the images and delays from a documented simple lens model (kind:
  Scientific simulation) and takes over `site/simulations/supernova-refsdal/`; the
  illustration of epic E1.3 then moves unchanged to
  `site/simulations/supernova-refsdal-illustration/`, and each page links to the other
  (SIM-006, planned successor). Needs its own requirement. Target: not scheduled.
- **The page "Gravitačná šošovka" (2026-12-03)** - not part of E1.3; it can reuse the drawing
  parts of the Refsdal page. Target: its own requirement and epic (milestone M2, item 1).
- **Video files and an English locale of SIM-006 (2026-12-03)** - not part of E1.3. Target:
  with the video frame export and the English locale above.

- **Area-preserving dissection for SIM-003 (2026-12-03)** - form (b) of SIM-003.6: moving one
  sector onto the other without changing its area. Superseded on 2026-12-04: the owner replaced
  forms (a) and (b) by form (c), built in E1.4. Target: none.
- **Reserved pages and SIM-003 (2026-12-03)** - the reserved pages link to the two earlier
  simulations only, not to Kepler's second law (owner decision, E1.4). Target: the next chore
  that touches the reserved pages.

## Future topics (not scheduled)

Candidate subjects for later simulations, animations and articles, recorded 2026-12-01.
Shared physics models they would build on: celestial mechanics, light propagation and
lensing, photometry.

- Astronomical image analysis; citizen science (Galaxy Zoo); archival discoveries.
- Motion and expansion seen over time; gravitational lensing; angular size.
- Exoplanet detection and light curves; the point spread function.
- Solar magnetism; rover navigation and autonomy.
- Microgravity; the speed of light and communication delays; space medicine.
- Historical models of the universe; spectroscopy; women in astronomy.
- The distance ladder; the expanding universe; dark matter; space observatories.
- Geocentric and heliocentric models; galaxy rotation curves.

Later simulation candidates, not scheduled (owner, 2026-12-03):

- Stellar parallax: a split view. On the left the Earth, moved by the learner along its orbit
  around the Sun, with distant background stars and a nearer star joined to the Earth by a line
  of sight. On the right the view through a telescope, with the nearer star shifting against the
  background stars.
  Requirement drafted 2026-12-04 as SIM-013 (`docs/requirements/simulations/`), PROPOSED.
- The cosmic distance ladder as a set of modules or one module, form to be decided (one module
  for the whole ladder, or one per rung); the parallax and Cepheid simulations would be rungs.
- Solar eclipses and lunar eclipses, as two separate simulations (owner, 2026-12-04). Wanted
  precise, on real dates:
  - the regression of the nodes of the Moon's orbit, and the Saros cycle;
  - the eccentricities of both orbits, so that the apparent sizes of the Sun and the Moon
    change and a solar eclipse comes out total or annular as it really does;
  - several views at the same time, driven by one state: the orbits from above (flat); the
    orbits seen obliquely, at about 45 degrees, so that the tilt of the Moon's orbit and the
    moment it crosses the plane of the Earth's orbit (the node) are obvious; and the view from
    behind the Earth towards the Sun or the Moon, showing the Moon passing the node.
  Expected to be the hardest page to design: the layout of the view panels needs its own
  blueprint round before a requirement is written. Needs a lunar position model of documented
  accuracy, validated against published eclipse catalogues.

Further candidates, parked only (owner, 2026-12-04). No requirement, no address and no order
yet; every number below is to be taken from a source when a requirement is written.

- Cosmological redshift.
- The metric expansion of space.
- The cosmic microwave background and reionisation.
- The turnover of the angular diameter distance: beyond a certain distance, objects of the
  same size look larger again (relates to M2 item 6, angular size in the distant universe).
- Transits of Mercury and Venus across the Sun.
- Launch windows to the International Space Station, as orbital mechanics: why a launch is
  possible only for a short time each day, when the plane of the station's orbit passes over
  the launch site and lines up with the launch direction. The length of the Space Shuttle's
  daily window is to be checked in a source.
- Orbital inclination and the latitude of the launch site: why a direct launch cannot reach an
  inclination lower than the site's latitude without a costly change of plane.
- Meteors, three linked ideas: the physical size of the particle against the brightness of the
  meteor (a speck of dust, a pebble, a stone, a boulder); why meteors of different showers
  have different colours; and the radiant, why meteors of one shower appear to come from one
  point in the sky.

## From epic E2.7 (SIM-010, apparent retrograde motion of Mars)

- SIM-010, version two: real stars from a licensed star catalogue behind the path of Mars, in
  place of the illustrative star field. Why: a learner could then find the loop in the sky.
  Target: a later epic with an asset record and a verified licence.
- SIM-010, version two, also (owner, STOP 3 of E2.7): a filter of the list of oppositions by
  which other planets appear in the sky view (Jupiter, Saturn, both, none); and a switch that
  shows and hides the constellations in the sky view, their lines and their names in Slovak, on
  the real stars. The Slovak names and the line figures need a cited source. Target: the
  contract of version two.
- SIM-010: put the JPL Horizons reference data behind the accuracy sentence of the page into the
  repository, with a test that reproduces the stated figures. Why: today only the strings are
  tested; the comparison was run once outside the repository. The model page says how the
  figures were obtained. Target: a chore after E2.7.
- SIM-010: let the learner choose another planet than Mars (Jupiter with its moons is a page of
  its own). Target: with the requirement for a second version.
- SIM-010: video export of one apparition, and English copy. Target: the video and
  localisation milestones.
- SIM-010 on a phone with a wider font than the system's (checked with Verdana): the label of
  the 1st stationary point of the opposition of 8 December 1817 reaches 0.3 px past the sky
  view. Why: the side of a label is never made conditional. Target: the typeface decision.
- Unit tests that can pass 5 s on a busy machine: in the completion audit of E2.7, one test of
  `physics/kepler.test.js` ("equal steps of mean anomaly sweep equal areas") and one of
  `render/transfer-scene.test.js` ("keeps both orbits and every transfer ellipse inside the
  stage") timed out while browser tests ran beside them, and passed alone. Why: neither belongs
  to E2.7. Target: a test chore. Added 2026-12-04 (epic E2.2): in a gate run at a high machine
  load the same two timed out together with one test of `physics/extrema.test.js` ("longest
  one-way light time agrees with a brute-force scan") and one of `render/retrograde-top.test.js`
  ("Sun and Earth below, Mars above, at a constant offset over a full run"); the next run passed.

## From epic E2.8, image cut-outs (SIM-015), not scheduled (owner, 2026-12-04)

- Sorting or classifying the cut-outs, any machine learning, any second image. Target: a later
  version of SIM-015, which needs its own requirement.
- A choice of threshold by the learner. Target: a later version of SIM-015.
- Video files of the demonstration. Target: the video output work (PL-5.2).
- An English locale of SIM-015. Target: the English locale of the platform.

## From epic E2.3 (SIM-011, Jupiter's moons)

- SIM-011: shadows and eclipses of the moons (2026-12-04). Why: outside the contract; a moon in
  Jupiter's shadow is drawn as if lit. Target: not scheduled.
- SIM-011: a reproduction of Galileo's drawings with a registry record, other planets' moons,
  video files and an English locale (2026-12-04). Why: outside the contract. Target: not
  scheduled; video and English with the entries above.
- SIM-011: eccentricities and the mutual pull of the moons, to halve the largest error
  (Callisto, 0.44 radius) (2026-12-04). Why: half a radius is enough for what the page shows.
  Target: not scheduled.

## Tests flaky under load (noted in epic E2.8, 2026-12-04)

In one run of the gate on a loaded machine (load average about 15, other gates running) these
three unit tests hit Vitest's default timeout of 5000 ms; the unchanged rerun passed. No timeout
was raised. Target: a chore on test speed or timeouts, not scheduled.

- `tests/unit/physics/extrema.test.js`: "longest one-way light time agrees with a brute-force
  scan".
- `tests/unit/physics/kepler.test.js`: "equal steps of mean anomaly sweep equal areas".
- `tests/unit/render/transfer-scene.test.js`: "keeps both orbits and every transfer ellipse
  inside the stage".

## Weak tests of SIM-015, found by the completion audit of epic E2.8 (owner, 2026-12-04)

Target of each: a test chore on SIM-015, not scheduled.

- No browser test ties the rectangles drawn on the canvas to their positions; it checks only that
  the canvas changed.
- The start of the flight is checked in the browser for the first cut-out only.
- The border width of the chosen slot is collected by the highlight test and never asserted.
- Reset is reached by the Tab key in a test and never activated by keyboard.
- The subpath test of the page runs at one viewport only.
- The pixel test compares the canvases themselves, so a CSS filter on a cut-out would pass.
- The test that nothing claims machine learning matches only two Slovak word stems, not for
  example "neurónová sieť" or "AI".
- The test that no figure is typed by hand sees digits in a few files only, not figures written in
  words ("takmer milióna", "dva a pol dňa").
- The policy test of the facts checks only some of the quoted sentences of the facts table.
- No test asserts the wording on cut-outs and their purpose, or that the source markers [1] to [3]
  stand with the right statements.
- No test asserts the dark tag behind a number.
- In the shared label test the two assertions on the number of labels shown cannot fail for
  SIM-015, which starts with none.
- The test that the page is ready soon allows 8000 ms at a processor slowed four times, which does
  not show the absence of a noticeable wait.

## From epic E2.9, transits in a star field (SIM-016)

- A browser test that can pass its 5 s on a busy machine: in one full gate of E2.9 (load average
  about 14) the SIM-001 page was not ready in time in `sim001-controls.spec.js` ("a labelled
  slider, 10 d/s at first"); the next full gate passed. Why: not part of E2.9. Target: a test
  chore.

Not included in E2.9 (contract, owner 2026-12-04):

- Real planet-hosting stars of the field with their published periods. Target: a later version of
  SIM-016.
- A realistic transit shape with limb darkening, realistic noise in the curves beyond the
  illustrative scatter of A45, a search algorithm that finds the periods, any machine learning.
  Target: a later version of SIM-016.
- Video files of the demonstration. Target: the video output work (PL-5.2).
- An English locale of SIM-016. Target: the English locale of the platform.

Noted at the second review of E2.9 (owner, 2026-12-04):

- The shared playback controls leave the start button greyed at the end of a run, and it reads
  as "start" after the time slider was moved without starting. Left as they are in SIM-016.
  Target: a change of the shared kit, not scheduled.
- The colours of the three states of a star and of the symbol on their marks are defined in the
  stylesheet of SIM-016, as the shared styles have none suitable. Target: the shared colour
  variables, when another page needs state colours.

## From chore c6 (labels keep a fixed position)

- Remove `site/lib/render/fixed-label.js` (2026-12-04): it only re-exports `labels.js`. Why it
  stayed: SIM-010 and pages being built beside the chore import it. Then the policy test of
  SIM-010 can again name the module itself. Target: a chore after those pages are merged.

## From epic E2.2 (SIM-009, geocentric and heliocentric models)

- SIM-009 on real dates and real elliptical orbits (2026-12-04). Why: the page shows idealised
  models; the real motion of Mars is on the page of SIM-010. Target: not scheduled.
- SIM-009: the models of Tycho Brahe and of Kepler as views of their own, a second planet in
  the first scene, equants and eccentrics (2026-12-04). Why: outside the contract; the second
  planet was declined at STOP 1. Target: not scheduled.
- SIM-009: video files and an English locale (2026-12-04). Target: with the video frame export
  and the English locale above.
- A layout shared by all simulation pages (2026-12-04). Why: the owner keeps the three-column
  layout code in the stylesheet of the page of SIM-009 and asked for the shared template apart.
  Target: a chore of its own.
- SIM-009: with one model shown, the chart of the sky should keep at least its height with two
  models shown (owner, 2026-12-04; today 200 px against 296 px on wide windows). Target: not
  scheduled.
- SIM-009, weak test (audit of E2.2): the tests that the explanation claims no more than the
  requirement allows check only that certain phrases and sources are present. Target: a test
  chore on SIM-009.
- SIM-009, weak test (audit of E2.2): the drawing test of the thick dashed marks would pass if
  only one of the two arcs on the orbits were drawn; the layout test covers the data. Target: the
  same chore.
- SIM-009, weak test (audit of E2.2): the policy test of the validation of the idealised backward
  motion checks only that the model page names the page and the service of the real values.
  Target: the same chore.
- SIM-009, weak test (audit of E2.2): the policy test of the descriptions of the sources pins the
  strings and cannot show that they match the pages. Target: the same chore.
- SIM-009, missing test (audit of E2.2): the text of the link to Galileo's book is not pinned by
  a policy test. Target: the same chore.

## From chore c7, image cut-outs layout (2026-12-04)

- A disabled button of the shared kit gains a 1 px border (`site/lib/ui/base.css`), so a button
  grows by 2 px when it is disabled and what follows it in its row moves. Chore c7 removed this on
  the image cut-outs page at 1024 px and wider; below that width it remains there, and other pages
  with buttons that become disabled were not checked. Why: outside the chore. Target: a chore on
  the shared kit.

## From epic E2.4 (SIM-012, galaxy rotation curves)

- SIM-012, what epic E2.4 leaves out (2026-12-04): other galaxies; alternative theories of
  gravity beside dark matter; the gas as a separate part of the mass model; video files; an
  English locale. Target: not scheduled.
- SIM-012: show the measured points of the rotation curve with their uncertainties, if a data
  set can be had whose terms plainly permit it (2026-12-04). Target: not scheduled.
- README: the list of published pages does not name Jupiter's moons (SIM-011, v0.0.10), and its
  table of preview addresses does not give it either (seen 2026-12-04 while merging E2.4). Why:
  outside what the owner approved for this merge. Target: a docs chore.

## From epic E1.5 (Newton's cannon), 2026-12-05

- SIM-004, left out by the contract: a speed slider, an adjustable launch altitude, the Moon, the
  atmosphere, the rotation of the Earth, video files and an English locale. Target: not scheduled.

## From epic E2.1 (gravitational lens), 2026-12-05

- SIM-008, left out by the contract: an extended lens with four images, a three-dimensional side
  view, time delays, video files and an English locale. Target: not scheduled.

## From epic E1.6 (SIM-005, planetary transits)

- SIM-005, what epic E1.6 leaves out (2026-12-05): limb darkening, noise, the impact parameter;
  a search for transits in data; video files; an English locale. Target: not scheduled.
- SIM-005: open the paper of Mahajan et al. 2024 on GJ 1214 b itself; the values stand on the
  NASA Exoplanet Archive. Why: the page of the paper did not open (2026-12-05). Target: the next
  chore on this page.

## From epic E1.7 (SIM-007, Cepheids and distance), 2026-12-05

- SIM-007, left out by the contract: the Leavitt mode (period against brightness for stars at one
  distance), extinction, other bands, video files and an English locale. Target: the Leavitt mode
  in milestone M2, the rest not scheduled.
- SIM-007: one shape and one range of light curve serve every period. Why: simplification stated
  on the page. Target: a shape that changes with the period, from a published description.
- SIM-007: on narrow windows the chart is small for curves of 0.8 mag on an axis of 8 mag, and
  during a run the two curves and their labels crowd each other. Why: one axis for all presets was
  preferred. Target: with the Leavitt mode.
- SIM-007: the pulsation of the points on the sky is subtle (the opacity of a default star goes
  from about 0.49 to 0.58), and a star of 14 mag is nearly invisible. Why: one monotonic mapping
  has to hold the whole range of the page. Target: not scheduled.

## From epic E2.5 (angles on the sky), 2026-12-05

- SIM-014, later version of the requirement: looking around by dragging, a place and time of the
  learner's own, measuring between any two stars; video files and an English locale. Target: not scheduled.
- SIM-014: the terms of the catalogues inside the HYG database (Hipparcos under CC BY-NC 3.0 IGO,
  the Yale Bright Star Catalogue) are not restated by HYG, whose own licence is CC BY-SA 4.0.
  Target: the owner's decision.

## From chore c9 (number format setting), 2026-12-05

- The switch of the number format: a control, and what a page already open does on a change (it
  reads the setting once, at its start). Target: the new site shell.
- With the comma, lists of numbers set apart by commas read less well ("0,07°, 0,2°"), and the
  reference marks "1,2" of the page on Supernova Refsdal look like a number. Target: the copy
  pass or the chore of the switch.
- `docs/standards/i18n.md`, rule 3, says dates are formatted with `Intl`; `lib/i18n/date.js`
  composes them from the locale file on purpose. Found beside the sentence this chore changed.
  Target: the owner's next change of the standard.

## From epic E2.6 (SIM-013, stellar parallax), 2026-12-05

- SIM-013, left out by the contract: the proper motion of the star, real star fields behind it,
  other distance methods, video files and an English locale. Target: not scheduled.
- SIM-013: radio networks (very long baseline interferometry) measure parallaxes more precisely
  than the four instruments of the page; the explanation says so. Why: SIM-013.14 names four
  instruments. Target: not scheduled.
- SIM-014: the distance of the Pleiades (444 light years) comes from the description of the
  photograph on Wikimedia Commons; a primary source (Gaia) is better. Target: the audit.
- SIM-014: the row of phases ends below the first screen at 1440x900 and at 1024x768 with the
  wider font (about 1010 and 1030 pixels from the top). Why: the dome, its banner and its notes
  take the height. Target: the phone layout rework or the audit.
- SIM-014: Venus is computed on circular orbits, so its largest drawn diameter is 56.3 arcsec
  against 66.1 published. A model with real orbits would close the gap. Target: not scheduled.
- SIM-014: the proper names of stars in the eyepiece come from the catalogue, not from the locale
  file. Target: the copy pass.
- SIM-014: part 3 at the phone width, the eyepiece at the phone width and the keyboard route to
  the boxes of the regions on a narrow picture are not reworked. Target: the phone layout rework.

## From chore c10 (SIM-005 simulated measurements), 2026-12-06

- SIM-005: find a source that can be opened and quoted for the photometric precision of a space
  telescope. The Kepler design value of 20 ppm in 6.5 hours is on the page as unverified and
  illustrative (the abstract of Koch et al. 2010 does not hold it, and the text of the PDF could
  be read only in part). Target: not scheduled.

## From chore c11 (slow unit tests), 2026-12-06

- Many render and state tests still make one `expect` call per element of a long array
  (`star-field-state`, `retrograde-state`, `earth-mars-state`, the scene tests of the pages).
  They are fast enough now (each file under 2.5 s with coverage, even with the other files
  running); a reduction to one assertion per array would cut them further. Target: when one of
  them goes over 1 s.
- `kepler-scene.test.js` (1.7 s) and `star-field-state.test.js` (2.4 s) are within the aim on an
  idle machine and were left as they are; on a busy machine their slowest tests take 1.3 s.
- The curve of a system with rings costs about 0.1 ms a point (2400 points). The common time
  axis of a group is asked for with the curve; a state without the curve would need a change of
  `transit-state.js`, which this chore did not make. Target: not scheduled.

## From SIM-022 round 6, owner idea 2026-12-08

- A glossary of terms for the platform (first entries: absolútna magnitúda, zdanlivá magnitúda, modul
  vzdialenosti, červený posun) and a section of formulas, to which the modules link instead of explaining a
  term again in each example. Target: not scheduled.
