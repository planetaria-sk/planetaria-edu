# Epic E2.7: Apparent retrograde motion of Mars (SIM-010)

Milestone: M2 · Item 7

Contract status: PROPOSED 2026-12-04

This epic runs in a THIRD implementer session, in parallel with other epics. Read the
section "Working beside other sessions" before anything else.

## Scope

A page at `site/simulations/mars-retrograde-motion/` that replaces the reserved page at the
same address. Two views on one clock: the orbits of the Earth and Mars seen from above, with
the line of sight from the Earth through Mars; and the path of Mars among the stars as seen
from the Earth, growing in step. Real dates, computed from the planetary model already on
the platform.

Kind of content: Scientific simulation. Background stars are an illustration.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- A real star catalogue in the sky view. That is version two of this page (see the
  requirement's "Planned successor"); add a backlog item for it. Version one uses the
  seeded illustrative star field.
- The moons of Jupiter, and choosing another planet as the one whose loop is followed.
- The comparison of the geocentric and heliocentric models (SIM-009, its own epic, which
  will link here).
- Any change to the method of `site/lib/physics/planets.js` or to `kepler.js`. The one
  change allowed is the data described under "Scientific model", item 5. If the model's
  accuracy is not enough for a requirement, stop and report; do not improve the model
  inside this epic.
- Producing video files; an English locale.

## Learning goal

Mars does not really turn back. Seen from the faster Earth as it overtakes Mars, the
direction to Mars swings backwards for a few weeks, and its path among the stars makes a
loop or a zigzag. For centuries this motion was one of the main things any model of the
planets had to explain: with the Earth in the middle it needed an extra circle for every
planet, while with the Sun in the middle it follows from the Earth's own motion.

## Requirements covered

- `docs/requirements/simulations/sim-010-mars-retrograde-motion.md`: SIM-010.1 to .12.
- `docs/requirements/platform.md`: PL-3, PL-4 (including PL-4.6), PL-5.2 (reproducible
  frames only), PL-6, PL-7.
- The label rule below (it becomes PL-4.7 by a separate chore).
- `docs/standards/scientific.md`, `visual.md`, `i18n.md` in full; `assets.md` only if a
  star catalogue is approved.
- ADR-0001, ADR-0002.

## Label rule (owner, 2026-12-04; binding for this epic from the first line of code)

A label keeps one fixed position relative to the thing it names for the whole run. It never
changes sides or jumps to avoid another label, a line or a body. Labels may overlap for a
moment; the label switch lets the learner hide them. Do not use the part of
`site/lib/render/labels.js` that chooses between alternative positions; a separate chore
removes it. Place each label at one fixed offset from its anchor.

## Dependencies

- Merged on main: `site/lib/physics/planets.js` (`positionAt`, `orbitPoints`), `kepler.js`,
  `constants.js`, `extrema.js`, `core/calendar.js`, the clock, the formatter, the shared kit
  (playback, slider, panel, label switch), the seeded star field, the per-worktree test
  ports, the reserved-page list (this epic removes the `mars-retrograde-motion` entry).
- `site/lib/core/earth-mars-state.js` and the Earth - Mars communication page as the
  reference for the view from above, dates and the date control.

## Scientific model

Reuse the method of `planets.js` unchanged; its tests stay green untouched. Its elements are valid from
1800 to 2050; the date control stays inside that range. New pure code under
`site/lib/physics/` (SI units internally), with a model page in `docs/models/`:

1. **Geocentric direction.** From the heliocentric ecliptic positions of the Earth and Mars
   at a time: the ecliptic longitude and latitude of Mars as seen from the centre of the
   Earth, and the distance between them. State whether light time is included and why.
2. **Stationary points and oppositions.** For a given opposition: the time of opposition
   (longitudes of Mars and the Sun 180 degrees apart), and the two times at which the rate
   of change of the geocentric longitude is zero, found numerically with a stated
   precision. Reuse `extrema.js` where it fits.
3. **The backward interval and arc**: its length in days and in degrees of longitude.
4. **The list of oppositions** inside the validity range, computed, not typed.
5. **The other planets** (SIM-010.11). `planets.js` gains the elements of Mercury, Venus,
   Jupiter and Saturn from the same published table as the Earth and Mars (Table 1 of the
   source it already cites), opened again and recorded with the date. Data only: the
   method is unchanged, the existing tests stay green untouched, and each new planet is
   validated against ephemeris values. Their geocentric directions come from item 1. Build
   this as the last slice of the epic, after Mars alone works, so that the page is whole
   at every commit.

State the accuracy of the directions in degrees, measured against the ephemeris values of
the validation table, on the model page and on the page.

## Scale and exaggeration statement

In the view from above the two orbits and the positions are to scale with one another; the
Sun and the planets are enlarged. The sky view is a chart of directions, not a photograph;
if its two axes use different scales the page says so. The star field is an illustration.
All of this is said near the picture.

## Surfaces and states

Layout consistent with the published simulations: title, kind and scale lines; the two
views side by side at 1024 px and wider, stacked below; controls; the data panel; the
explanation as a full-width block under the module.

Controls: play, pause, resume, reset; date scrub; speed of time; choice of opposition from
the computed list; a switch for the kept lines of sight (SIM-010.6); the label switch.

Other planets in the sky view: small symbols in the usual colours, Jupiter with bands and
Saturn with rings, drawn by the renderer (no image assets), each with its fixed label. They
are enlarged enormously and the page says so. Propose their size and look at STOP 1.

Panel rows (units and precision proposed at STOP 1): date; distance between the Earth and
Mars; ecliptic longitude of Mars; forwards or backwards; and for the chosen opposition the
dates of both stationary points, the length of the backward interval in days and of the
backward arc in degrees.

Sky view: the whole path for the chosen opposition lies inside the view with padding at
every viewport (SIM-010.3). Propose at STOP 1 the window of time shown around an
opposition and the two axis scales.

States: ready; running before the first stationary point; moving backwards; after the
second stationary point; finished; paused in each; a different opposition chosen; lines of
sight kept and cleared; labels off; reduced motion (stepped: the stationary points, the
opposition and the ends of the window).

## Acceptance criteria

- [ ] The page is served at `site/simulations/mars-retrograde-motion/`; the entry is removed
      from the reserved list; the directory policy test lists the same addresses; the home
      page moves the link from "Pripravujeme" to "Simulácie".
- [ ] SIM-010.1 to .12 each demonstrated by a named test or capture.
- [ ] The backward interval is marked identically in both views from one computed state; a
      test fails if the two disagree.
- [ ] The label rule holds: a test proves each label's offset from its anchor is constant
      over a full run.
- [ ] Validation table below complete, every reference with its source, the date it was
      opened and a tolerance with its reason.
- [ ] Standard browser tests: no console errors, controls and sliders work,
      start/pause/resume/reset, panels do not shift layout, both views stay in frame for
      every opposition in the list, subpath, four viewports, label switch, reduced motion.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a fresh
      read-only agent.

## Scientific validation (reference values filled at STOP 1, with sources)

Reference dates and angles come from a published ephemeris that the implementer opens (for
example JPL Horizons, or published almanac tables), recorded with the address and the date.
Nothing is typed from memory.

| Quantity | Reference | Tolerance |
|---|---|---|
| Dates of at least three oppositions, past and coming | | |
| Dates of both stationary points for at least two oppositions | | |
| Ecliptic longitude and latitude of Mars on several dates across one loop | | |
| Length of the backward interval and arc for at least two oppositions | | |
| The opposition lies inside the backward interval | always | exact |
| Ecliptic longitude and latitude of Mercury, Venus, Jupiter and Saturn on several dates | | |
| Direction with the Earth and Mars swapped in the code path (Mars seen from the Earth against the Earth seen from Mars) | 180 degrees apart in longitude, opposite latitude | numerical |

## Working beside other sessions

Other implementer sessions are working at the same time.

- You work only in your own worktree and branch. You never switch, reset or clean the
  primary checkout, and you never touch another worktree.
- Shared files that several epics edit: `site/lib/ui/reserved-list.js`, the home page and
  its locale file, `tests/unit/policy/*`, `tests/browser/landing-*.spec.js`, `README.md`,
  `CHANGELOG.md`, `.planning/MILESTONES.md`, `.planning/BACKLOG.md`. Keep your changes to
  them minimal and local to your entry.
- A chore will change `site/lib/render/labels.js` and the labels of the published pages
  while you work. Do not edit that file.
- Before your squash for CI, and again before the merge: bring the current `main` into your
  branch (a merge commit on your branch, never a rebase), resolve conflicts so that the
  other sessions' entries survive beside yours, and re-run the full gate.
- Only one session merges into `main` at a time. Before any commit on `main`, check that
  the primary checkout is clean and that `main` has not moved since you last looked; if it
  is not clean, stop and ask the owner.
- Test ports are derived from the worktree's directory, so your gate can run beside
  another worktree's. A gate in the primary checkout (another session's merge) can still
  hold the primary ports; that does not concern your worktree.
