# Epic E1.4: Kepler's second law (SIM-003)

Milestone: M1 · Priority: 4

Contract status: PROPOSED 2026-12-03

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

| Quantity | Reference | Tolerance |
|---|---|---|
| Sector area, analytic against a numerically integrated polygon, for several e | A = a b dM / 2 | |
| Ratio of the two sector areas, for every e tested and several intervals | 1 | |
| Sum of sectors over one period | area of the ellipse, pi a b | |
| Speed at perihelion and aphelion for a real orbit (for example the Earth) | published values | |
| Ratio of perihelion to aphelion speed | (1 + e) / (1 - e) | |
| Circular limit, e = 0: both sectors congruent | exact | |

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

## Status
