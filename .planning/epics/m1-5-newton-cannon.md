# Epic E1.5: Newton's cannon (SIM-004)

Milestone: M1 · Priority 5

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-004-newton-cannon.md`, under the batch rules.

## Scope

A page at `site/simulations/newton-cannon/` that replaces the reserved page. The Earth with
an exaggerated mountain and a cannon; a ball fired horizontally at a speed chosen from
presets; its real two-body path: a fall, a circle, an ellipse, an escape. Several shots
stay on the stage for comparison. Kind of content: Scientific simulation; the mountain and
the cannon are an illustration.

NOT included (backlog): a speed slider; an adjustable launch altitude; the Moon; the
atmosphere; the rotation of the Earth; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- Speed by presets only, in this order: 120 km/h, 900 km/h, Mach 1, Mach 5, the circular
  speed, 10 km/s, the escape speed (SIM-004.7).
- Launch altitude fixed near the surface. Decide and record the altitude (a round value
  small against the radius of the Earth) and state it on the page.
- Layout: one picture; the stage tall, so that every ellipse the presets give is whole.

## Decide and record

- The reference speed of sound for the Mach presets: a standard sea-level value from a
  source you open; state it on the page.
- The close-up of SIM-004.8: how the short falls of the slow presets are made visible (an
  inset or a second scale), with the scale stated on the page.
- The time scale, and whether it differs between the slow falls and the orbits; any change
  of time scale is stated where it happens (scientific standard, section 3).
- Units and precision of each row of the panel.

## Model

Reuse `site/lib/physics/two-body.js` and `kepler.js` unchanged where they fit. New pure
code under `site/lib/physics/` for the path from a horizontal launch at a given radius and
speed (conic section, impact point on the sphere, classification, perigee, apogee, period),
with a model page in `docs/models/`. Energy and angular momentum conserved along every
path, proven by tests.

## Dependencies

Kepler's second law (layout and playback), the shared kit, the constants module.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [ ] The page is served at `site/simulations/newton-cannon/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [ ] SIM-004.1 to .13 each demonstrated by a named test or capture.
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