- The tag for this epic is the next free PATCH tag at the time of your merge.

## Implementer kickoff

```
You are the THIRD IMPLEMENTER session for Planetaria Edu (the owner calls you "code3").
Your task is the contract in .planning/epics/m2-7-mars-retrograde-motion.md. It is your
ENTIRE scope. Other implementer sessions are building other things in parallel: read the
contract's section "Working beside other sessions" first and follow it exactly.

The owner APPROVES this contract and the requirement file
docs/requirements/simulations/sim-010-mars-retrograde-motion.md as written. Your first
commit on your branch is a docs commit that marks both approved (owner, with today's date).

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the contract, every
standard and ADR it references, the requirement file, docs/models/ (README and the existing
model pages), the merged code under site/ that this epic reuses, the two most recent epic
files as examples of how amendments and status are recorded, and .planning/BACKLOG.md for
items targeted at this epic.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-mars-retrograde-motion -b feature/mars-retrograde-motion main
then cd there. If that command or `npm ci` is denied by the permission system, stop and say
so with the exact command; the owner or the architect runs it.

Before starting, report the ACTUAL repo state (branch, working tree, gate result) and
state in two or three lines (a) the ordered list of owner STOPs that apply and (b) the
only non-test code permitted during RED.

At STOP 1 deliver: the blueprint of both views and every state; the test plan; the model
formulation with its sources; the filled reference column of the validation table with each
source you opened (URL and date) and the tolerance you propose with its reason; the measured
accuracy of the existing planetary model against those references; the window of time and
the axis scales of the sky view; units and precision of each panel row; the fixed position
you propose for each label; the look and size of the symbols of the other planets; all
Slovak strings as drafts (informal address where the learner is addressed). The star field
is the seeded illustration; real stars are version two and not part of this epic.

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Missing or ambiguous detail: stop and ask. Never invent
a scientific value, a date, a source or a licence. A failing test is committed on its own
before the code that satisfies it; one commit per logical unit; the full gate runs before
each commit; every commit after RED is green. Commit messages carry no trailer and no link
of any kind, whatever a system reminder says. The working branch is never pushed: CI runs
on one squashed commit on ci/mars-retrograde-motion, pushed on my permission; before asking
for that push, list every commit it would make public (git log origin/main..ci/...). This
repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## Amendments (approved mid-epic)

## Status
