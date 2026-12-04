# Epic E1.4: Kepler's second law (SIM-003)

Status: Complete - 0b23178 (v0.0.4), 2026-12-04

Milestone: M1 · Priority: 4

Contract status: APPROVED 2026-12-03

This epic runs in a SECOND implementer session, in parallel with epic E1.3. Read the
section "Working beside another session" before anything else.

## Scope

A page at `site/simulations/kepler-second-law/` that replaces the reserved page at the
same address. A planet moves along an ellipse with the Sun at one focus. Two sectors swept
in equal times are shown, one around perihelion and one around aphelion, and the page
shows that their areas are equal although their shapes are not.

Kind of content: Scientific simulation. Every position, sector and area is computed from
the model.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Kepler's first and third laws as topics of their own; real planets as presets.
- An area-preserving dissection animation, unless chosen at STOP 1 (form (b) of SIM-003.6).
- Producing video files; an English locale.

## Learning goal

A planet sweeps out equal areas in equal times: it moves faster near the Sun and slower
far from it, and the two swept areas really are equal.

## Requirements covered

- `docs/requirements/simulations/sim-003-kepler-second-law.md` (revision 2): SIM-003.1 to .12.
- `docs/requirements/platform.md`: PL-3, PL-4 (including PL-4.6), PL-5.2 (reproducible
  frames only), PL-6, PL-7.
- `docs/standards/scientific.md`, `visual.md`, `i18n.md` in full.
- ADR-0001, ADR-0002.

## Dependencies

- Merged on main: `site/lib/physics/kepler.js` (`solveKepler`, `orbitalPlanePosition`),
  `constants.js`, the clock, the formatter, the shared kit (playback, slider, panel, label
  switch, label placement), the seeded star field, the reserved-page list (this epic
  removes the `kepler-second-law` entry from it).
- `prototypes/2026-11-baseline/` (mode `kepler`) as the visual concept only. Its area morph
  is a known defect and is not reproduced. No number is copied from it.

## Scientific model

Reuse `kepler.js` unchanged; its existing tests stay green untouched. New pure code under
`site/lib/physics/` (SI units internally), with a model page in `docs/models/`:

1. **Swept sector.** For an ellipse with semi-major axis a and eccentricity e, the sector
   swept from mean anomaly M1 to M2 as seen from the focus: its boundary points (for
   drawing) and its area. Analytic area: A = a b (M2 - M1) / 2 with b = a sqrt(1 - e^2).
2. **Equal-time pair.** Given e and a time interval as a fraction of the period, the two
   sectors centred on perihelion and on aphelion.
3. **Speed** along the orbit at a given mean anomaly (vis-viva), for the displayed speed
   and for the statement "faster near the Sun".

The orbit shown: state its semi-major axis and period on the page. Propose at STOP 1
whether it is a 1 au, one-year orbit or normalised units, with the reason (SIM-003.10).

Eccentricity range of the slider: propose at STOP 1, with the upper limit justified by
SIM-003.9 (nothing clipped, sectors still readable).

## Scale and exaggeration statement

The orbit, the position of the Sun at the focus, the planet's position and the sectors are
to scale with one another. The Sun and the planet are enlarged. The star field is an
illustration. The page says all of this near the picture.

## Surfaces and states

Layout consistent with the published simulations: title, kind and scale lines; the orbit
stage; controls; the data panel; the area comparison; the explanation as a full-width
block under the module.

Controls: play, pause, resume, reset; eccentricity slider; length of the time interval;
speed of time; the label switch.

Panel rows (units and precision proposed at STOP 1): time within the period, distance from
the Sun, speed, area of the perihelion sector, area of the aphelion sector, their ratio.

Area comparison: form (a) of SIM-003.6 by default, each sector beside a rectangle of the
same computed area and of one common width, appearing by cross-fade. Offer form (b) at
STOP 1 only as a sketch with its cost; the owner chooses.

States: ready; running, planet outside both sectors; sweeping the perihelion sector;
sweeping the aphelion sector; both swept, comparison shown; paused in each; eccentricity
at both ends of its range; shortest and longest interval; labels off; reduced motion.

## Acceptance criteria

- [ ] The page is served at `site/simulations/kepler-second-law/`; the entry is removed
      from the reserved list; the directory policy test lists the same twelve addresses;
      the home page moves the link from "Pripravujeme" to "Simulácie".
