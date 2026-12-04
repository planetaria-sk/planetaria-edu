# Epic E2.2: Geocentric and heliocentric models (SIM-009)

Milestone: M2 · Item 2

Contract status: PROPOSED 2026-12-04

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

- [ ] The page is served at `site/simulations/geocentric-heliocentric/`; the entry is
      removed from the reserved list; the directory policy test lists the same addresses;
      the home page moves the link from "Pripravujeme" to "Simulácie".
- [ ] SIM-009.1 to .19 each demonstrated by a named test or capture.
- [ ] First scene: a test fails if the two models give different directions to Mars; the
      backward interval is marked from one computed state in all three views.
- [ ] Second scene: the greatest angle of Venus from the Sun is the same in both models;
      the lit fraction in Ptolemy's arrangement never exceeds one half; the strip of phases
      is computed.
- [ ] The explanation claims no more than SIM-009.9 and .18 allow, each historical
      statement with a source opened by the implementer.
- [ ] The label rule holds: each label's offset from its anchor is constant over a run.
- [ ] Validation table of the requirement complete, every reference with its source, the
      date it was opened and a tolerance with its reason.
- [ ] Standard browser tests: no console errors, controls and sliders work,
      start/pause/resume/reset, the scene switch, panels do not shift layout, everything
      stays in frame, subpath, four viewports, label switch, reduced motion.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a fresh
      read-only agent.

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

## Status
