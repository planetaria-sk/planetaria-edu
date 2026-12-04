# Epic E1.7: Cepheids and distance (SIM-007)

Milestone: M1 · Priority 7

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-007-cepheids-and-distance.md`, under the batch rules.

## Scope

A page at `site/simulations/cepheids-and-distance/` that replaces the reserved page. Two
pulsating stars as seen on the sky, the same two with their distances, and both light
curves on one chart. The period gives the true luminosity; with the apparent brightness it
gives the distance. Kind of content: Scientific simulation with model stars.

NOT included (backlog): the Leavitt mode (plotting period against brightness); extinction;
other bands; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- Layout: several views. Left: the sky view and the view with distances side by side, and
  under them the chart of the two light curves. Right: the controls, the presets, the
  table of values.

## Decide and record

- The period-luminosity calibration: one published relation for classical Cepheids whose
  paper or institutional page you open; quote the band, the coefficients and the scatter.
  If you cannot open one, stop: the page cannot be built without it.
- The shape of the light curve: a published description (for example Fourier coefficients
  of a named Cepheid) you open; if none opens, a smooth asymmetric curve with a stated
  fast rise and slow decline, labelled on the page as a schematic shape.
- The check star of the validation table: left out if no published distance and mean
  magnitude can be opened.
- The mapping from flux to drawn brightness (SIM-007.10): one stated function.
- Units and precision of each row of the table.

## Model

New pure code under `site/lib/physics/`: absolute magnitude from period, flux and apparent
magnitude from distance, the distance modulus, the brightness as a function of phase.
Model page in `docs/models/`.

## Dependencies

The shared kit; Kepler's second law for playback and reduced motion.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [ ] The page is served at `site/simulations/cepheids-and-distance/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [ ] SIM-007.1 to .12 each demonstrated by a named test or capture.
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
