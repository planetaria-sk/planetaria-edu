# Epic E2.3: Jupiter's moons (SIM-011)

Milestone: M2 · Item 3

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-011-jupiter-moons.md`, under the batch rules.

## Scope

A page at `site/simulations/jupiter-moons/` that replaces the reserved page. Jupiter and
its four large moons as seen through a telescope, night by night, with a view from above
in step and a notebook of rows, one per night. The dates begin with Galileo's nights of
January 1610 and continue with 2000 to 2050. Kind of content: Scientific simulation on
real dates; Jupiter's bands and spot are an illustration.

NOT included (backlog): shadows and eclipses of the moons; a reproduction of Galileo's
drawings; other planets' moons; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- The date control has two parts: January 1610 first, then 2000 to 2050 (SIM-011.6).
- Galileo's drawings: a link to an institution's copy, nothing embedded (SIM-011.9).
- Layout: several views. Left: the telescope view and the view from above, and under them
  the notebook of nights. Right: the controls and the table of values.

## The model, and the one extension allowed

The platform's planetary model is valid from 1800 to 2050 and refuses other dates. For
1610 this epic may add, as NEW data and code beside `site/lib/physics/planets.js` (which
stays unchanged, its tests untouched), the long-range elements of the Earth and Jupiter
from the same published source the model already cites, valid for the year 1610. For the
moons: circular orbits with published periods and radii and published reference positions
at a stated epoch, or a published low-accuracy method you open; state which.

Validate against a published ephemeris you open: the offsets of the four moons on several
modern dates and on at least two of Galileo's nights. Decide and record the tolerance from
the accuracy you measure.

**Stop early** if, on Galileo's nights, the model does not put each moon on the correct
side of Jupiter and in the correct order. The 1610 part is never shown with wrong
positions. Report the measured errors; the owner decides.

## Decide and record

- Which nights of January 1610 are offered, from a source you open for Galileo's
  observations; the calendar and the time standard stated on the page.
- The time of night used for a row of the notebook (one stated time each night).
- The institution whose copy of the drawings is linked.
- Whether the travel time of light is included.
- Units and precision of the table.

## Dependencies

The Mars retrograde page (dates, the date control, planet symbols: reuse its drawing of
Jupiter if it fits, without changing that page). The shared kit.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [ ] The page is served at `site/simulations/jupiter-moons/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [ ] SIM-011.1 to .15 each demonstrated by a named test or capture.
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
