# Epic E2.1: Gravitational lens (SIM-008)

Milestone: M2 · Item 1

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-008-gravitational-lens.md`, under the batch rules.

## Scope

A page at `site/simulations/gravitational-lens/` that replaces the reserved page. One
point-mass lens. A flat side view with the two light paths that reach the observer, and
the observer's view with the computed images of an extended source: two images, arcs, and
the ring when the source is exactly behind the lens. A sweep carries the source across.
Kind of content: Scientific simulation in the thin-lens approximation.

NOT included (backlog): an extended lens with four images; a three-dimensional side view;
time delays; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- The side view is flat. No second lens type. The sweep is required (SIM-008.11).
- Light paths are smooth curves that bend most near the lens (SIM-008.5).
- Layout: several views. Left: the side view and the observer's view side by side. Right:
  the controls, the presets, the values.

## Decide and record

- The three presets (a star, a galaxy, a cluster): mass and distances from sources you
  open, with the Einstein radius they give compared with a published value for a
  comparable system. A preset you cannot source is left out.
- The smooth curve used for a path: one stated construction whose directions far from the
  lens are those of the lens equation; the page says the region of bending is drawn wider
  than it is.
- The size of the source and the range of the mass control.
- Duration and time scale of the sweep; the steps of the reduced-motion mode (far, first
  arcs, ring, and back).

## Model

New pure code under `site/lib/physics/`: the Einstein radius, the lens equation and its
two images, the magnification, the mapping of an outline through the lens. Model page in
`docs/models/`.

## Dependencies

The Supernova Refsdal page: link to it as a real example, and reuse its drawing parts
where they fit without changing them. The shared kit.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [ ] The page is served at `site/simulations/gravitational-lens/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [ ] SIM-008.1 to .12 each demonstrated by a named test or capture.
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
