# Epic E2.2: Geocentric and heliocentric models (SIM-009)

Status: Complete - 5a12fc8 (v0.0.8), 2026-12-04

Milestone: M2 · Item 2

Contract status: APPROVED 2026-12-04 (owner approval)

This epic runs in an implementer session in parallel with other epics. Read the section
"Working beside other sessions" before anything else.

## Scope

A page at `site/simulations/geocentric-heliocentric/` that replaces the reserved page at
the same address. Two scenes:

1. **Mars: the loop.** The heliocentric and the geocentric model side by side on one
   clock, with a shared strip of sky showing that both give the same direction to Mars.
2. **Venus: the phases.** The heliocentric model and Ptolemy's arrangement side by side,
   with a telescope view of the disc of Venus as each predicts it, beside what was
   observed.

Kind of content: Scientific simulation of idealised models with circular orbits in one
plane. It is not a reconstruction of historical tables, and says so.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Real dates and real elliptical orbits (that is the page on the retrograde motion of
  Mars, SIM-010, to which this page links).
- The models of Tycho Brahe and of Kepler as views of their own; a second planet in the
  first scene; equants and eccentrics.
- Producing video files; an English locale.

Build the first scene whole before the second: after the first scene the page is complete
and could ship without the second.

## Learning goal

Mars sometimes appears to stop and move backwards on the sky. A model with the Earth in
the middle explains this with a circle carried on a circle. A model with the Sun in the
middle explains it simply: the faster Earth overtakes Mars. Both explain what is seen of
Mars. What told the old arrangement apart from the new one was something else: the phases
of Venus, seen through a telescope.

## Requirements covered

- `docs/requirements/simulations/sim-009-geocentric-heliocentric.md` (revision 2):
  SIM-009.1 to .19.
- `docs/requirements/platform.md`: PL-3, PL-4 (including PL-4.6), PL-5.2 (reproducible
  frames only), PL-6, PL-7.
- The label rule: a label keeps one fixed position relative to the thing it names for the
  whole run; it never changes sides or jumps to avoid another. Do not use the part of
  `site/lib/render/labels.js` that chooses between positions.
- `docs/standards/scientific.md`, `visual.md`, `i18n.md` in full; `assets.md` only if a
  reproduction of Galileo's drawings is approved.
- ADR-0001, ADR-0002.

## Dependencies

- Merged on main: the page on the retrograde motion of Mars (SIM-010), as the reference
  for the view from above, the sky strip, the marking of the backward interval and the
  planet symbols; the constants and the planetary elements (for the radii and periods, with
  their sources); the clock, the formatter, the shared kit, the seeded star field, the
  reserved-page list (this epic removes the `geocentric-heliocentric` entry).

## Scientific model

New pure code under `site/lib/physics/` (SI units internally), with a model page in
`docs/models/`. Circular, coplanar, uniform motion; the two radii and two periods of each
scene come from the shared data with their sources.

1. **Outer planet (Mars).** Heliocentric positions of the Earth and Mars. Geocentric
   construction: the deferent turns with the period of Mars, the epicycle with the period
   of the Earth, the epicycle's radius to the deferent's as the Earth's orbital radius to
   that of Mars. The direction from the Earth to Mars in each; the two are identical.
2. **Stationary points and the backward interval** for the idealised model, analytically
   or numerically with a stated precision.
3. **Inner planet (Venus).** Heliocentric positions of the Earth and Venus. Ptolemy's
   arrangement: the centre of the epicycle on the line from the Earth to the Sun, the
   epicycle's radius to the deferent's as the orbital radius of Venus to that of the
   Earth, the whole epicycle between the Earth and the Sun. State the deferent's size used
   and why it does not matter for the result.
4. **Phase and apparent size** of Venus in each model: the lit fraction from the angle Sun
   - Venus - Earth, the apparent size from the distance.

## Scale and exaggeration statement

In the model views the circles and positions are to scale with one another within each
view; the bodies are enlarged. The sky strip is a chart of directions. The discs of Venus
in the telescope view are drawn far larger than they appear, on one common scale. The
star field is an illustration. All of this is said near the picture.

## Surfaces and states

Layout consistent with the published simulations: title, kind and scale lines; the scene
switch; the two model views side by side at 1024 px and wider, stacked below; the third
view (the sky strip, or the telescope view) under them; controls; the data panel; the
explanation as a full-width block.