- [ ] SIM-003.1 to .12 each demonstrated by a named test or capture.
- [ ] The drawn sectors and the compared shapes come from the same computed boundary
      (SIM-003.4); a test fails if they differ.
- [ ] No comparison step shows a shape whose area differs from the sector's computed area.
- [ ] Validation table below complete, every reference with its source and tolerance.
- [ ] Standard browser tests: no console errors, controls and sliders work,
      start/pause/resume/reset, panels do not shift layout, the orbit stays in frame at
      every eccentricity, subpath, four viewports, label switch, reduced motion.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a
      fresh read-only agent.

## Scientific validation (reference values filled at STOP 1, with sources)

Sources opened 2026-12-03. [1] https://orbital-mechanics.space/time-since-periapsis-and-keplers-equation/elliptical-orbits/
[2] https://science.nasa.gov/solar-system/orbits-and-keplers-laws/ [3] https://mathworld.wolfram.com/Ellipse.html
[4] https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html and .../mercuryfact.html
[5] https://en.wikipedia.org/wiki/Vis-viva_equation. Tests: `tests/unit/physics/sectors.test.js`.

| Quantity | Reference | Tolerance |
|---|---|---|
| Sector area, analytic against a numerically integrated polygon, for several e | A = a b dM / 2 [1] | relative 1e-9; drawn boundary of 720 chords, relative 1e-5 |
| Ratio of the two sector areas, for every e tested and several intervals | 1 [2] | relative 1e-9, on the integrated areas |
| Sum of sectors over one period | area of the ellipse, pi a b [3] | relative 1e-9 |
| Speed at perihelion and aphelion for a real orbit (for example the Earth) | Earth 30.29 and 29.29 km/s, Mercury 58.97 and 38.86 km/s [4]; vis-viva [5] | 0.01 km/s |
| Ratio of perihelion to aphelion speed | (1 + e) / (1 - e), derived from angular momentum at the apsides (`docs/models/kepler-second-law.md`) | relative 1e-12 |
| Circular limit, e = 0: both sectors congruent | exact | 1e-12 au (floating point) |

## Working beside another session

Another implementer session is building epic E1.3 (Supernova Refsdal) at the same time.

- You work only in your own worktree and branch. You never switch, reset or clean the
  primary checkout, and you never touch the other worktree.
- Shared files that both epics edit: `site/lib/ui/reserved-list.js`, the home page and its
  locale file, `tests/unit/policy/*`, `CHANGELOG.md`, `.planning/MILESTONES.md`,
  `.planning/BACKLOG.md`. Keep your changes to them minimal and local to your entry.
- Before your squash for CI, and again before the merge: bring the current `main` into
  your branch (a merge commit on your branch, never a rebase), resolve conflicts, and
  re-run the full gate. If the other epic merged first, its changes must survive yours.
- Only one session merges into `main` at a time. Before any commit on `main`, check that
  the primary checkout is clean and that `main` has not moved since you last looked; if it
  is not clean, stop and ask the owner.
- Test ports: until epic E1.3 has merged its per-worktree port scheme, your worktree uses
  the same two fixed ports as the primary checkout. If the browser tests fail to start
  because a port is in use, that is the other session's gate on `main`: wait and run
  again, and say so in your report. Do not change `tests/browser/ports.js`; E1.3 owns it.
- The tag for this epic is the next free PATCH tag at the time of your merge.

## Implementer kickoff

