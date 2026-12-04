# Epic E2.3: Jupiter's moons (SIM-011)

Status: Complete - 6cb0b18 (v0.0.10), 2026-12-04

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

- [x] The page is served at `site/simulations/jupiter-moons/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [x] SIM-011.1 to .15 each demonstrated by a named test or capture.
- [x] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [x] The page states its kind of content, what is and is not to scale, and its
      assumptions, near the picture.
- [x] The label rule holds, proven by a test.
- [x] Standard browser tests for this page: no console errors, every control, playback
      where the page has it, nothing shifts layout, everything stays in frame, subpath,
      four viewports, label switch, reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; CI green on one
      squashed commit; completion audit by a fresh read-only agent.

## Amendments (decisions made under the batch rules, and anything approved later)

All decided 2026-12-04 by the implementer under rule 1 of the batch rules.

- Method: circular orbits in the planes of the moons' equators, with the IAU rotation rates and
  poles (`pck00011.tpc`) and JPL's mean orbit radii. The epoch longitudes are derived from JPL
  Horizons over 2000-02-01 to 2001-02-01: with the prime meridians of the report as
  published, the error reached 0.68 radius on the test dates and 0.82 over 2000 to 2050, and
  moons changed order on two test dates.
- Tolerance 0.5 radius of Jupiter. Measured: 0.13 on Galileo's nights, 0.35 on the test dates,
  0.44 over 2000 to 2050; the circles set it (the eccentricity of Callisto alone gives 0.37).
  On Galileo's nights every moon is on the correct side and in the correct order, so the stop
  condition is not met.
- Nights offered: 7 to 15 January 1610, the first nine of the record; Galileo had clouds on 9
  and 14. Gregorian calendar, UT. Source: the Smithsonian Libraries copy, read in Latin.
- A row of the notebook is computed at 17:00 UT, its scale limited by its height: an early evening hour in Padua, one for all
  nights. The notebook has nine places and keeps the last nine nights.
- The linked copy: Smithsonian Libraries (CC0); nothing is embedded.
- The travel time of light is included (33 to 54 minutes).
- The table: offset in radii to one decimal, side, and place (beside, in front, behind).
- Second part: a chosen date opens a window of 30 nights inside 2000 to 2050; it opens first on
  2027-01-01, never on the date of the device.
- Time scales 2, 6 (first), 12 and 24 hours in a second; with reduced motion whole nights, one
  in a second.
- Both views show north of Jupiter up or on top and east to the left. The telescope view shows 28 radii either side;
  the view from above and the rows have their own, smaller scales, and the page says so.
- The record: Galileo's words are summarised beside a sentence on the computed row. Why a moon
  was not recorded is given only as a possibility.
- No star field on this page: a drawn star beside the planet would pass for a moon.
- Jupiter is drawn with the existing symbol of the Mars page, flattened; that file is unchanged.
- UT: the difference to the model's time is neglected (NASA: about two minutes or
  less).

### Validation, with its sources (all opened 2026-12-04)

- Periods and orbit radii: NASA NSSDC,
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html; JPL mean elements,
  https://ssd.jpl.nasa.gov/sats/elem/.
- Offsets and positions: JPL Horizons, https://ssd.jpl.nasa.gov/api/horizons.api (queries in
  `docs/models/jupiter-moons.md`, values in `tests/unit/_helpers/jupiterReference.js`).
- The planetary elements for 1610: https://ssd.jpl.nasa.gov/planets/approx_pos.html.

| Quantity | Tolerance | Measured |
|---|---|---|
| Periods of the four moons | 2e-6 d (last printed decimal) | within it |
| Largest offsets | 0.02 radius (printed to 0.01) | within it |
| Offsets, 20 dates of the tests | 0.5 radius (circles) | east 0.35 at most |
| Offsets, 7 to 15 January 1610 | 0.5 radius | 0.13 at most |
| Side and order on Galileo's nights | exact | all as in the ephemeris |
| Distance of Jupiter | 0.01 au | 0.006 au |
| Earth and Jupiter in 1610 | nominal errors of Table 2a | within them |

### Owner, 2026-12-04, on the handoff

"Both handoffs are APPROVED by the owner, with one UI fix and the answers below." Accepted: the
tolerance of 0.5 radius, the nine nights, the window of 30 nights, the wording on accuracy.

- [x] A1. "Rýchlosť času" stands directly under the row of buttons above it with no gap: add the
      normal spacing between the button row and the slider below it, as between the other control
      groups. Test first, at 1440 and 1024; nothing else in the layout changes and the module still
      fits both windows.

The approval of the merge holds only if the CI run is green and the merged tree is the tested one.

## Status

Kickoff received 2026-12-04 (implementer, branch `feature/jupiter-moons`).

### Handoff and merge, 2026-12-04

Handoff APPROVED by the owner, 2026-12-04, with the fix A1. CI run 47425341071 passed on the
squashed commit `c3d236c` of branch `ci/jupiter-moons-2`, on `main` at `b4c04e8`: 70 unit test
files, 1453 browser tests, 40 skipped. Its tree is `5a7ace6448094ab1fe57c5af5b31d0e0e883a9c9`.

Merged into `main` as `6cb0b18`, whose tree is the one CI tested, and tagged v0.0.10.
