# Epic E1.3: Supernova Refsdal (SIM-006)

Status: Complete - cc959af (v0.0.3), 2026-12-04

Milestone: M1 · Priority: 3 (moved ahead of SIM-003 to SIM-005 by the owner, 2026-12-03)

Contract status: APPROVED 2026-12-03 (owner approval)

## Scope

The third simulation: a page at `site/simulations/supernova-refsdal/` that replaces the
reserved page at the same address. A schematic animation shows light from one supernova
travelling along several bent paths past a galaxy cluster, and a schematic telescope view
in which each image appears when its light arrives: four close together, a fifth later.
Beside it, the real event is told in cited facts.

This page is an **Illustration** (scientific standard, section 4), by owner decision. The
lens is not calculated. That is the point of this contract's section "Honesty rules".

Also in this epic, as its first commit pair: **per-worktree test ports**, so that two
implementer sessions can run the browser tests at the same time.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Any lens equation, ray tracing, mass model or computed delay. The owner plans a computed
  version later that takes over this address, with this illustration moving unchanged to
  `supernova-refsdal-illustration/`. Build nothing for it now, but keep the page movable:
  no code outside its own directory and its scene module may assume the directory name
  (relative links only, the address read from one place). Add a backlog item for the
  computed version and the move, and a line in `.planning/MILESTONES.md`.
- The "Gravitačná šošovka" page (its own requirement and epic; keep the drawing parts of
  this page reusable for it, but build nothing for it).
- Producing video files; an English locale.

## Learning goal

Gravity bends light: a massive galaxy cluster makes several images of one distant
supernova, the images arrive at different times, and astronomers correctly predicted
where and when the next one would appear.

## Requirements covered

- `docs/requirements/simulations/sim-006-supernova-refsdal.md` (revision 2): SIM-006.1 to .9.
- `docs/requirements/platform.md`: PL-3, PL-4 (including PL-4.6), PL-5.2 (reproducible
  frames only), PL-6, PL-7.
- `docs/standards/scientific.md` as amended below, `visual.md`, `i18n.md`, `assets.md`.
- ADR-0001, ADR-0002.

## Standard amendment (owner instruction; part of this epic's first docs commit)

`docs/standards/scientific.md`, section 1, gains rule 5:

> 5. A page whose kind is Illustration (section 4) may draw schematic geometry and timing
>    where the correct model is beyond what the page teaches. It then says near the picture
>    what is not calculated, shows no number taken from the drawing, and gives every real
>    value as a cited fact. Rule 1 still holds for every page of the kind Scientific
>    simulation.

## Dependencies

- Chores c1 to c4 and epics E1.1, E1.2 merged: the shared kit (playback, panels, label
  switch, label placement), the clock, the seeded star field, the i18n loader, the
  reserved-page list (this epic removes the `supernova-refsdal` entry from it).
- `prototypes/2026-11-baseline/` (mode `lens`) as the visual concept only. No coordinate,
  timing or number is copied from it.

## Preliminary: per-worktree test ports

`tests/browser/ports.js` currently fixes two ports. Change it so that the two ports are
derived deterministically from the worktree's directory name (within a fixed safe range,
both distinct), with an environment override. The primary checkout keeps today's values.
A unit test proves: stable for the same path, distinct pair, inside the range, override
respected. Test first, then the change, before any Refsdal work.

## The scene (illustration, one state drives both views)

All geometry and timing of the animation live in ONE data module with a pure state
function, under `site/lib/core/` (100% line coverage applies):

- Data: the positions of the source, the lens and the Earth in the left view; five light
  paths, each a smooth curve from the source past the lens to the Earth; for each path
  its arrival moment on the animation's own time line (0 to 1) and the position of its
  image in the telescope view.
- `sceneState(progress)` returns plain data: for each path the pulse position along its
  curve (or "arrived"), and for each image whether it is visible and how far faded in.