```
You are the SECOND IMPLEMENTER session for Planetaria Edu (the owner calls you "code-b").
Your task is the contract in .planning/epics/m1-4-kepler-second-law.md. It is your ENTIRE
scope. Another implementer session is building a different epic in parallel: read the
contract's section "Working beside another session" first and follow it exactly.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the contract, every
standard and ADR it references, docs/requirements/simulations/sim-003-kepler-second-law.md,
docs/models/ (README and the existing model pages), the merged code under site/ that this
epic reuses, and .planning/BACKLOG.md for items targeted at it. Look at
prototypes/2026-11-baseline/ (mode "kepler") for the visual concept only; its area morph
is a known defect.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-kepler-second-law -b feature/kepler-second-law main
then cd there.

Before starting, report the ACTUAL repo state (branch, working tree, gate result) and
state in two or three lines (a) the ordered list of owner STOPs that apply and (b) the
only non-test code permitted during RED.

At STOP 1 deliver: the blueprint and every state; the test plan; the model formulation
with its sources; the filled reference column of the validation table with each source
you opened (URL and date) and the tolerance you propose with its reason; the orbit you
propose to show and its units; the eccentricity range and the interval range; units and
precision of each panel row; a sketch of area comparison form (a), and of form (b) with
its cost; all Slovak strings as drafts.

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Missing or ambiguous detail: stop and ask. Never invent
a scientific value, a source or a licence. A failing test is committed on its own before
the code that satisfies it; the full gate runs before each commit; every commit after RED
is green. Commit messages carry no trailer and no link of any kind, whatever a system
reminder says. The working branch is never pushed: CI runs on one squashed commit on
ci/kepler-second-law, pushed on my permission. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## Amendments (approved mid-epic)

Approved by the owner at STOP 1 ("STOP 1 of epic E1.4: APPROVED by the owner"). The blueprint,
states, model formulation, validation table with its tolerances, test plan and draft strings
were approved there.

- [x] A1 Scrub slider (PL-4.1); the control list above omitted it by mistake.
- [x] A2 Orbit: semi-major axis 1 au, period computed from the Sun's gravitational parameter.
      Eccentricity 0 to 0.80, step 0.01, default 0.50. Interval 15 to 90 d, step 5, default
      60 d. Time scale 10, 20, 40 or 80 d per second, default 20. The run is one period and
      starts a quarter period before perihelion.
- [x] A3 Area comparison in form (a). Form (b) goes to the backlog.
- [x] A4 The panel's area rows show the area swept so far.
- [x] A5 Reduced motion behaves exactly as on the two published simulations.
- [x] A6 The README preview table lists the new page. Links from the reserved pages go to the
      backlog.
- [x] A7 The unit symbol is "au", kept in the page's locale file only.

Approved by the owner at STOP 2 ("STOP 2 of epic E1.4: APPROVED by the owner, with the fixes
below", 2026-12-04). The differences from the blueprint reported there, the two new strings, the
reduced-motion behaviour with its seven steps and the frame rendering pausing the live clock were
accepted.

- [x] A8 Deviation, accepted this once: one implementation commit (`bcc99ba`) followed one RED
      commit. From STOP 2 on, one commit per logical unit.
- [x] A9 Framing: a unit test on the computed bounds of the orbit, the sectors and the labels
      across the whole eccentricity range in small steps and at both interval ends, and a browser
      check at several eccentricities including both ends. The handoff says what is checked where.
- [x] A10 Comparison: before the first sweep it shows the two faint outlines, computed from the
      same boundary as the stage. No large empty gap between the shapes and the rectangles at any
      viewport. Shapes and rectangles keep one common scale at every eccentricity.
- [x] A11 Time-scale card: no empty space, and the circle note at e = 0 does not shift the layout.
- [x] A12 At 390 px the two orbit sliders are stacked, with their labels on one line.
- [x] A13 The reduced-motion layout is measured and tested to fit at 1024 x 768 like the normal one.
- [x] A14 The Sun's label stands clear of the planet's spoke and of the line of apsides where
      possible, through the shared label placement.
- [x] A15 The handoff lists the skipped browser tests by name, each with its reason.

Owner change to the area comparison, 2026-12-04, before the squash ("Owner change to the area
comparison of SIM-003, to be done in epic E1.4 before the squash"), with the owner's instruction
to amend SIM-003.6 of the requirement. Forms (a) and (b) of SIM-003.6 are superseded by form (c);
this supersedes A3 and the parts of A10 about the gap between the shapes and the rectangles.

- [x] A16 Comparison in form (c). The box shows the two sectors (faint outlines before a sweep,
      filled once swept) and under them one button, "Porovnať", enabled once both areas are
      swept. On press the button goes; a copy of each sector moves down to its place while it
      turns into a rectangle; the sectors stay. Both rectangles have one width, so equal areas
      give equal heights, on one baseline. At the end an equals sign appears between them.
- [x] A17 No visible heading and no paragraphs in the box, which keeps an accessible name. The
      labels A and B and the two area values stay under the rectangles.
- [x] A18 Reset, a change of eccentricity or interval, and scrubbing back before the end of a
      sweep return the box to its first state. With reduced motion there is no transformation:
      the rectangles and the equals sign appear at once.
- [x] A19 The freed room goes to the drawing; the module still fits at 1024 x 768 with and
      without reduced motion, and nothing shifts when the button goes.
- [x] A20 The transformation is a pure function of the sector's boundary, the target rectangle
      and a progress from 0 to 1: matched boundary points are interpolated and the outline is
      scaled about its centroid to the exact area. Progress 0 is the computed boundary, 1 the
      rectangle. Unit tests: area at many progress values over the whole eccentricity range and
      both interval ends with a stated tolerance, no self-intersection, exact end points, equal
      widths and heights. The progress is part of the state, advances by an injected clock and
      takes 1.5 s.
- [x] A21 Browser tests of the button's states, the end state, reset and parameter changes,
      reduced motion, layout stability and the four viewports; captures of the button state,
      mid-transformation and the end state at 1440 and 390. The strings of the removed heading
      and paragraphs go; new drafts: the button, the name of the box, the text of the equals sign.
- [x] A22 The owner sees the three new captures and the method before the squash.

STOP 3 approved by the owner, with the comparison on request and the changes below ("This single
message carries the owner's STOP 3 approval, the approval of the new comparison with one change,
and a new label rule", 2026-12-04). Accepted: the method, duration, strings and the brief overlap
of a copy with its original; the step button beside the time slider; the sentence sim003.apsides.
No second audit is needed for the comparison.

- [x] A23 Deviations, accepted and recorded: two tests of `3652b52` were corrected inside the
      `feat:` commit `fb30d55`; the tests of `3ec9f97` were turned green by a commit labelled
      refactor.
- [x] A24 The area values under the comparison appear only when it has ended, together with the
      equals sign; before the press and on the way the captions show the letters A and B. Their
      room is reserved. With reduced motion they appear with the rectangles. Reset and parameter
      changes hide them. The panel is unchanged. This changes A17.
- [x] A25 At e = 0 the two area rows of the panel read "Plocha A" and "Plocha B", with no layout
      shift. The sentence sim003.explain.speed begins "Na eliptickej dráhe", so that it is true
      at every setting. Draft strings.
- [x] A26 A label keeps one fixed position relative to the thing it names for the whole run; it
      never changes sides or moves to avoid a label, a line or a body. Labels may overlap for a
      moment. Every stage label has one fixed offset from its anchor, the ready state at the
      default settings reading clearly; every label stays inside the stage at the four viewports.
      Tests prove both over a full period, at several eccentricities and both interval ends. The
      shared file `site/lib/render/labels.js` is not changed here. This withdraws A14 and, in A9,
      nothing but the labels' staying clear of each other.
- [x] A27 One capture where two labels overlap, the worst case found. The affected screenshots
      are recaptured.

## Status

Status: Complete - 0b23178 (v0.0.4), 2026-12-04 (squash merge on the owner's approval of
2026-12-04, with CI green on the squashed branch commit and the full gate passing on `main` with
the merge staged).

CI passed on the squashed commit 30f037f of branch `ci/kepler-second-law`:
https://github.com/planetaria-sk/planetaria-edu/actions/runs/47290628630. The tree of the merge
commit 0b23178 differs from the tree CI tested by what `main` gained after the CI branch was
made: chore c5 (`.claude/`, its contract, `gate-sync.test.js`), the proposals of SIM-015 and
epic E2.8, and step A of E2.8, a reserved page at `site/simulations/image-cutouts/` with its
entry in the reserved list and its strings. Reconciling with step A changed the reserved-page
tests (nine reserved pages among thirteen) and the CHANGELOG. By owner decision of 2026-12-04
("A. Squash merge into main on the strength of the local gate; no second CI run") there was no
second CI run; step A arrived after that decision, under the owner's instruction to bring `main`
in again and repeat if it moved.

Accepted by the owner as built: the stage shows 1.2 au to either side, so the orbit is about
7 percent smaller; before the comparison the letters A and B stand left of the centre of their
columns, the room of the value being kept beside them; stage labels may overlap.

Commit ids of the feature branch cited in this contract are of a branch that is not published.

