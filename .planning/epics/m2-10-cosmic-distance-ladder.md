# Epic E2.10: The cosmic distance ladder (SIM-022)

Milestone: M2

Contract status: APPROVED 2026-12-07 by the owner, amended the same day for revision 2 of
the requirement (see Amendments), with the requirement file
`docs/requirements/simulations/sim-022-cosmic-distance-ladder.md`, the title "Rebrík
kozmických vzdialeností" and the address `cosmic-distance-ladder/`.

## Scope

A new page at `site/simulations/cosmic-distance-ladder/`. One logarithmic axis of distance
from the Moon to the far galaxies, with familiar objects on it and five methods of
measuring distance drawn above it as rungs. Where rungs share distances, the lower
calibrates the upper. The learner chooses an object and sees which rungs reach it and the
chain beneath; chooses a rung and sees how it works with a computed example; and sets an
uncertainty for each rung to see how errors climb, ending with the two published values of
the rate of expansion that do not agree. Kind of content: explainer with computed examples.

The owner approved a sketch. A rendering of it is the reference for the look of the
picture and the right-hand panels; the building session is told where it is.

NOT included (backlog): further rungs; a page on the disagreement about the rate of
expansion; any animation that runs by itself; video files; an English locale.

## Rules

Built under `.planning/epics/batch-2026-12-rules.md`, with these points:

- This page is built by the integrating session, which also runs the gate, but only on the
  owner's word after he has looked at the page.
- One stop before the gate: a screenshot checkpoint for the owner.
- Stop rule: a command refused because of its form is repeated in the plain form, as
  separate commands; a plain single command refused twice means stop and report; a refusal
  is never worked around by other means.
- Web sources are read in a plain form: one simple request per source saved to a file in
  the scratch directory and read with the Read tool, or the read-only web-fetch agent.
- Chore c9 applies: every measured value in a text goes through the formatter by a
  placeholder; the page is added to the number format tests.

## Decisions already made (owner and architect, 2026-12-07)

- Five rungs, in this order from the bottom: radar and laser ranging; parallax; Cepheids;
  supernovae of type Ia; the redshift with Hubble's law.
- The link from radar to parallax is drawn as a dotted arrow named "základňa paralaxy:
  1 au", not as a shared band.
- The interactive part is the sliders of uncertainty, one per rung (SIM-022.6, .7).
- The default object is the Andromeda galaxy, the default rung the Cepheids: the example
  then agrees with the Cepheid page's preset for Andromeda.
- Colours of the rungs are data colours of this page; none is the interface's accent. The
  accent marks the chosen object, the chain and the calibration bands.

## Decide and record

- The distance of each object on the axis, the reach of each method, the peak brightness of
  a type Ia supernova, and the two rates of expansion with their uncertainties: each from a
  source you open, with the sentence or table entry quoted. The Small Magellanic Cloud,
  the Andromeda galaxy and the Galactic centre are already sourced on the Cepheid page:
  use the same values and sources. A value you cannot source is left out, and the page is
  built without it; if a whole rung cannot be sourced, stop and report.
- The starting value of each slider: a published typical uncertainty where you can open
  one; otherwise a round value labelled on the page as an example. The range of each
  slider.
- The enlarged linear view of SIM-022.7: where it sits and what range it shows.
- How the chain reads for objects that only the lower rungs reach, and for the two rungs
  at the top.
- The wording of the one sentence on shared errors (SIM-022.6) and of the closing
  statement (SIM-022.8), kept to what the sources say.
- Units and precision of every number. Slovak terms from a source for terminology or the
  forms the i18n standard prescribes.

## Model

New pure code under `site/lib/physics/`: the reach of a set of methods at a distance; the
chain under a rung; the accumulated uncertainty; the scaling of the expansion rate. The
worked examples call the existing models (`parallax.js`, `cepheid.js`, the cosmology
code): no formula of another page is written a second time. Model page in `docs/models/`.

## Acceptance criteria

- [ ] The page is served at `site/simulations/cosmic-distance-ladder/`; the home page lists
      it under "Simulácie"; the directory policy test lists the address.
- [ ] SIM-022.1 to .11 each demonstrated by a named test or capture.
- [ ] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [ ] Every range, distance and published uncertainty on the page traces to a quoted
      sentence or table entry of a source that was opened.
- [ ] The examples are proven to come from the other pages' models: a test fails if a
      value of an example differs from what that model returns.
- [ ] The page states its kind of content and what is not to scale, near the picture.
- [ ] The label rule (PL-4.7) holds, proven by a test; no two labels lie on each other for
      any choice of object, at 1440, 1024 and 390.
- [ ] The module fits 1440 x 900 and 1024 x 768 without scrolling, also with a wider font,
      and every state is also read with a wider font, as on the CI machine.
- [ ] Standard browser tests: no console errors, every control, nothing shifts layout,
      subpath, four viewports, label switch, reduced motion, keyboard.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; completion audit by a
      fresh read-only agent; CI green on the commit that is merged.

## Amendments (decisions made while building, and anything approved later)

### Revision 2 of the requirement, 2026-12-07 (owner)

The owner reviewed the built page (one picture, then three steps) and asked for a new
design, approved from a second sketch. Requirement revision 2 replaces revision 1 in full,
and this amendment replaces the Scope, the Decisions and the acceptance line "SIM-022.1 to
.11" above. Everything else in this contract stands.

- Scope: the page has two views, "Rebrík" (an upright ladder with the detail of a chosen
  rung) and "Kde ten objekt naozaj je" (one distance line with seven objects as bars and
  five live sliders). In addition a reserved page at `site/simulations/crisis-in-cosmology/`
  with the title "Kríza v kozmológii", made the way the platform's reserved pages are made,
  listed on the home page under "Pripravujeme".
- The work continues on the existing branch. Model code, sources and tests that still
  apply are kept; the three steps, the horizontal ladder and their tests are removed. No
  history is rewritten.
- Decided: rungs run from top to bottom; the further methods are beside the ladder and
  hidden by default; the default rung is the Cepheids; errors add in quadrature; units are
  au, then ly, kly, Mly, Gly; far objects by their distance today; the Hubble constant is a
  link and not a rung; the Small Magellanic Cloud is not in view 2 (it would lie on the
  Large one).
- Decide and record, in addition: for every object, the source that shows by which method
  its distance was measured (SIM-022.5); which place inside the Galaxy stands on the
  Cepheid rung and with what caption; the parameters of the cosmology used for the
  distances today and for the edge; for every picture the photograph, its licence as
  verified on the source's own page, and its registry record, or the decision to draw it
  (SIM-022.6); the size of each picture file, kept small.
- Acceptance: SIM-022.1 to .17 each demonstrated by a named test or capture; a test proves
  that no labels of view 2 lie on each other at 1440, 1024 and 390, also with a wider font;
  a test proves that the bars, the ranges and the edge follow the sliders; the link to
  `crisis-in-cosmology/` opens the reserved page; every photograph has a registry record
  and a credit.
- Version on merge: `v0.10.0`.

## Status