Controls: the scene switch; play, pause, resume, reset; speed of time; scrub; in the first
scene a switch for the trace of Mars and the choice of showing one model enlarged or both;
the label switch.

Panel rows (units and precision proposed at STOP 1). First scene: time since the start in
days, the angle between the Sun and Mars as seen from the Earth, forwards or backwards.
Second scene: time since the start, the angle between the Sun and Venus as seen from the
Earth, and for each model the lit fraction and the apparent size relative to its largest.
No calendar date is shown.

States: for each scene ready, running, paused, finished; first scene: before, during and
after the backward interval, trace on and off, one model enlarged; second scene: Venus on
the near side, at its greatest angle from the Sun, on the far side; labels off; reduced
motion (stepped through the named moments of each scene).

## Acceptance criteria

- [x] The page is served at `site/simulations/geocentric-heliocentric/`; the entry is
      removed from the reserved list; the directory policy test lists the same addresses;
      the home page moves the link from "Pripravujeme" to "Simulácie".
      Proof: f0038bc, 083eb93; reserved-pages.test.js, landing-sim009.spec.js.
- [x] SIM-009.1 to .19 each demonstrated by a named test or capture.
      Proof: the table of the completion audit of 2026-12-04; the sim009 specs and unit tests, the captures of states 01 to 18.
- [x] First scene: a test fails if the two models give different directions to Mars; the
      backward interval is marked from one computed state in all three views.
      Proof: models-state.test.js "is the same in both models", models-mars.test.js "is drawn in all three from the same samples".
- [x] Second scene: the greatest angle of Venus from the Sun is the same in both models;
      the lit fraction in Ptolemy's arrangement never exceeds one half; the strip of phases
      is computed.
      Proof: venus-phase.test.js; models-venus.test.js (state) "the values of the strip".
- [x] The explanation claims no more than SIM-009.9 and .18 allow, each historical
      statement with a source opened by the implementer.
      Proof: policy "claims no more than SIM-009.9" and "than SIM-009.17 and .18"; sources opened 2026-12-04.
- [x] The label rule holds: each label's offset from its anchor is constant over a run.
      Proof: models-mars.test.js, models-venus.test.js and the browser surveys of sim009-page and sim009-venus.
- [x] Validation table of the requirement complete, every reference with its source, the
      date it was opened and a tolerance with its reason.
      Proof: docs/models/circular-models.md; circular-models, circular-retrograde and venus-phase tests.
- [x] Standard browser tests: no console errors, controls and sliders work,
      start/pause/resume/reset, the scene switch, panels do not shift layout, everything
      stays in frame, subpath, four viewports, label switch, reduced motion.
      Proof: sim009-page, -controls, -panel, -venus, -subpath and -frames specs at the four viewports.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a fresh
      read-only agent.
      Proof: CI run 47357511149; the audit of 2026-12-04. From the second screenshot checkpoint
      on, A19 replaced the local full gate.

## Working beside other sessions

Other implementer sessions are working at the same time.

- You work only in your own worktree and branch. You never switch, reset or clean the
  primary checkout, and you never touch another worktree. Never start a gate in the
  primary checkout unless you are in the middle of your own merge there, and never chain a
  commit after a gate in one command.
- Shared files that several epics edit: `site/lib/ui/reserved-list.js`, the home page and
  its locale file, `tests/unit/policy/*`, `tests/browser/landing-*.spec.js`, `README.md`,
  `CHANGELOG.md`, `.planning/MILESTONES.md`, `.planning/BACKLOG.md`. Keep your changes to
  them minimal and local to your entry.
- Do not edit `site/lib/render/labels.js`; a chore is changing it.
- Before your squash for CI, and again before the merge: bring the current `main` into your
  branch (a merge commit on your branch, never a rebase), resolve conflicts so that the
  other sessions' entries survive beside yours, and re-run the full gate.
- Only one session merges into `main` at a time. Before any commit on `main`, check that
  the primary checkout is clean and that `main` has not moved since you last looked.
- The tag for this epic is the next free PATCH tag at the time of your merge.

## Amendments (approved mid-epic)

Contract and requirement: APPROVED. Owner message of 2026-12-04: "The owner APPROVES this
contract and the requirement file
docs/requirements/simulations/sim-009-geocentric-heliocentric.md (revision 2, with the
Venus scene) as written."

STOP 1: APPROVED. Owner message of 2026-12-04: "STOP 1 of epic E2.2: APPROVED by the owner,
with the answers below. The architect read the whole plan." The two findings of the plan are
accepted: the lit fraction in Ptolemy's arrangement depends on the size of the deferent, and the
relative apparent size of Venus is the same in both models.

