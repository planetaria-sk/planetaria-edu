# Epic E1.6: Planetary transits (SIM-005)

Milestone: M1 · Priority 6

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-005-planetary-transits.md`, under the batch rules.

## Scope

A page at `site/simulations/planetary-transits/` that replaces the reserved page. A star's
disc with a planet crossing it and, in step with it, the light curve. A choice of planets
in four groups; a moon and rings leave their marks in the curve. Kind of content:
Scientific simulation; two models are labelled illustrative.

NOT included (backlog): limb darkening, noise, impact parameter; a search for transits in
data; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- One common depth scale: a logarithmic depth axis with percent labels, and a labelled
  enlarged view for the marks of the Earth's Moon (SIM-005.4, .7).
- The duration of each transit is shown in hours and the time axis is in hours (SIM-005.12).
- Layout: several views. Left: the star with the planet, and directly under it the light
  curve. Right: the choice of planet, the controls, the values.

## Decide and record

- The named exoplanets of group 3: confirmed planets whose radius and whose star's radius
  you open in a source (an institutional archive or the discovery paper). A class for
  which no source opens is left out, and the page says nothing about it.
- The dimensions of Saturn's rings from a source; their tilt and transparency as stated,
  chosen values.
- The two illustrative models: sizes chosen so that the marks are easy to see; labelled
  as not real objects on the page and in the selector.
- The lowest value of the logarithmic axis, so that the dip of Mars is visible and the
  flat level is not at the edge.
- Units and precision of each row of the panel.

## Model

New pure code under `site/lib/physics/`: the area of overlap of two discs (analytic), the
blocked area of a planet with a moon and with a ring including their overlaps, the light
curve as a function of the planet's position, the depth, the duration of a central transit
from orbital speed and stellar diameter. Model page in `docs/models/`.

## Dependencies

The page on a star field and transits (SIM-016) links here; link back to it. The shared
kit, the constants and the planetary data already on the platform.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [ ] The page is served at `site/simulations/planetary-transits/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [ ] SIM-005.1 to .12 each demonstrated by a named test or capture.
- [ ] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [ ] The page states its kind of content, what is and is not to scale, and its
      assumptions, near the picture.
- [ ] The label rule holds, proven by a test.
- [ ] Standard browser tests for this page: no console errors, every control, playback
      where the page has it, nothing shifts layout, everything stays in frame, subpath,
      four viewports, label switch, reduced motion.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; CI green on one
      squashed commit; completion audit by a fresh read-only agent.

## Amendments (decisions made under the batch rules, and anything approved later)

## Status
