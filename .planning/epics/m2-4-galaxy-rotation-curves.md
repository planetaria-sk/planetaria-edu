# Epic E2.4: Galaxy rotation curves (SIM-012)

Milestone: M2 · Item 4

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-012-galaxy-rotation-curves.md`, under the batch rules.

## Scope

A page at `site/simulations/galaxy-rotation-curves/` that replaces the reserved page. A
chart of orbital speed against distance from the centre of a galaxy, with a slider for the
amount of dark matter, beside a galaxy seen from above whose markers orbit at those
speeds. The observed rotation curve of a real galaxy stays on the chart for comparison.
Kind of content: Scientific simulation of a documented mass model; observed points, if
shown, are an authentic observation.

NOT included (backlog): other galaxies; alternative theories of gravity; the distribution
of gas as a separate part unless the cited model has it; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- The amount of dark matter is a slider from none upwards, with its share of the mass
  inside a stated radius shown in percent; the documented amount is marked and is the
  default (SIM-012.3).
- The observed curve stays visible at every setting (SIM-012.5).
- Layout: several views. Left: the chart and the galaxy view side by side, and under them
  the comparison with the Solar System. Right: the controls and the values.

## Decide and record

- The galaxy, its published mass model (the parts and their parameters) and the data set
  of its measured rotation curve. Look first at published collections of rotation curves
  offered for reuse; read the terms on the collection's own page and quote them.
- **The observed curve.** If the terms plainly permit showing the measured points: show
  them with their uncertainties and the citation, with a registry record for the data.
  If they do not, or cannot be read: show the curve of the published fitted model instead,
  labelled on the chart as "published fit to the observations" with its source, never as
  measurements. If neither a data set nor a published model can be opened, stop.
- The halo profile: the simplest one the cited source uses.
- The radius inside which the dark-matter share is stated; the range of the slider.
- The fixed axes of the chart; the time scale of the motion in the galaxy view.
- Units and precision of the values.

## Model

New pure code under `site/lib/physics/`: the circular speed of each part of the mass
model, the total, the enclosed mass, the orbital period, the share of dark matter. Model
page in `docs/models/`.

## Dependencies

The shared kit; the planetary data for the Solar System comparison.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [ ] The page is served at `site/simulations/galaxy-rotation-curves/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [ ] SIM-012.1 to .11 each demonstrated by a named test or capture.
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