Where an item below differs from the text above, the item holds.

- [x] 2026-12-04 A1 (decision, with an owner instruction to amend the protected requirement
      file) The deferent of Venus is half the radius of the Sun's circle (D = 0.5 R), and the
      page says what depends on that size. SIM-009.15 is amended; the bound of one half is
      tested for several sizes.
      Proof: 33b4dc9, 814ca43; requirement amended in 6cdde28; venus-phase.test.js "is never lit more than half", policy "one value of apparent size, and what the deferent decides".
- [x] 2026-12-04 A2 (change of the panel rows; owner instruction to amend SIM-009.14) The
      second scene has ONE row for the apparent size, "Zdanlivá veľkosť", with the note that
      both models give the same value and that the difference is in the phases. The two discs
      keep their common size scale. Rows of the second scene: time since the start, angle
      between the Sun and Venus, lit fraction for each model, apparent size.
      Proof: 814ca43; requirement amended in 6cdde28; sim009-venus.spec.js "shows the values of both models".
- [x] 2026-12-04 A3 The window of the first scene is 300 days with one loop.
      Proof: 1dc15b6; models-state.test.js "lasts 300 days with the opposition in the middle".
- [x] 2026-12-04 A4 Sky strip: the star band with the moving point and the backward arc, and
      under it the trail with time running upward, with the sentence that height there means
      time.
      Proof: 5ff4c4e, 22421d8; models-mars.test.js, policy "scale and simplifications near the picture".
- [x] 2026-12-04 A5 (owner instruction to amend SIM-009.10) The motion row reads "priamy
      pohyb", "spätný pohyb" or "zastávka" (within 0.5 d of a stationary point).
      Proof: 1dc15b6; requirement amended in 6cdde28; models-state.test.js "moves forwards, backwards, or is stationary".
- [x] 2026-12-04 A6 Galileo's drawings: a link, no reproduction.
      Proof: 814ca43; sim009-venus.spec.js "says what was observed" (a link; no asset added).
- [x] 2026-12-04 A7 The scene switch restarts the chosen scene at day 0; reset returns to the
      Mars scene with everything restored.
      Proof: ab30de6, 814ca43; sim009-venus.spec.js "starts each scene at day 0", "reset returns to Mars with all restored".
- [x] 2026-12-04 A8 Two screenshot checkpoints: one when the Mars scene is complete, one when
      the Venus scene is complete. The first is kept short: the captures and anything that
      fails the self-review.
      Proof: first checkpoint after f0038bc; second after 5ead05a, approved 2026-12-04.
- [x] 2026-12-04 A9 The backlog items about links from the reserved pages stay where they are.
      The timing-out tests of `extrema` and `retrograde-top` are added to the existing backlog
      item; no timeout is raised in this epic.
      Proof: BACKLOG.md, item on tests that pass 5 s on a busy machine; no timeout changed on this branch.
- [x] 2026-12-04 A10 No second planet.
      Proof: one planet in each scene.
- [x] 2026-12-04 A11 (change of the validation) The idealised backward duration and arc are
      validated against the real values on `docs/models/geocentric-directions.md`, which are
      validated against JPL Horizons: the idealised values lie inside the range of the real
      ones, and the test says why (circles against ellipses). No private page and no
      encyclopaedia is used as a reference.
      Proof: b528f36; circular-retrograde.test.js, policy "the model page is complete, cites the real values".
- [x] 2026-12-04 A12 New constants for the orbit radius of Venus and the three sidereal
      periods, each with its source; `MEAN_ORBIT_RADIUS` stays untouched. The geocentric
      construction is built from its own angles.
      Proof: b528f36, 33b4dc9; circular-models.test.js, venus-phase.test.js "the same direction ... in both".
- [x] 2026-12-04 A13 Approved as proposed at STOP 1: blueprint, states, fixed label positions,
      model formulation, the other validation rows and tolerances, the historical statements
      with their sentences (no claim beyond them), test plan, Slovak strings as drafts.
      Proof: the tests and the page as built; label positions of the Venus scene replaced by A21.
- [x] 2026-12-04 A14 Before asking for the CI push, every commit it would make public is
      listed, including 6e52c2e while it is unpublished.
      Proof: listed in the handoff of STOP 3 (6e52c2e was published by then); before
      the push, `origin/main..ci/geocentric-heliocentric` held 7f63da5 alone.
