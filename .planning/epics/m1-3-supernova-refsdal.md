# Epic E1.3: Supernova Refsdal (SIM-006)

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
| Name and nature of the lens (cluster) | | |
| The galaxy inside the cluster around which the cross formed | | |
| When the four images were found, and by which telescope | | |
| That an earlier image is thought to have appeared before, unobserved (include only if a source states it plainly) | | |
| The prediction: who, when published, the predicted time span | | |
| When the fifth image was first seen | | |
| The measured delay between the cross and the fifth image | | |
| Order and spread of arrival of the four images (qualitative, for rule 1 of the scene) | | |
| Why the supernova carries its name | | |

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

- [ ] Port preliminary done and proven by its test; two worktrees get different ports.
- [ ] The page is served at `site/simulations/supernova-refsdal/`; the entry is removed from
      the reserved list; the directory policy test still lists the same twelve addresses;
      the home page moves the link from "Pripravujeme" to "Simulácie".
- [ ] SIM-006.1 to .9 each demonstrated by a named test or capture.
- [ ] Scene rules 1 to 5 proven by unit tests on the data and the state function.
- [ ] Honesty rules 1 to 5 present on the page and tested (the statement is visible at every
      viewport; no digit appears outside the facts panel, the title and cited text).
- [ ] Facts table complete, every row with URL and date; the page shows only those rows.
- [ ] Comparison image: embedded with a registry record and a licence read on its own page,
      or linked out. Decided at STOP 1.
- [ ] Standard browser tests: no console errors, controls work, start/pause/resume/reset,
      nothing shifts layout, everything stays in frame, subpath, four viewports, label
      switch, reduced motion.
- [ ] The scientific standard carries the new rule 5 (approved by the owner 2026-12-03).
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a
      fresh read-only agent.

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

## Status
