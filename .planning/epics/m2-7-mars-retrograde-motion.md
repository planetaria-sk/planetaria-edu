# Epic E2.7: Apparent retrograde motion of Mars (SIM-010)

Status: Complete - 35055ce (v0.0.5), 2026-12-04

Milestone: M2 · Item 7

Contract status: APPROVED 2026-12-04 (owner approval)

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

- [x] The page is served at `site/simulations/mars-retrograde-motion/`; the entry is removed
      from the reserved list; the directory policy test lists the same addresses; the home
      page moves the link from "Pripravujeme" to "Simulácie".
- [x] SIM-010.1 to .12 each demonstrated by a named test or capture.
- [x] The backward interval is marked identically in both views from one computed state; a
      test fails if the two disagree.
- [x] The label rule holds: a test proves each label's offset from its anchor is constant
      over a full run.
- [x] Validation table below complete, every reference with its source, the date it was
      opened and a tolerance with its reason.
- [x] Standard browser tests: no console errors, controls and sliders work,
      start/pause/resume/reset, panels do not shift layout, both views stay in frame for
      every opposition in the list, subpath, four viewports, label switch, reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a fresh
      read-only agent. (One documents commit is the exception: see
      Deviations.)

## Scientific validation (reference values filled at STOP 1, with sources)

Reference dates and angles come from a published ephemeris that the implementer opens (for
example JPL Horizons, or published almanac tables), recorded with the address and the date.
Nothing is typed from memory.

| Quantity | Reference | Tolerance |
|---|---|---|
| Dates of at least three oppositions, past and coming | JPL Horizons (DE441, mar099), opened 2026-12-04: 2003-08-28, 2018-07-27, 2022-12-08, 2027-02-19, 2029-03-25, 2035-09-15; IMCCE table of oppositions (opened 2026-12-04) as cross-check | 0.1 d; measured error at most 0.03 d |
| Dates of both stationary points for at least two oppositions | Same Horizons vectors, stationary points in ecliptic longitude: 2018, 2020, 2027, 2033 | 0.2 d; measured error at most 0.09 d |
| Ecliptic longitude and latitude of Mars on several dates across one loop | Same, six dates (five across the loop of 2027, one in 2018) | 0.03 and 0.01 deg, 100 000 km; tied to the stated accuracy of Table 1 |
| Length of the backward interval and arc for at least two oppositions | Same Horizons vectors: 2018, 2020, 2027, 2033 (no published arc was found) | 0.2 d and 0.02 deg; measured error of the arc at most 0.009 deg |
| The opposition lies inside the backward interval | always | exact |
| Ecliptic longitude and latitude of Mercury, Venus, Jupiter and Saturn on several dates | JPL Horizons (DE441), opened 2026-12-04: 1850-03-01, 2003-02-27, 2027-03-03, 2047-02-26 | longitude 0.03, 0.05, 0.25, 0.35 deg; latitude 0.01, 0.01, 0.02, 0.02 deg; above the measured differences, see the model page |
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

Contract and requirement: APPROVED. Owner message of 2026-12-04: "The owner APPROVES this
contract and the requirement file docs/requirements/simulations/sim-010-mars-retrograde-motion.md
as written."

STOP 1: APPROVED. Owner message of 2026-12-04: "STOP 1 of epic E2.7: APPROVED by the owner,
with the decisions below."

Where an item below differs from the text above, the item holds.

- [x] 2026-12-04 A1 (change) The four data rows in `planets.js` (Mercury, Venus, Jupiter,
      Saturn) and their tests stay, for reuse by other pages. This page draws only Jupiter and
      Saturn: no symbol, label, string or render test for Mercury or Venus. The sentence that
      says why the two inner planets are not seen stays; the accuracy sentence names only the
      bodies the page shows (Mars, Jupiter, Saturn).
- [x] 2026-12-04 A2 (owner instruction to amend the protected requirement file) SIM-010.11
      reads "Jupiter and Saturn are shown ... whenever they lie inside the field ..." and gains
      the sentence that Mercury and Venus are never inside the field near an opposition of
      Mars, and that the page says so. The rest of the requirement is unchanged.
- [x] 2026-12-04 A3 The date scrub covers the window of the chosen opposition only.
- [x] 2026-12-04 A4 JPL Horizons, processed by the implementer, is the reference for the dates
      of the stationary points, the durations and the arcs; the published SEDS and IMCCE values
      are cross-checks. The model page records the exact Horizons settings and says that
      published dates of stationary points differ by definition (ecliptic longitude or right
      ascension).