- [x] 2026-12-04 A15 (owner decision on the layout, after viewing the Mars scene; it replaces
      every earlier layout instruction for this page, and the arrangement of the approved
      blueprint). At 1024 px and wider, three columns: (1) the heading "Slnko v strede", the
      view with the Sun in the middle and directly under it the motion of Mars among the stars
      as THIS model gives it (the band of sky with the moving point, the chart against time
      under it); (2) the same for "Zem v strede"; (3) the scene switch, the controls, the
      legend and the data panel "Údaje", stacked, with the widths and breakpoints of the right
      column of the published single-picture pages. Under the three columns, over the full
      width, the explanation and the sources. Each sky chart is computed from the positions of
      its own model, not from a shared value; the test that fails when the models give
      different directions stays, and a test proves that each chart is drawn from its own model.
      With one model chosen, its column grows over columns 1 and 2, its charts with it, and
      column 3 does not move. The model views are as large as columns 1 and 2 allow. The module
      fits 1440x900 and 1024x768 without scrolling, with and without reduced motion; if the
      views with their charts cannot fit 1024x768, this is reported with a capture and a
      proposal of what to shorten, and the model views are not shrunk first. Below 1024 px,
      stacked: the model with the Sun and its charts, the model with the Earth and its charts,
      the controls, the panel, the explanation. The three columns and the explanation are
      visually distinct, as the blocks of the published pages are. The layout code stays in the
      stylesheet of this page; a shared layout template is a separate chore.
      Proof: 22421d8, aa6508d; sim009-page.spec.js (columns, one model, fit), models-mars.test.js "draws each chart from its own model"; the legend of the Venus scene and the block of the observation as A17 and A20.
- [x] 2026-12-04 A16 (fixes after the first screenshot checkpoint) Smaller hollow marks in the
      view with the Earth in the middle; the label "deferent" outside its circle and "epicykel"
      at a fixed offset inside the epicycle; a wider field of the sky chart; the labels of the
      sliders on one line; fewer numbers on the chart in low windows.
      Proof: 22421d8; models-mars.test.js (marks, label sides, field of the sky), sim009-page.spec.js "keeps the labels of the sliders on one line".
- [x] 2026-12-04 A17 (the same structure in the Venus scene) Column 1: the model with the Sun
      and under it the disc of Venus as that model predicts it; column 2: Ptolemy's arrangement
      and under it its predicted disc; column 3: the controls, the panel and the block "Čo sa
      pozorovalo". The two discs keep one common size scale. The strip of phases over one cycle
      is one row of discs under each model.
      Proof: 814ca43; sim009-venus.spec.js "lays out in the same columns", models-venus.test.js "telescope view"; the block of the observation as A20.
- [x] 2026-12-04 A18 The Mars states are captured again at 1440, 1024 and 390 px, with one of
      them showing a single model. The Mars scene needs no further stop unless something does
      not fit as described; then the Venus scene is built, and the work stops at the second
      screenshot checkpoint with both scenes.

Second screenshot checkpoint: APPROVED. Owner message of 2026-12-04: "Second screenshot
checkpoint of epic E2.2: APPROVED by the owner, who viewed both scenes locally".
      Proof: captures of 2026-12-04 (states 09 and 10 with one model); second checkpoint held.

- [x] 2026-12-04 A19 (owner instruction on checks, from this message on; it replaces the local
      full gate of the criteria above for this epic) The full gate and the whole Playwright suite
      are not run on the owner's machine. Before each commit, as separate commands:
      `npx prettier --check .`, `npx eslint .`, `npx tsc --noEmit -p tsconfig.json`,
      `npx vitest run --coverage`, then only the browser tests of this page and of the files
      touched. A commit follows only checks that passed and is never chained after them in one
      command; failing tests are still committed on their own first. The complete gate runs once,
      in CI, on the squashed commit before the merge; nothing merges without it; if CI fails on a
      page not tested locally, stop and report, and push no second CI branch without the owner's
      word. Captures only where asked for. Each report says which checks were run.
      Proof: followed on every later commit; the complete gate ran in CI run
      47357511149.
- [x] 2026-12-04 A20 (owner decision on the height at 1024x768) The block "Čo sa pozorovalo"
      leaves column 3 for the full width, directly above the explanation, separated like the other
      blocks. Column 3 holds the scene switch, the controls, the notes and the panel. The module
      fits 1024x768 and 1440x900 in the default font and in the wide fallback font, with and
      without reduced motion, without shrinking the model views or the discs of Venus; if that
      cannot be done, what is over and by how much is reported.
      Proof: 6fe4aa8; sim009-venus.spec.js "fits the wide windows in both fonts" and "sets what was observed over the full width", sim009-page.spec.js "fits the wide windows in a wide font too".