- Rules the data must satisfy, proven by tests:
  1. Four arrivals lie close together, in a fixed order, early on the time line; the
     fifth lies clearly later. No two arrivals coincide.
  2. An image is visible if and only if its pulse has arrived.
  3. Every path starts at the source, ends at the Earth and bends only near the lens;
     paths do not cross the lens centre.
  4. The four early images sit around the elliptical galaxy in the telescope view; the
     fifth sits in a different image of the host galaxy, away from the cross.
  5. Progress 0 is the initial state exactly; reset returns to it; frame n at a given fps
     is reproducible.

Rendering is a pure function of that state: left view (source galaxy with the supernova,
cluster, elliptical galaxy, Earth, paths, pulses), right view (diffuse cluster light, a
few galaxies, the elliptical lens galaxy, arcs of the host galaxy, the images). No
`Date.now`, no `Math.random`; anything random-looking uses the seeded generator.

## Honesty rules (these replace the scientific validation of a simulation)

1. The kind line on the page says illustration, and that the star field is illustration.
2. A statement near the picture, in plain Slovak, says: the lens is not calculated; the
   distances are compressed enormously; the time in the animation is shortened and not to
   scale; the right view is a schematic, not a telescope image.
3. No number on the page is taken from the animation. The animation has no clock in real
   units and no time-scale row. (This is a recorded exception to the time-scale panel of
   the two published simulations; the page says why.)
4. The panel "Čo sa naozaj stalo" lists the real event as cited facts only. Each row is
   taken from a source the implementer opened, with the URL and date in the table below.
5. The text explains the two parts of a delay (longer path; time running slower in
   stronger gravity) without a formula and without numbers of its own.

## Facts table (filled at STOP 1; nothing is typed from memory)

For each row: the value, the source (paper or institutional page), where in it, the URL
and the date opened. A row that cannot be sourced is left out of the page.

| Fact | Value | Source |
|---|---|---|
| Name and nature of the lens (cluster) | The galaxy cluster MACS J1149.5+2223 | Kelly et al. 2016, abstract, https://arxiv.org/abs/1512.04654; ESA/Hubble heic1525, https://esahubble.org/news/heic1525/. Journal record: The Astrophysical Journal Letters 819, L8, DOI 10.3847/2041-8205/819/1/L8. Opened 2026-12-04 |
| The galaxy inside the cluster around which the cross formed | An elliptical galaxy of the cluster | Kelly et al. 2015, abstract: "four images of a single supernova forming an Einstein cross configuration around a redshift z=0.54 elliptical galaxy in the MACS J1149.6+2223 cluster", https://arxiv.org/abs/1411.6009. Journal record: Science, DOI 10.1126/science.aaa3350. Opened 2026-12-04 |
| When the four images were found, and by which telescope | Hubble Space Telescope images of 10 November 2014 | Kelly et al. 2015, text: "In the F140W GLASS images acquired on 10 November 2014, we detected the component images of a quadruple lens system", https://arxiv.org/abs/1411.6009; abstract: "In Hubble Space Telescope imaging, we have found four images of a single supernova". Opened 2026-12-04 |
| That an earlier image is thought to have appeared before, unobserved (include only if a source states it plainly) | Calculated: 1994 to 2004, never observed | Treu et al., abstract (already in the version of 20 October 2015): "another image appeared between 1994 and 2004. The past image would have been too faint to be detected in archival images.", https://arxiv.org/abs/1510.05750; heic1525: "the supernova appeared once before in a third image of the host galaxy in 1998 - an event not observed by any telescope", https://esahubble.org/news/heic1525/; heic1525: "Their calculations also indicated" it. Opened 2026-12-04 |
| The prediction: who, when published, the predicted time span | Treu and co-authors, preprint of 20 October 2015: peak in the first half of 2016 | Abstract of version 1, submitted 20 October 2015: "A future image will reach its peak in the first half of 2016", https://arxiv.org/abs/1510.05750v1; the same abstract: "We compare the model predictions"; journal: The Astrophysical Journal, 2016. Opened 2026-12-04 |
| When the fifth image was first seen | 11 December 2015 | Kelly et al. 2016, abstract: "In HST observations taken on 11 December 2015, we find a new source at the predicted position", https://arxiv.org/abs/1512.04654; heic1525, https://esahubble.org/news/heic1525/ ("Caught in the act"): "On 11 December Refsdal finally made its predicted, but nonetheless showstopping, reappearance". Opened 2026-12-04 |
| The measured delay between the cross and the fifth image | 376.0 +5.6 -5.5 days after image S1 | Kelly et al., The Astrophysical Journal 948, 93, 2023, https://doi.org/10.3847/1538-4357/ac4ccb (journal page opened, the delay read in its tables); abstract quoted from https://arxiv.org/abs/2305.06377: "We measure the relative time delay of SX-S1 to be 376.0 +5.6 -5.5 days". Opened 2026-12-04 |
| Order and spread of arrival of the four images (qualitative, for rule 1 of the scene) | The four arrived within a few weeks; the order of the first three is not certain; the fourth came last | Rodney et al. 2016, abstract: "time delays for the four images relative to S1 of 4 ± 4 (for S2), 2 ± 5 (S3), and 24 ± 7 days (S4)", https://arxiv.org/abs/1512.05734; the delays are given relative to S1, which does not make S1 the known first. Journal record: The Astrophysical Journal 820, 50. Kelly et al. 2023, Table 13, "Measured Values of Time Delays", combined of four methods, in days after S1 (in parentheses the measured value's 2.27, 16, 50, 84 and 97.73 percentiles): S2 9.69 (-8.97, 5.96, 9.92, 14.06, 20.56), S3 7.92 (0.47, 5.16, 8.95, 13.56, 20.19), S4 19.44 (5.94, 14.56, 20.28, 27.45, 43.15); S4 is the largest delay in each of the four methods too, https://doi.org/10.3847/1538-4357/ac4ccb. Opened 2026-12-04 |
| Why the supernova carries its name | Sjur Refsdal proposed in 1964 to use such delayed images to study the expansion of the universe | ESA/Hubble heic1505 and heic1525: "in honour of the Norwegian astronomer Sjur Refsdal, who, in 1964, first proposed using time-delayed images from a lensed supernova to study the expansion of the Universe", https://esahubble.org/news/heic1505/ ("An explosive quartet"). Opened 2026-12-04 |

