# Epic E2.9: From a star field to an exoplanet (SIM-016)

Step A status: merged - 5a9c5e8, 2026-12-04 (untagged; CI green on 8d43592, the same tree).
Step B is open: the epic is not complete.

Milestone: M2 · Item 9 (added by the owner, 2026-12-04, with priority)

Contract status: APPROVED 2026-12-04 (owner: "The owner APPROVES this contract and the
requirement file docs/requirements/simulations/sim-016-star-field-transits.md as written,
including the address star-field-transits, the title \"Od hviezdneho poľa k exoplanéte\" and
the reserved-page description given in the contract.")

This epic runs in its own implementer session, in parallel with other epics. Read the
section "Working beside other sessions" before anything else. The owner wants it published
quickly: keep the scope exactly as written, propose nothing extra, and bring every doubt to
the owner at once.

## Scope

A page at `site/simulations/star-field-transits/`. A real TESS image of a star field; a
button that starts an observation; a few stars that dim briefly and repeatedly; each is
marked on its first dip and gets a row in a library panel, with a small cut-out of the
star and its light curve recorded live.

Kind of content: Authentic observation with an illustration on top. The image is real. The
dimming, the periods and the light curves are an illustration and are exaggerated; the
page says so.

The epic has two steps, each merged on its own.

**Step A: reserve the address (fast, first).** The address goes into documents that are
about to be sent out. Add one entry to the reserved-page list for `star-field-transits`,
exactly as the other reserved pages are made (the shared module, a fixed seed, the title
and description below in the locale file, the directory policy test, the home page under
"Pripravujeme", the reserved-page tests). Then one squashed commit on
`ci/star-field-transits-page`, CI, squash merge untagged. Step A has no blueprint or
screenshot STOP: its only STOP is the handoff, with one capture at 1440 and 390. Strings,
approved by the owner:

- Title: "Od hviezdneho poľa k exoplanéte"
- Description: "Ďalekohľad TESS sleduje naraz tisíce hviezd. Simulácia ukáže na skutočnej
  snímke hviezdneho poľa, ako sa hľadajú hviezdy, ktorých jas opakovane nepatrne klesne, a
  ako sa ich jasnosť zaznamenáva do svetelnej krivky. Pravidelne sa opakujúce poklesy môžu
  prezradiť planétu."

**Step B: the simulation.** It replaces the reserved page at the same address, removes the
entry from the reserved list and moves the home page link to "Simulácie". Step B follows
the full cycle with its three STOPs. Do its STOP 1 work (reading, the image and its
licence, the blueprint) while the CI of step A runs.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Real planet-hosting stars of the field with their published periods (a later version).
- A realistic transit shape with limb darkening; noise in the curves; a search algorithm
  that finds the periods; any machine learning.
- Producing video files; an English locale.

## Learning goal

A telescope such as TESS watches thousands of stars at once, for weeks. A star that dims
slightly again and again, at regular intervals, may have a planet passing in front of it.
Each such star is picked out and its brightness is recorded over time as a light curve;
the repeating dips are the signal astronomers and computer programs look for.

## Requirements covered

- `docs/requirements/simulations/sim-016-star-field-transits.md`: SIM-016.1 to .13.
- `docs/requirements/platform.md`: PL-3, PL-4 (including PL-4.6), PL-5.2 (reproducible
  frames only), PL-6, PL-7.
- The label rule: a label keeps one fixed position relative to the thing it names; it
  never jumps to avoid another. Do not use the part of `site/lib/render/labels.js` that
  chooses between positions.
- `docs/standards/scientific.md`, `visual.md`, `i18n.md`, `assets.md` in full.
- ADR-0001, ADR-0002.

## Dependencies

- The object detection `findObjects` of epic E2.8 (SIM-015), which another session is
  building now. The stars that dim are chosen from what it returns for the TESS image
  (SIM-016.5). If it is not on `main` when you reach the implementation of step B, stop
  and report: do not write a second detection, and do not copy the other branch's code.
  Everything of step B that does not need it (state, timing, light curves, renderer with
  injected star positions, tests) can be built first.
- The seeded generator, the clock, the shared kit (playback, panel, label switch), the
  reserved-page module.

## The asset

A TESS image of a star field from a NASA source, at a magnification at which single stars
are seen. Open the image's own page and the usage terms, quote the wording, and make the
registry record before the file is used, as for the image of the Supernova Refsdal page.
NASA's Scientific Visualization Studio has moved to https://science.nasa.gov/svs/ ; its
older svs.gsfc.nasa.gov addresses no longer answer. Choose a published size that respects
the repository's file size limit. If the terms do not permit the use, stop and report.

## State and timing (illustration, one state drives everything)

A pure state function under `site/lib/core/` (100% line coverage applies):

- Parameters from the seeded generator, fixed for the page: which of the detected stars
  dim (proposed 5 or 6), and for each its period and the moment of its first dip, such
  that every star dips at least three times within the run and no two first dips coincide.
- `state(time)` returns for each star: whether it has been discovered (its first dip has
  begun), whether it is dimmed now, and its recorded light curve up to now.
- A star is dimmed on the image if and only if its curve is in a dip at that time.
- Progress 0 is the initial state exactly; reset returns to it; a frame is reproducible.

Propose at STOP 1: the length of the run, the stated time scale, the periods, the length
and the drawn depth of a dip, and the shape of the dip in the curve.

## Surfaces and states

Layout consistent with the published simulations: title, kind line and the honesty
statement above; the image stage on the left and the library panel on the right at 1024 px
and wider, stacked below; the controls; the explanation as a full-width block; credit and
sources.

Library: one row per discovered star, in the order of discovery. Left: the enlarged
cut-out of the star with its number. Right: its light curve, drawn from the moment of
discovery, on a time axis shared by all rows. Rows are reserved from the start so that
nothing shifts when a star is discovered.

Controls: "Začať pozorovanie" (start), pause, resume, reset; the label switch; with
reduced motion a step button that goes to the next dip.

States: ready; observing with no star discovered yet; first star discovered; several rows
recording; a star dimmed for the second and third time; finished; paused in each; one star
chosen; labels off; reduced motion.

## Acceptance criteria

- [ ] Step A: the reserved page answers at `site/simulations/star-field-transits/`, is
      listed on the home page under "Pripravujeme", and the directory policy test includes
      the new address; merged before step B's first code.
- [ ] Step B: the simulation is served at the same address, the entry is removed from the
      reserved list, and the home page lists it under "Simulácie".
- [ ] SIM-016.1 to .13 each demonstrated by a named test or capture.
- [ ] No star position is typed by hand; the choice of stars, the periods and the first
      moments come from the seeded generator; a test records them.
- [ ] A dip is in a curve if and only if the star is dimmed on the image at that time.
- [ ] The honesty statement is visible at every viewport: the dimming is an illustration
      and exaggerated; nothing is claimed about these stars; the real depth of a transit
      is given as a cited fact.
- [ ] The asset has a registry record with the wording read on its own page; the credit is
      shown in full beside the image.
- [ ] Standard browser tests: no console errors, start/pause/resume/reset, choosing by
      pointer and keyboard, nothing shifts layout, subpath, four viewports, label switch,
      reduced motion.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a fresh
      read-only agent.

## Working beside other sessions

Other implementer sessions are working at the same time.

- You work only in your own worktree and branch. You never switch, reset or clean the
  primary checkout, and you never touch another worktree. Never start a gate in the
  primary checkout unless you are in the middle of your own merge there.
- Shared files that several epics edit: `site/lib/ui/reserved-list.js`, the home page and
  its locale file, `tests/unit/policy/*`, `tests/browser/landing-*.spec.js`, `README.md`,
  `CHANGELOG.md`, `.planning/MILESTONES.md`, `.planning/BACKLOG.md`,
  `assets/registry/README.md`. Keep your changes to them minimal and local to your entry.
- Do not edit `site/lib/render/labels.js`; a chore is changing it.
- Before your squash for CI, and again before the merge: bring the current `main` into your
  branch (a merge commit on your branch, never a rebase), resolve conflicts so that the
  other sessions' entries survive beside yours, and re-run the full gate.
- Only one session merges into `main` at a time. Before any commit on `main`, check that
  the primary checkout is clean and that `main` has not moved since you last looked.
- The tag for step B is the next free PATCH tag at the time of your merge.

## Amendments (approved mid-epic)

## Status