- [x] 2026-12-04 A21 (blueprint, label positions of the Venus scene, in place of those approved
      at STOP 1) Sun model: "Slnko" below, "Zem" below, "Venuša" above. Ptolemy's arrangement:
      "Zem" below, "Slnko" above, "Venuša" below, "epicykel" inside the epicycle, ending at its
      rightmost point, "deferent" outside its circle, above its topmost point. Fixed positions;
      labels that touch or stack for a moment are accepted.
      Proof: bd9fe68; models-venus.test.js "keep each label at one offset and inside the view".
- [x] 2026-12-04 A22 Accepted: the label "opozícia" above and to the left of its marker; the
      three test corrections of the second checkpoint; the link to the real motion of Mars in
      both scenes; the fixes of the first checkpoint as taken from the layout message.
      Proof: recorded; nothing to build.
- [x] 2026-12-04 A23 (owner instruction to amend the protected requirement file) SIM-009.2 and
      the first sentence of SIM-009.14 take the wording of the layout.
      Proof: e3d24d5.
- [x] 2026-12-04 A24 The Slovak drafts are approved as drafts. Before the handoff each source
      page is opened again and each source description agrees with what the page is; a
      description that cannot be checked is corrected or the source dropped.
      Proof: pages opened 2026-12-04; 0c56dbf, 14bd3be; policy "descriptions of the sources".
- [x] 2026-12-04 A25 Up to STOP 3: refactor, README, CHANGELOG, MILESTONES, the amendments and
      the acceptance boxes that are met ticked, only the changed states captured again, a
      completion audit by a fresh read-only agent (it reads and runs unit tests, no browser
      suite), the handoff with every string. Current main is merged into the branch before the
      squash (a merge commit, no rebase), the other sessions' entries kept; every commit the CI
      push would make public is listed before it is asked for; the tag is the next free PATCH tag
      at the time of the merge.
      Proof: the handoff of STOP 3, approved 2026-12-04; merge 083eb93.

STOP 3: handoff APPROVED. Owner message of 2026-12-04: "STOP 3 of epic E2.2: handoff APPROVED
by the owner. The architect read the whole report."

- [x] 2026-12-04 A26 The heading of the explanation of the Mars scene is "Čo vysvetlí slučku";
      the Venus scene keeps "Čo ukazujú fázy Venuše". Test first.
      Proof: 06488fe; policy "heads the explanation of each scene".
- [x] 2026-12-04 A27 The chart of the sky that gets lower when one model is shown is accepted for
      now, with a backlog item.
      Proof: BACKLOG.md.
- [x] 2026-12-04 A28 Fixed labels may overlap: the acceptance covers the whole page, both scenes,
      the crowding of "deferent", "epicykel" and "Mars" at 1024 px at the end of the Mars run
      included.
      Proof: recorded; nothing to build.
- [x] 2026-12-04 A29 Accepted: the two historical sentences checked again against their pages, the
      six corrected descriptions of sources, the minor open points of the audit (each its own
      backlog item), the whole set of captures. By owner instruction on the protected requirement
      file: SIM-009.14 says again that the disc is computed from the positions of the Sun, Venus
      and the Earth in that model, and SIM-009.4 and .5 speak of one sky chart per model.
      Proof: the requirement file and BACKLOG.md, in the commit that records this item.
- [x] 2026-12-04 A30 The merge: current main into the branch (a merge commit) with the local
      checks repeated; one squashed commit on `ci/geocentric-heliocentric`, listed and searched
      for links and session text; the push of that branch granted; CI is the complete gate; on a
      red run, stop and report. Before the merge, if main has changed in code, bring it in, repeat
      the checks, rebuild the commit as `ci/geocentric-heliocentric-2` and push it (granted), and
      merge only on a green run of the tree merged. Then the status commit and the next free PATCH
      tag; no full gate on main; main and the tag are not pushed.
      Proof: 5a12fc8, the tree CI tested (7858a2c); tag v0.0.8 on it, made after the
      status commit; the record below.