- [x] 2026-12-04 A5 Longitudes are referred to the J2000 equinox, and the page says so.
- [x] 2026-12-04 A6 The path and the marking of the backward interval grow with time.
- [x] 2026-12-04 A7 Jupiter's symbol has the Great Red Spot as well as the bands,
      recognisable at its size. Saturn's symbol as proposed at STOP 1.
- [x] 2026-12-04 A8 The motion row of the panel uses "priamy pohyb" and "spätný pohyb".
      "zastávka" stays.
- [x] 2026-12-04 A9 (approved as proposed at STOP 1) Blueprint, layout, sky field of 44 by 11
      degrees with the latitude stretched 3 times and said so, controls, panel rows with the
      added opposition row, states, fixed label positions, seeds, model formulation, validation
      tables and tolerances, test plan; all strings as drafts. The tolerances chosen after
      measuring are accepted because each is tied to the stated accuracy of the source table;
      the model page says so.
- [x] 2026-12-04 A10 The item of the backlog about links from the reserved pages stays where
      it is.
- [x] 2026-12-04 A11 A capture at STOP 2 confirms that Jupiter lies inside the field in the
      default state (opposition of 19 February 2027).
- [x] 2026-12-04 A12 Failing tests are committed on their own first, one commit per logical
      unit, the full gate and `bash scripts/guard.sh staged` before each commit, the other
      planets as the last slice, no trailer and no link; stop at the screenshot checkpoint.

STOP 2: APPROVED with two changes. Owner message of 2026-12-04: "STOP 2 of epic E2.7:
APPROVED by the owner, with two changes."

- [x] 2026-12-04 A13 (change, test first) The labels of the stationary points stay fixed but
      stand beside their markers: the 1st to the left of its marker (the side of greater
      longitude), the 2nd to the right. The opposition label stays centred above. This holds for
      all 118 oppositions; a test proves each offset constant over a run and every label inside
      the field at the four viewports. A label that would leave the field for some opposition is
      reported; the side is not made conditional.
- [x] 2026-12-04 A14 (change, test first) On the calendar day of a stationary point the motion
      row reads "zastávka", otherwise "priamy pohyb" or "spätný pohyb"; the reduced-motion steps
      that land on the stationary points therefore show "zastávka". No layout shift.

Accepted at STOP 2: the view sizes as built, the three source link texts, the shortened accuracy
sentence, the placement of the statements and of "Ďalší krok", the corrected tests and the two
defects found and fixed in the self-review.

STOP 3: APPROVED. Owner message of 2026-12-04: "STOP 3 of epic E2.7: APPROVED by the owner,
who also viewed the page locally and calls it ready for publication."

- [x] 2026-12-04 A15 (reading of A13) "Every label inside the field" means the station and
      opposition labels. The name of Jupiter or Saturn is clipped with its planet at the edge of
      the field.
- [x] 2026-12-04 A16 (owner instruction to amend the protected requirement file) SIM-010.7
      lists the motion as forwards, backwards, or stationary on the day of a stationary point.
      The matching backlog item is removed.
- [x] 2026-12-04 A17 (owner instruction to amend the protected requirement file) The section
      "Planned successor" gains, for version two, the filter of the opposition list by the other
      planets in the sky view and the switch of the constellations with their lines and Slovak
      names, from a cited source. Both are added to the backlog item for version two.
- [x] 2026-12-04 A18 A backlog item asks for the Horizons reference data behind the accuracy
      sentence in the repository with a test that reproduces the figures; until then the model
      page says how they were obtained.

Accepted at STOP 3: the 0.3 px case with a wide font; the tests added after the completion
audit without a second audit.

## Deviations

- 2026-12-04, commit "docs: add SIM-010 to the readme, changelog, milestones and backlog and
  check off the amendments of E2.7": made after a gate that had exited 1, against the rule that
  every commit after RED is green. The commit was chained after the gate in one command. The
  failure was a unit test of this epic that passed 5 s on a busy machine; it was corrected in the
  next commit but one, after which the gate passed. History was not rewritten. Accepted by the
  owner at STOP 3. From then on a commit is never chained after a gate in the same command.

## Status

Status: Complete - 35055ce (v0.0.5), 2026-12-04 (squash merge on the owner's approval of
2026-12-04, with CI green on the squashed branch commit).

CI passed on the squashed commit acc24e9 of branch `ci/mars-retrograde-motion` (run
47310268403). The tree of the merge commit 35055ce differs from the tree CI tested by what `main`
gained after the CI branch was made: the reserved page of SIM-016 (5a9c5e8, 1c2c2e6) and the
resolution that keeps both sets of entries. CI has not run on that combination. The full gate
passed on it on the feature branch before the merge, on a tree identical to that of 35055ce, and
passed again on `main` before this record was committed.