One statement outside the facts panel concerns the real supernova: the explanation says that it
faded with time. Treu et al. write of "August through October, when the SN faded substantially
from maximum light" (https://arxiv.org/abs/1510.05750, opened 2026-12-04). The caption of the
comparison image describes the picture as its own page and its own dates show it.

## Surfaces and states

Layout consistent with the two published simulations: title, kind line and illustration
statement above; the two views side by side at 1024 px and wider, stacked below; controls;
the facts panel; the explanation as a full-width block under the module.

States: ready; running; first to fourth image appeared; waiting for the fifth; fifth
appeared; finished; paused in any of these; labels off; reduced motion (stepped, one step
per arrival).

Controls: play, pause, resume, reset, a progress scrub, the label switch. No date control
and no speed control.

## Acceptance criteria

- [x] Port preliminary done and proven by its test; two worktrees get different ports.
- [x] The page is served at `site/simulations/supernova-refsdal/`; the entry is removed from
      the reserved list; the directory policy test still lists the same twelve addresses;
      the home page moves the link from "Pripravujeme" to "Simulácie".
- [x] SIM-006.1 to .9 each demonstrated by a named test or capture.
- [x] Scene rules 1 to 5 proven by unit tests on the data and the state function.
- [x] Honesty rules 1 to 5 present on the page and tested (the statement is visible at every
      viewport; no digit appears outside the facts panel, the title and cited text).
- [x] Facts table complete, every row with URL and date; the page shows only those rows.
- [x] Comparison image: embedded with a registry record and a licence read on its own page,
      or linked out. Decided at STOP 1.
- [x] Standard browser tests: no console errors, controls work, start/pause/resume/reset,
      nothing shifts layout, everything stays in frame, subpath, four viewports, label
      switch, reduced motion.