Merged 2026-12-04 as 5a12fc8, tag v0.0.8. Chore c6 landed on `main` while the squashed commit was
being built; `main` was merged into the branch, the local checks repeated (1279 unit tests; 578
browser tests of this page, the home page, the labels and the reserved pages passed, 20 skipped),
and the squashed commit 7f63da5 built on it. CI run 47357511149 on `ci/geocentric-heliocentric`
passed the complete gate (1279 unit tests; 1353 browser tests passed, 24 skipped). The tree of
5a12fc8 is the tree CI tested (7858a2c).

The squash was first staged while the primary checkout held uncommitted edits to other files,
made after it had been found clean: the second check and the merge had been one command. Nothing
was committed until the owner decided (2026-12-04: commit the staged squash, after those edits
had been withdrawn); status and staged tree were then checked again on their own. Owner
instruction: a check and the action it guards are always separate commands.

## Scientific validation (approved at STOP 1; sources opened 2026-12-04)

| Quantity | Reference and source | Tolerance and reason |
|---|---|---|
| Time between two oppositions of Mars | 779.94 d, NASA Mars Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html | 0.02 d: rounding of the published periods and result |
| Synodic period of Venus | 583.92 d, NASA Venus Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html | 0.02 d: the same |
| Direction of Mars in both models | analytic identity | 1e-9 rad: floating point |
| Stationary points | zero of the numerical rate of change of the direction; about 36.363 d either side of opposition | 0.001 d: precision of the numerical rate and root |
| Backward duration and arc of Mars (idealised) | inside the range of the real values on `docs/models/geocentric-directions.md` (JPL Horizons, DE441; settings on that page): 61.715 to 81.054 d and 10.611 to 19.505 deg | range: circles against ellipses |
| Opposition in the middle of the backward interval | symmetry | 1e-6 d |
| Greatest angle of Venus from the Sun | 45.4 to 47.3 deg, https://earthsky.org/astronomy-essentials/greatest-elongation-definition-venus-mercury/ ; 45 to 47 deg, https://www.timeanddate.com/astronomy/what-is-greatest-elongation.html | inside the range, since real orbits vary; equal in both models to 1e-9 rad |
| Lit fraction of Venus, heliocentric | 0 at inferior and 1 at superior conjunction | 1e-9: analytic |
| Lit fraction of Venus, Ptolemy's arrangement | never above one half, for several admissible sizes of the deferent | exact bound |
| Nearest distance of Venus | 41.39 million km, mean at inferior conjunction, NASA Venus Fact Sheet | 0.01 million km: rounding |
| Apparent size of Venus, near side against far side | 66.1 / 9.7 = 6.81, NASA Venus Fact Sheet | 10 %: the published figures are extremes of elliptical orbits |

Constants: semi-major axes 149.598, 227.956 and 108.210 million km and sidereal orbit periods
365.256, 224.701 and 686.980 days (Earth, Venus, Mars), from the NASA fact sheets
earthfact.html, venusfact.html and marsfact.html under
https://nssdc.gsfc.nasa.gov/planetary/factsheet/ .

## Historical statements (approved at STOP 1; sources opened 2026-12-04)

| Statement | Source |
|---|---|
| Ptolemy's model used further devices | https://physics.weber.edu/Schroeder/Ua/BeforeCopernicus.html |
| Copernicus placed the Sun in the middle but kept circles | https://courses.ems.psu.edu/astro801/content/l2_p4.html |
| Both models give the same direction to Mars | https://galileoandeinstein.phys.virginia.edu/more_stuff/Applets/MarsLineOfSight/mars_sight.html |
| In Ptolemy's arrangement Venus moves on an epicycle between the Earth and the Sun; Galileo observed phases like the Moon's from 1610 | https://catalogue.museogalileo.it/indepth/PhasesVenus.html |
| Announced by anagram on 11 December 1610, solved 1 January 1611 | https://brunelleschi.imss.fi.it/esplora/cannocchiale/dswmedia/simula/esimula1_3_st.html |
| The observation showed Ptolemy's arrangement of Venus wrong; it does not prove the Copernican system and agrees with Tycho's | https://www.physics.unlv.edu/~jeffery/astro/ptolemy/venus_phases.html and the Museo Galileo page above |
| Tycho: the Earth at rest, the Moon and Sun around it, the planets around the Sun | https://www.mhs.ox.ac.uk/tycho/image44a.html |
| Il Saggiatore (1623) shows the phases of Venus (linked, not reproduced) | https://exhibits.lib.lehigh.edu/exhibits/show/heavenlyspheres/galileo/saggiatore |

## Status
