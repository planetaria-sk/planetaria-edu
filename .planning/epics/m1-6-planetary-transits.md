# Epic E1.6: Planetary transits (SIM-005)

Status: Complete - 39698d7 (v0.0.15), 2026-12-05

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

- [x] The page is served at `site/simulations/planetary-transits/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [x] SIM-005.1 to .12 each demonstrated by a named test or capture.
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

- [x] A1 (owner, 2026-12-05, for this epic only): when a command is refused by the permission
      system, the session tries once to reach the same end in a simpler, plainly read-only
      form. It stops only if that is refused too, or if the command was not read-only.
- [x] A2 (owner, 2026-12-05): a value missing from the archive's default parameter set comes
      from another published set or from the paper, with its citation, never from an estimate.
      A duration computed from sourced values is labelled as computed.
- [x] A3 (owner, 2026-12-05): a planet is called rocky only where its source plainly says so;
      otherwise another planet is chosen, or the class is left out. The page says that
      "mega-Earth" is an informal name.
- [x] A4 (owner, 2026-12-05): a planet with no published depth is validated by (Rp/Rs)^2 from
      its sourced radii, and the validation table says that this compares radii, not a
      measured depth.
- [x] A5 (owner, 2026-12-05): the published depth and duration of the Earth's transit are
      those of Batalha 2014 (PNAS 111, 12647), quoted with the sentence.
- [x] A6 (owner, 2026-12-05, for this epic; replaces the wording of A1): a command refused
      because of its form (a chain, a loop, a check joined to a commit, an inline program) is
      repeated in the plain form the rules ask for, as separate commands. A plain single command
      that is refused is tried once more in a simpler way; if that is refused too, the session
      stops. A refusal is never worked around by other means.
- [x] A7 (owner, 2026-12-05): the exoplanets are HD 209458 b, GJ 1214 b and TOI-1075 b (rocky
      on the paper's words: its core fractions "are consistent with a predominantly rocky,
      Earth-like composition and internal structure"). GJ 1214 b carries the label of its own
      NASA page ("Neptune-like"); the group is worded as in the requirement, "super-Earth or
      mini-Neptune"; its values are those of the NASA Exoplanet Archive with the paper it names.
- [x] A8 (recorded on the owner's instruction, 2026-12-05): CHOSEN values, not measurements.
      Saturn's rings: opening 26.7 degrees; share of light stopped C 0.15, B 0.8, Cassini
      division 0.05, A 0.5 (the edges are those of the NASA ring fact sheet). The Moon: behind
      the Earth along its path at its mean distance of 384 400 km, not moving beside the Earth
      during the transit. Illustrative models, in radii of the Sun, on the Earth's orbit around
      the Sun: a planet of 0.09 with a moon of 0.065 standing 0.55 behind it; a planet of 0.07
      with a ring from 0.13 to 0.25, opened 30 degrees, stopping 0.6 of the light.
- [x] A9 (decided under the batch rules): depth axis logarithmic from 0.0001 % (1 ppm) to 10 %,
      so that the dip of Mars (0.0024 %) stands more than a quarter of the way down; no dip is
      drawn at the top level, with headroom above it. The enlarged view is linear from 0 to
      0.01 % (100 ppm) and offered for the Earth with the Moon only.
- [x] A10 (decided under the batch rules): the duration is the time the planet's centre takes to
      cross the star's diameter, 2 R_star / (2 pi a / P), computed and labelled as computed.
      The time axis reaches 48 h each side for the Solar System, 30 h for the real moon and
      rings, 3 h for the exoplanets and 15 h for the models; one second of animation is 4, 2,
      0.25 and 2 hours of transit. The page starts with Jupiter.
- [x] A11 (decided under the batch rules): the panel shows radii in km (exoplanets to the
      nearest 100 km), the ratio to 4 decimals, depths and brightness in percent to 4 decimals
      (HD 209458 b and GJ 1214 b to 2, TOI-1075 b to 3), depths in ppm (exoplanets to three
      significant figures) and the duration in hours to 1 decimal (exoplanets to 2).

- [x] A12 (decided after the completion audit, under the batch rules): the page states every
      chosen value; the axis note says that anything under 0.0001 % lies on the top line; the
      note on TOI-1075 b calls it a super-Earth, as its paper does, and "mega-Earth" informal;
      its duration is also compared with Lafarga et al. 2026 from the archive.

- [x] A13 (owner, 2026-12-05; replaces what A3, A7 and A12 say about the informal class name):
      TOI-1075 b is called a super-Earth, as its paper calls it, on the page, in the selector,
      the notes, the tests and the captures; the informal name is used nowhere. The requirement
      file is changed on the owner's instruction: the third item of group 3 is "one massive
      rocky super-Earth" and the sentence about the informal name is deleted. GJ 1214 b keeps
      the label of its own NASA page. Accepted by the owner as they are: HD 209458 b and
      GJ 1214 b with the archive's values and references; the unused second depth of
      TOI-1075 b; the chosen values of Saturn's rings and of the two illustrative models; the
      audit's fixes without a second audit.
- [x] A14 (owner, 2026-12-05): the test of fit compares the module with the window height again.
      The 60 px of spare height it asked for, added after the first CI run, stood for the CI
      machine's wider font; run on that machine it counted that font twice (the module ended at
      738 px of 768). The test with every letter set apart stays as the guard against wider fonts.
- [x] A15 (recorded on the owner's instruction, 2026-12-05): the paper's "most massive and
      densest" sentence on TOI-1075 b moved from the planet's note to the explanation, and the
      header statements, the notes and the label of the time slider were shortened, because at
      1024x768 the column of the controls reached 796 px with the CI machine's fonts.

## Status

Kickoff received 2026-12-05 (implementer, branch `feature/planetary-transits`).

Squashed onto `main` as 39698d7 in one batch with E1.7 and chore c8. The complete gate was green
in CI on the tip of the batch (run 47520671874 on commit b8605b5, tree c84ee6c), which holds this
commit; the commit was not run in CI by itself. Merged and tagged v0.0.15 on the owner's word,
2026-12-05.
