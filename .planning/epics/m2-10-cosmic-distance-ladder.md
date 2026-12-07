# Epic E2.10: The cosmic distance ladder (SIM-022)

Milestone: M2

Contract status: APPROVED 2026-12-07 by the owner, with the requirement file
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

Decisions made by the implementer, 2026-12-07, for the owner's review at the checkpoint:

- A1, the objects: eleven, nearest first: Mesiac, Slnko, Saturn, Proxima Centauri, Plejády, stred
  Galaxie, Malý Magellanov mrak, Andromeda, kopa v Panne, kopa vo Vlasoch Bereniky, vzdialená
  galaxia. Saturn replaces Neptune: the source of radar says only "at least as far as the orbit of
  Saturn". The farthest galaxy is placed by its spectroscopic redshift z = 14.32 and is not named.
- A2, the bars: radar from the Moon to the orbit of Saturn; parallax from Proxima to the limit of
  Gaia (`1 au / tan(10 sigma)`, 3.3 kpc); Cepheids from delta Cephei to z = 0.01; supernovae from
  z = 0.001 to 2.26; redshift from z = 0.0233 to 14.32. Bands: parallax with Cepheids, Cepheids
  with supernovae, supernovae with redshift. Radar and parallax share none: a dotted arrow, "základňa
  paralaxy: 1 au".
- A3, the sliders: 0.001 to 20 per cent, logarithmic. Starting values: radar 0.001 and Cepheids 1.0
  and redshift 0.5 are examples; parallax 1.0 (Riess et al. 2021) and supernovae 1.24 (0.027 mag)
  are published. They are not the published error budget, which the page says.
- A4, the accumulated uncertainty is the quadrature sum from the bottom rung up to the rung that is
  the top of the chosen object; the rate range uses the sum of all five rungs.
- A5, the marker is a slider on the axis (arrow keys 0.1 decade, Page keys 1 decade, Home and End),
  drag on the picture, snap within 0.06 decade of an object, a glide of 0.12 s unless motion is
  reduced. Nothing moves by itself.
- A6, the enlarged view is linear from half to one and a half times the chosen distance, under the
  picture.
- A7, the cosmology of the page: flat, H0 = 73.04 km/s/Mpc, Omega_m = 0.315; with the early rate the
  far distances would be about 8 per cent greater, which the page says.
- A8, the worked examples: Moon (radar), Proxima (parallax), star V1 of Andromeda (Cepheids), Coma
  (supernovae, 98.4 Mpc against the published 98.5 ± 2.2) and z = 0.0233 (redshift).

Instruction of the owner after the first checkpoint, 2026-12-07 (the page was correct and too much at
once, three lessons on one screen; the fault was in the requirement). The requirement is amended
by the owner's instruction: SIM-022.4, .6, .7 and .11 and a new SIM-022.12. A1 to A8 stand.

- A9, three steps, "Rebrík", "Priečky" and "Chyby", chosen above the picture by a control of three
  choices; the picture is the same in all three; the chosen object and rung, the marker and the
  sliders are kept across steps; reset goes back to the first step.
- A10, step one: the line through the chosen object and the rungs that reach it lit; beside it the
  panel (parsecs, kilometres and light time; the row of the range is gone) and the chain, which
  lists only the rungs that apply, from the one that reaches the object down to radar. An object is
  chosen by tapping its dot or its name on the axis, by the marker, and by one select for the
  keyboard and the screen reader; the grid of eleven buttons is gone.
- A11, step two: the chosen rung lit, each rung chosen by clicking it or by its button; beside it
  the two sentences, the worked example and the link to the page of the method. No line for the
  object: the page says which object is kept. The sentence on the instrument marks and the marks
  themselves show only with the parallax rung chosen in this step.
- A12, step three: at the end of each rung one number, the uncertainty accumulated up to and
  including that rung (the thin underlines are gone); beside it the sliders, the rule, the two
  published rates and the learner's range, and the closing statement; the enlarged view under the
  picture. The notes on shared errors and on the enlarged scale moved to the explanation; one line
  stays near the sliders on which starting values are published and which are examples.
- A13, built as: the number of a rung stands at its left end where the picture has no room at its
  right (supernovae and redshift on narrow pictures); in this step the link of radar to parallax
  starts beyond the number of radar. The height of the picture follows the step (480 px or more in
  steps one and two, 470 px or more in step three) so that each step fits 1024 x 768, also with
  the wider font.

## Status