- [x] The scientific standard carries the new rule 5 (approved by the owner 2026-12-03).
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a
      fresh read-only agent.
      (CI green on 4c35f10 of ci/supernova-refsdal, run 47245734927, 2026-12-04.)

## Assets and strings

Slovak only, draft wording, informal address where the learner is addressed. The first
third-party asset of the repository may arrive here (the comparison image): follow
`docs/standards/assets.md` exactly, or link out.

## Test plan outline

Unit: ports; scene data rules; state function at boundaries (0, each arrival, 1); frame
reproducibility; locale completeness. Browser: the standard set; image visibility in step
with pulse arrival; statement and facts panel present; no stray digits; label switch;
reduced motion steps. Captures: every state at 1440 and 390.

## Implementer kickoff

```
You are the IMPLEMENTER session for Planetaria Edu. Your task is the contract in
.planning/epics/m1-3-supernova-refsdal.md. It is your ENTIRE scope.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the contract, every
standard and ADR it references, docs/requirements/simulations/sim-006-supernova-refsdal.md,
the merged code under site/ that this epic reuses (the shared kit, the reserved-page list,
the two simulation pages as layout references), and .planning/BACKLOG.md for items
targeted at it. Look at prototypes/2026-11-baseline/ (mode "lens") for the visual concept
only; copy no coordinate, timing or number from it.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-supernova-refsdal -b feature/supernova-refsdal main
then cd there.

Before starting, report the ACTUAL repo state (branch, working tree, gate result) and
state in two or three lines (a) the ordered list of owner STOPs that apply and (b) the
only non-test code permitted during RED.

This page is an ILLUSTRATION by owner decision: you do not model the lens. Do not add a
lens equation, a mass model or a computed delay, and do not show any number taken from
the animation. Read the contract's "Honesty rules" twice.

At STOP 1 deliver: the blueprint of both views and every state; the scene data you
propose (paths, arrival order, image positions) as a sketch or table; the test plan; the
filled facts table, each row with the source you opened, the URL and the date; the
comparison image you propose with the licence wording from its own page, or the reason to
link out instead; all Slovak strings as drafts; and the port scheme with the two ports
this worktree gets.

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Missing or ambiguous detail: stop and ask. Never invent
a fact, a date, a source or a licence. A failing test is committed on its own before the
code that satisfies it; the full gate runs before each commit; every commit after RED is
green. Commit messages carry no trailer and no link of any kind. The working branch is
never pushed: CI runs on one squashed commit on ci/supernova-refsdal, pushed on my
permission. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## Amendments (approved mid-epic)

Owner approval of STOP 1 with changes, 2026-12-03 ("STOP 1 of epic E1.3: APPROVED by the
owner, with the changes below."):

- [x] A1. The order of the four early images is drawing only: no image is identified as one
      of the published cross images, and the facts panel says the real order of the first
      three is not certain.
- [x] A2. Pulse motion: all five pulses leave together and move at the same drawn speed
      along their paths; each slows while inside a visibly shaded zone around the cluster,
      more the deeper it passes; outside the zone they move at the common speed again.
      Arrival order and spacing still satisfy scene rule 1, by the drawn path lengths and
      slowing.
- [x] A3. Added scene rule 6: outside the zone all pulses have the same speed (tested).
- [x] A4. Added test: no pulse ever moves faster than the common speed.
- [x] A5. The explanation of the missing time scale says that light always travels at the
      same speed; that the picture shows the two parts of a delay, a longer path and the
      slowing near the mass as seen from afar; and that how long each path is and how much
      each is slowed is drawn, not calculated. The sentence and the revised scene table are
      shown at STOP 2. (The wording was replaced by A12.)
- [x] A6. The earlier, unobserved image is stated with the range 1994 to 2004 of the model
      comparison paper, as a result of calculations, with both sources cited.
- [x] A7. The comparison image heic1525a is embedded with a link to its page; its registry
      record names "Planetaria.sk" as the verifier. No personal name anywhere in the
      repository.
- [x] A8. Reduced motion: play is disabled and a step button advances one arrival at a
      time; the scrub keeps working.
- [x] A9. Approved wording of the fact on the name: "Supernova nesie meno nórskeho
      astronóma Sjura Refsdala, ktorý v roku 1964 navrhol využiť takto oneskorené obrazy
      supernovy na skúmanie rozpínania vesmíru." All other strings are drafts.
- [x] A10. The test port scheme proposed at STOP 1 is approved; it reaches `main` with the
      merge of this epic.

Owner approval of STOP 2 with fixes, 2026-12-04 ("STOP 2 of epic E1.3: APPROVED by the owner,
with the fixes below."):

- [x] A11. Paths a and b stay outside the shaded zone; the scene module's comment says that
      this is deliberate (one cause shown per path).
- [x] A12. The explanation of the missing time scale reads (replaces the wording of A5):
      "Animácia nemá mierku času, lebo časy príchodu v nej nie sú vypočítané. Kresba ukazuje
      dve príčiny oneskorenia: dlhšiu cestu a pomalšie plynutie času pri veľkej hmote. Pri
      pohľade zďaleka to vyzerá, akoby sa tam svetlo spomalilo. Dĺžky ciest aj miera
      spomalenia sú nakreslené, nie vypočítané."
- [x] A13. Blueprint change: the status card is removed. The readout above the scrub slider is
      the only status and is a live region.
- [x] A14. The scrub label stays on one line on a phone; the labels of the cluster and of the
      zone cover neither a galaxy nor the zone's edge; the zone has clear room from the frame.
- [x] A15. The explanation block is one tidy flow with even paragraph spacing.
- [x] A16. The wording of the fact on the prediction agrees with the journal year in the source
      list (the date is that of the preprint); the facts on the earlier image and on the order
      of the cross rest on quoted sentences and say no more than those; the 2023 delay paper is
      cited by its journal and year.
- [x] A17. Every skipped browser test is listed with its reason; none hides a check on this
      page.

Owner approval of STOP 3 with two steps first, 2026-12-04 ("STOP 3 of epic E1.3: APPROVED by
the owner, with the two steps below first."):

- [x] A18. The fact on the order of the cross reads: "Obrazy kríža prišli v rozpätí niekoľkých
      týždňov. Poradie prvých troch nie je z meraní isté, štvrtý prišiel ako posledný. Poradie v
      animácii je iba kresba." The row cites both delay papers (Rodney 2016, Kelly 2023), and
      the facts table records the quotes it rests on. The two statements outside the facts
      panel are accepted as they are, with the quote recorded under the table.

Skipped browser tests (A17), 2026-12-04, all skipped by their own condition on a window
narrower than 1024 px, where a page scrolls by design:

| Test | Windows |
|---|---|
| `labels.spec.js`: SIM-001, SIM-002 and SIM-006 label switch, "leaves the page without scrolling on the wide windows, also in a wide font" | 768x1024, 390x844 |
| `sim002-page.spec.js`: "shows the whole module without scrolling on the wide windows, also in a wide font" | 768x1024, 390x844 |

For SIM-006 the same test runs at 1440x900 and 1024x768. What can fail on a narrow window of
this page (anything wider than the window, labels out of frame or on each other, also the
slider name in a wide font) has tests of its own there.

## Status

Status: Complete - cc959af (v0.0.3), 2026-12-04 (squash merge on the owner's approval of
STOP 3 of 2026-12-04, with CI green).

CI passed on the squashed commit 4c35f10 of branch `ci/supernova-refsdal`:
https://github.com/planetaria-sk/planetaria-edu/actions/runs/47245734927. The tree of the
merge commit cc959af differs from the tree CI tested in two documents:
`docs/requirements/simulations/sim-014-angles-on-the-sky.md`, which `main` gained after the
CI branch was made, and the ticked CI box of this contract. By owner decision of 2026-12-04
there was no second CI run; the full gate passed on `main` with the merge staged.
Commit ids of the feature branch cited in this contract are of a branch that is not published.
The requirement file of SIM-006 is unchanged: the workflow asks no status change at completion.
