# Epic E1.1: Earth - Mars communication (SIM-001)

Status: Complete - 2de985d, 2026-12-03

Milestone: M1 · Priority: 1

Contract status: APPROVED 2026-12-02 (owner approval, with the Sun-effects switch added)

## Scope

The first simulation on the platform: a page at `site/simulations/earth-mars-communication/`
where Earth and Mars orbit the Sun, the learner sends a radio signal from Earth, watches it
travel to Mars and a reply return, and reads the real distance and the real delays.

This epic also delivers what every later orbital simulation reuses: the constants module,
the Kepler solver and the planetary position model in `site/lib/physics/`, their model
pages in `docs/models/`, and a first catalogue link on `site/index.html`.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Producing video files. This epic proves that any frame can be reproduced exactly; the
  frame-export tool is a later chore.
- An English locale. Slovak only; no string is hard-coded, so English is a later addition.
- A typeface decision. The page uses the system font stack of `site/lib/ui/base.css`.
- Any other planet, spacecraft trajectories, or relay satellites.

## Learning goal

Light is fast but not instant. A radio message between Earth and Mars takes between about
3 and about 22 minutes one way, the delay changes as both planets move, and when the Sun
stands between them the link is disrupted.

## Requirements covered

- `docs/requirements/simulations/sim-001-earth-mars-communication.md`: SIM-001.1 to .13.
- `docs/requirements/platform.md`: PL-3, PL-4, PL-5.2 (reproducible frames only), PL-6,
  PL-7.
- `docs/standards/scientific.md`, `visual.md`, `i18n.md` in full.
- ADR-0001 (subpath hosting), ADR-0002 (stack).

## Dependencies

- Chore c1 (merged): `site/lib/core/{clock,rng,format}`, `site/lib/i18n`, `site/lib/ui`
  kit, `site/lib/render/{canvas,starfield}`.
- `prototypes/2026-11-baseline/` (mode `signal`) as the visual reference only. No number,
  constant or formula is taken from it.

## Scientific model

Three small pure modules under `site/lib/physics/`, SI units internally.

1. **Constants** (`constants.js`), each with source and epoch, typed once:
   - speed of light c = 299 792 458 m/s (exact, SI definition);
   - astronomical unit = 149 597 870 700 m (exact, IAU 2012 Resolution B2);
   - nominal solar radius = 695 700 km (IAU 2015 Resolution B3).
   The implementer opens each source and records URL and access date. A value that cannot
   be confirmed is reported, not used.
2. **Kepler solver** (`kepler.js`): solves Kepler's equation for an elliptical orbit and
   returns the position in the orbital plane; rotation to heliocentric ecliptic
   coordinates in three dimensions from the classical elements.
3. **Planet positions** (`planets.js`): Earth (Earth-Moon barycentre) and Mars from the
   published mean Keplerian elements and their rates in JPL's "Approximate Positions of
   the Planets" (the table valid for 1800 to 2050). The implementer opens that page, takes
   the elements from it, and records URL and access date. Inclination is kept: positions
   and distances are three-dimensional.

Derived quantities, each a pure function of the date:

- **Distance** Earth to Mars.
- **Light time** of a signal sent at time t0: the solution of
  |r_receiver(t1) - r_sender(t0)| = c (t1 - t0), found by iteration. The signal is a
  straight line from where the sender was to where the receiver will be. This is the value
  displayed as the one-way delay and the value that moves the signal on screen.
- **Round trip**: the outbound light time plus the light time of a reply sent at the
  moment of arrival.
- **Sun-Earth-Mars angle** (the elongation of Mars seen from Earth), and whether the
  straight signal path passes within one solar radius of the Sun's centre.

Assumptions to state in `docs/models/`: two-body mean elements (no perturbations); the
Earth-Moon barycentre stands in for Earth; signal travels in a straight line at c (no
relativistic delay, no plasma delay); planets are points for distance purposes. The model
page gives the accuracy that follows, and displayed precision does not exceed it.

**Date window.** Simulation time is a calendar date inside 2000-01-01 to 2050-01-01 (the
validity range of the elements). The default starting date is fixed in the page's
parameters and proposed at STOP 1. It is never read from the device clock.

**Radio disruption near conjunction.** Two different things, kept apart on the page:

- geometric blocking: the signal path crosses the solar disc (computed with the physical
  solar radius, SIM-001.8). Sending is not possible and no signal is drawn;
- disruption: Mars is within a small angle of the Sun as seen from Earth, where the Sun's
  radio noise degrades the link. The threshold angle is NOT given here. The implementer
  proposes it at STOP 1 from a cited space-agency source that they opened; if none is
  found, the indicator shows only geometric blocking and the gap is reported.

**Sun-effects switch (SIM-001.13).** A switch, on by default, applies both effects. When
the learner switches it off, both are ignored: a signal can be sent on any date and is
drawn along its straight path even where that path crosses the Sun, and the status row and
a note say that this is an idealised case that ignores the Sun. The computed distance and
delays are the same in both positions of the switch.

## Scale and exaggeration statement

- To scale: the shapes, sizes and orientations of both orbits relative to each other, the
  positions of the planets on them, and the position of the signal along its path.
- Not to scale: the drawn sizes of the Sun, Earth and Mars (enlarged to be visible). The
  page says so in plain Slovak next to the picture. Blocking by the Sun is computed with
  the true radius, not the drawn one.
- The view is from above the ecliptic plane; the small tilt of Mars's orbit is included in
  the computed distance and not visible in the picture. The page says the picture is a
  top view.
- Time scales (SIM-001.6): the orbital scale and the signal scale are both shown as text
  (for example "1 s = 10 days", "1 s = about 11 minutes"); the one in force is marked. The
  signal scale is fixed so that the longest one-way light time in the date window plays in
  2.0 s. The implementer derives that number from the model and states it at STOP 1.
- Kind of content: scientific simulation. Star field: illustration, seeded.

## Surfaces and states

1. `site/simulations/earth-mars-communication/index.html` (new). Parts, top to bottom:
   title; kind line and scale statement; stage (Canvas: star field, Sun, both orbits,
   both planets, signal); labels in the DOM layer (Slnko, Zem, Mars); playback controls
   with scrub over the date window; a "send signal" control; the Sun-effects switch; presets "nearest" and
   "farthest"; numeric panel; time-scale statement.

   Numeric panel rows (fixed layout, shared kit): date; distance; one-way delay;
   round-trip delay; signal status. Units and precision are proposed in the STOP 1
   blueprint and must not exceed what the model supports.

   States: initial (stopped at the default date); orbiting (running at the orbital scale);
   paused; signal outbound; signal arrived and reply inbound; reply received; link
   disrupted; link blocked (send unavailable); preset nearest; preset farthest; end of the
   date window (finished); Sun effects switched off (on a date when the link would be
   disrupted, and on one when it would be blocked, if the window contains one); reduced-motion
   preference set.

   Behaviour to pin down in the blueprint and tests:
   - sending a signal switches the clock to the signal scale, visibly; when the reply has
     arrived the clock returns to the state it was in before sending;
   - the distance and delays shown while a signal travels belong to that signal (fixed at
     sending), not to a value that keeps changing under it;
   - presets seek to the dates of smallest and largest distance in the window, found by
     the model, never typed in;
   - reset restores everything (PL-4.2): date, scale, signal, presets, controls.
2. `site/index.html` (changed): the placeholder becomes a minimal Slovak landing page with
   the project name, one sentence, and a link to this simulation. Strings from locale
   files. No design work beyond the shared stylesheet.
3. `docs/models/kepler-orbits.md` and `docs/models/light-time.md` (new), following
   `docs/models/README.md`.

## Acceptance criteria

- [x] `site/lib/physics/constants.js`, `kepler.js`, `planets.js` and the light-time and
      geometry functions exist as pure modules: no DOM, clock, randomness, locale or
      rendering imports (policy test extended to cover `site/lib/physics/`).
      Evidence: `tests/unit/policy/sim001.test.js`, purity of
      site/lib/physics/.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`, enforced by the gate.
      Evidence: full gate (396 of 396 lines); coverage thresholds
      pinned by `sim001.test.js`.
- [x] Every row of the scientific validation table below has a passing test that cites
      its source and tolerance.
      Evidence: `kepler.test.js`, `planets.test.js`,
      `light-time.test.js`, `geometry.test.js`; measured values in `docs/models/`.
- [x] Kepler solver: converges for eccentricities 0 to 0.95 at all mean anomalies tested;
      the circular limit and the equal-areas property are tested.
      Evidence: `kepler.test.js`, convergence, circular limit and equal areas.
- [x] Light time is solved by iteration and a test shows the residual
      | |r_receiver(t1) - r_sender(t0)| - c (t1 - t0) | is below 1 m.
      Evidence: `light-time.test.js`, residual below 1 m, both directions.
- [x] The one-way delay displayed equals the light time that moves the signal: a browser
      test reads both from the same state.
      Evidence: `sim001-controls.spec.js`, "the delay shown is the light time
      that moves the signal".
- [x] Playback: the longest one-way trip in the window takes 2.0 s of real time at the
      signal scale and a 55 million km trip takes 55/400 of the 400 million km trip,
      within one frame at 60 fps. The signal's on-screen speed is constant.
      Evidence: `earth-mars-state.test.js`, playback ratio and "constant speed".
- [x] With Sun effects on (the default), no signal is ever drawn through the solar disc;
      sending is unavailable when the path is blocked, and the status row says why.
      Evidence: `earth-mars-state.test.js`, Sun effects on, "never offers a
      blocked leg"; `sim001-controls.spec.js`, blocked and disrupted dates.
- [x] With Sun effects switched off, a signal can be sent on a blocked and on a disrupted
      date, the status row and note say the Sun is being ignored, and distance and delays
      are unchanged. The switch is keyboard-operable and reset returns it to on.
      Evidence: `earth-mars-state.test.js`, Sun effects off;
      `sim001-controls.spec.js`, the idealised cases, keyboard and reset.
- [x] Presets land on the model's own minimum and maximum distance in the window (test
      compares with an independent brute-force scan in the test file).
      Evidence: `extrema.test.js` against a brute-force scan;
      `earth-mars-state.test.js`, presets.
- [x] The starting date is fixed; a policy test confirms no wall-clock read in the page.
      Evidence: `sim001.test.js`, no wall-clock read; `earth-mars-state.test.js`,
      parameters.
- [x] Frame reproducibility: for a fixed parameter set and frame number, two independent
      runs produce identical state and an identical canvas image (browser test).
      Evidence: `sim001-frames.spec.js`.
- [x] Browser tests at all four viewports: no console errors; every control by mouse and
      keyboard; play, pause, resume, reset, scrub; reset restores all state; numeric panel
      does not shift (including at extreme values); orbits and signal stay in frame;
      works from a subpath.
      Evidence: `sim001-page`, `sim001-controls`, `sim001-panel` and
      `sim001-subpath.spec.js`.
- [x] No text is drawn on the canvas; every string comes from a locale file.
      Evidence: `sim001.test.js`, no text on any canvas; the no-literal tests in
      `sim001-page.spec.js` and `landing.spec.js`.
- [x] Reduced-motion preference: the page does not start moving on its own, and a signal
      can still be followed (blueprint states how).
      Evidence: `sim001-controls.spec.js` and `sim001-panel.spec.js`, reduced motion.
- [x] `site/index.html` links to the simulation with a relative URL; the Pages workflow
      file is unchanged.
      Evidence: `landing.spec.js`; `git diff 073eda9...HEAD -- .github`
      is empty.
- [x] `docs/models/kepler-orbits.md` and `docs/models/light-time.md` complete per the
      models README, with sources opened and dated.
      Evidence: `sim001.test.js`, both model pages; completion audit of
      2026-12-02.
- [x] Screenshot checkpoint passed with the owner (captures at 1440 and 390 of every
      state listed above).
      Evidence: STOP 2 approval of 2026-12-02 and the STOP 3 review
      message of the same day. The speed control (A27) was added after both and is reviewed
      before the merge.
- [x] README and CHANGELOG updated. Deferred items recorded in `.planning/BACKLOG.md`.
      Evidence: both files and `.planning/BACKLOG.md` changed on the branch.

## Scientific validation

The implementer fills "reference value" from the named source at STOP 1 (opened, with URL
and date) and "measured" at handoff. No reference value is invented or taken from memory.
The architect re-checks a sample independently at handoff.

| Quantity | Reference value | Source | Tolerance | Test |
|---|---|---|---|---|
| Earth-Mars distance on at least 6 dates across 2000 to 2050, including the close approach of 27 August 2003, one other opposition, two conjunctions and two quadratures | from source | JPL Horizons, geocentric range to Mars; query settings recorded | stated and justified from the documented accuracy of the mean elements | to be named |
| Heliocentric distance of Earth and of Mars at perihelion and aphelion | from source | NASA planetary fact sheets | as above | to be named |
| Orbital periods of Earth and Mars from the model | from source | NASA planetary fact sheets | stated | to be named |
| Light time for 1 au | 499.004 784 s | exact from c and the au definition | 1e-6 s | to be named |
| One-way delay at 55 and at 400 million km | 183.5 s and 1334.3 s | distance / c, analytic | 0.1 s | to be named |
| Kepler's equation worked example | from source | a textbook example with page reference | 1e-9 rad | to be named |
| Equal areas in equal times | constant | analytic property | relative 1e-9 | to be named |
| Solar disc blocking | blocked exactly when the path's closest approach to the Sun's centre is under one solar radius | analytic geometry, hand-worked cases in the test | exact on the cases | to be named |

## Assets and strings

Assets: none from third parties. Sun, planets and signal are drawn from code; the star
field is the seeded field of c1.

Facts each text must contain (Slovak; wording is a draft for the owner's copy pass):

- Title: the simulation's name.
- Kind line: this is a scientific simulation computed from the planets' orbits.
- Scale statement: orbits and positions are to scale; the Sun and planets are enlarged;
  top view.
- Time-scale statement: both scales, and which is in force.
- Panel labels: date, distance, one-way delay, there and back, signal status.
- Status values: ready, signal travelling to Mars, reply travelling to Earth, reply
  received, link disrupted near the Sun, path blocked by the Sun.
- Note that the planets do move while the signal travels, too little to see at this scale.
- Sun-effects switch: its label, and the note shown when it is off (an idealised case
  that ignores the Sun).
- Controls: send signal, nearest, farthest, plus the shared playback strings.
- Landing page: project name, one sentence about the platform, link text.

## Test plan outline

- Unit, physics: constants; Kepler solver (convergence, limits, worked example); element
  propagation; positions against the validation table; distance; light-time iteration and
  residual; round trip; elongation; disc blocking; minimum and maximum search.
- Unit, state: the simulation state as a pure function of parameters and time; signal
  life cycle; scale switching; reset.
- Policy: purity of `site/lib/physics/`; no wall-clock read; no literal strings in the
  page; no text on canvas.
- Browser: the acceptance list above at four viewports; subpath; frame reproducibility;
  captures for the checkpoint.

## Implementer kickoff

```
You are the IMPLEMENTER session for Planetaria Edu. Your task is the contract in
.planning/epics/m1-1-earth-mars-communication.md. It is your ENTIRE scope.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the contract, every
standard and ADR it references, docs/requirements/simulations/sim-001-earth-mars-communication.md,
docs/models/README.md, and .planning/BACKLOG.md for items targeted at it. Look at
prototypes/2026-11-baseline/ (mode "signal") for the visual concept only.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-earth-mars-communication -b feature/earth-mars-communication main
then cd there.

Before starting, report the ACTUAL repo state (branch, working tree, gate result) and
state in two or three lines (a) the ordered list of owner STOPs that apply to this
contract and (b) the only non-test code permitted during RED.

At STOP 1, in addition to the blueprint and the test plan, deliver: the orbital elements
and constants you took, each with the URL you opened and the date; the filled "reference
value" column of the validation table with the source queries; the tolerance you propose
for each row and why; the derived signal time scale; the proposed default date; the
proposed units and precision of each panel row; and your proposal for the radio
disruption threshold with its source, or the statement that you found none.

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Missing or ambiguous detail: stop and ask. Never invent
a scientific value, source or licence. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## Amendments (approved mid-epic)

<!-- Owner-approved instructions that arrived after the start and were not implemented in
     the round they arrived in. Append BEFORE replying. Every round starts by re-reading.

- [ ] YYYY-MM-DD <instruction> (source: <owner message summary>)
-->

STOP 1: APPROVED. Owner's reply of 2026-12-02: "STOP 1: APPROVED by the owner, with the
decisions and changes below." The same message approves the constants and elements with
their sources, the fact-sheet tolerances, the blueprint, layout and behaviour rules, the
five shared-kit changes, the landing page and the test plan (extended for A3 and A10).

- [x] A1 2026-12-02 Sun: a true-size core inside a translucent enlarged glow. The signal
      draws over the glow; "never through the solar disc" means the true disc; a note says
      so when the path crosses the glow; the scale statement says the glow is not the Sun's
      size. (STOP 1, D1)
- [x] A2 2026-12-02 Disruption threshold: Sun-Earth-Mars angle below 2 degrees, from the
      sources named at STOP 1. The model page states that it is a planning assumption that
      depends on the radio band and that the works the paper cites were not opened. (D2)
- [x] A3 2026-12-02 CHANGE: with Sun effects on, sending is disabled on a disrupted date as
      well as on a blocked one. The status row says the link is disrupted near the Sun and a
      note says that switching Sun effects off allows sending as an idealised case. With
      Sun effects off, sending is always allowed. Disruption is evaluated at departure for
      the outbound leg and at arrival for the reply; if either leg is disrupted or blocked,
      sending is refused. The farthest preset therefore needs the switch off to send; the
      captures show it in both switch positions. (D3)
- [x] A4 2026-12-02 "Reply received" stays until the next user action if the clock was
      stopped or paused; if it was running, for 20 simulated days, with live values. (D4)
      The duration is superseded by A33.
- [x] A5 2026-12-02 A signal sent just before the window end is allowed to finish past it,
      then the page returns to the finished state. (D5)
- [x] A6 2026-12-02 Reduced motion: send places the signal paused at departure and a "next
      step" button, shown only with that preference, advances it a quarter leg. (D6)
- [x] A7 2026-12-02 Two columns on wide screens (1440 and 1024), DOM order unchanged. (D7)
- [x] A8 2026-12-02 Kepler worked example: R. E. Deakin, Solutions of Kepler's Equation
      (2017), Example 3, p. 6, cited with its page; state that its attribution to another
      work was not checked. (D8)
- [x] A9 2026-12-02 The page ships with the system font stack; the typeface is a separate
      backlog item no longer tied to first publication. (D9)
- [x] A10 2026-12-02 CHANGE: the date is not formatted with Intl. Month names, in the form
      the Slovak date needs, come from the locale file; a formatter in site/lib/i18n/
      composes day, month and year. Calendar conversion from simulation time is a pure,
      tested function with hand-checked cases including leap years and the window ends.
- [x] A11 2026-12-02 The model page states which time scale the simulation date is in and
      that the displayed precision is one day.
- [x] A12 2026-12-02 Distance tolerance 100 000 km. The test and the model page note that it
      was fixed after the prototype errors were seen, with the worst case over 3 653 samples
      (75 222 km) as evidence.
- [x] A13 2026-12-02 Extra validation row: Sun-Earth-Mars angle against JPL Horizons on four
      dates, tolerance 0.03 degrees.
- [x] A14 2026-12-02 Values approved: default date 2027-01-01; orbital scale 1 s = 10 days;
      signal scale derived from the model (about 667.5 s per second, shown as about
      11 minutes); panel rows, units and precision as proposed at STOP 1.

STOP 2: APPROVED. Owner's reply of 2026-12-02: "STOP 2 direction check: APPROVED by the
owner, with the changes below." The visual direction is otherwise approved: Sun as a
true-size core in a soft glow, signal marker and leg line, two-column layout, checkbox form
of the Sun switch.

- [x] A15 2026-12-02 Layout (STOP 2, E1): both notes share one reserved area; the date is a
      single-line row; the status row is a single line where the longest status fits,
      otherwise it reserves exactly the height of the longest status; the time-scale
      statement moves directly under the stage at every width (approved departure from the
      earlier part order; keyboard order follows the visual order). At 1440x900 the stage,
      controls, panel and time-scale statement are visible without scrolling. The page
      height at all four viewports is reported.
      Evidence: `sim001-page.spec.js` and `sim001-panel.spec.js`; page heights reported in the STOP 3
      handoff.
- [x] A16 2026-12-02 CHANGE (E2, replaces part of A1): no dashed line. The glow note is shown
      only while a signal leg is drawn and that leg crosses the glow, including with Sun
      effects off; no glow note on an idle date. The note refers to the signal's path.
- [x] A17 2026-12-02 A seventh status for the end of the date range, from the locale file. (E3)
- [x] A18 2026-12-02 Switching Sun effects back on cancels a travelling signal if sending
      would be refused at that moment (blocked or disrupted). (E4)
- [x] A19 2026-12-02 The scrub is labelled as the date, from this page's locale file; the
      shared default string stays for other pages.
- [x] A20 2026-12-02 The shared-kit additions beyond the approved five (clock setEndTime,
      playback onSeek, slider format) are accepted; each has unit tests of its own, and the
      c1 showcase tests pass unchanged.
- [x] A21 2026-12-02 Disruption for the reply is evaluated when the reply reaches Earth; the
      model page states it.
- [x] A22 2026-12-02 The empty inline favicon stays for now; a backlog item asks for a real
      icon with an asset registry record.
- [x] A23 2026-12-02 Before the handoff: ask the owner for permission to push the branch so
      that CI runs, and include the CI result. Captures of all sixteen states plus the
      end-of-range status; completion audit by a fresh read-only agent; full Slovak string
      list.
      Evidence: handoff of 2026-12-02: push approval, CI run 46971872302 on 3affde0, captures,
      completion audit, string list.

Push approval. Owner's reply of 2026-12-02: "Push APPROVED by the owner: git push -u origin
feature/earth-mars-communication."

- [x] A24 2026-12-02 CHANGE to the scale statement (supersedes "the Sun and planets are
      enlarged" and completes A1): orbits and planet positions are to scale; the planets are
      enlarged; the small bright point in the middle is the Sun at its true scale; the glow
      around it is enlarged and does not show the Sun's size; top view on the plane of
      Earth's orbit. The Slovak wording does not call that point the Sun's core, which means
      the Sun's interior.
- [x] A25 2026-12-02 The status row with Sun effects off stays as implemented and as approved
      at STOP 1: "idealised" while idle on a blocked or disrupted date, otherwise "ready" or
      the signal's progress; the note always says the case is idealised.
- [x] A26 2026-12-02 Before the handoff: merge main into the branch, run the gate, push;
      re-audit the post-audit fixes (F2, F4, F5, F7 to F10) and the partial amendments with a
      fresh read-only agent; keep the audit reports in the worktree or the handoff message;
      the git diff is sufficient evidence that the Pages workflow is unchanged. The squash
      merge is a separate approval at STOP 3.
      Evidence: merge 3affde0, gate, push, CI, re-audit; Pages diff empty.

STOP 3: reviewed, NOT merged. Owner's message of 2026-12-02: "STOP 3: the owner has reviewed
the page and it looks good. NOT merging yet: he asks for one addition first." The same message
asks for the addition and fixes below, then a return for the merge approval.

- [x] A27 2026-12-02 ADDITION (its speed steps are superseded by A32), orbital speed control (TDD, failing tests first): a labelled
      slider from the shared kit sets the orbital time scale in fixed steps of 1, 2, 5, 10, 20
      and 50 days per second, default 10; keyboard-operable; value and unit shown. The
      time-scale statement shows the current value and updates as the slider moves. Only the
      orbital scale changes; the signal scale stays fixed by the model. While a signal travels
      the slider may be moved and the new scale takes effect when the clock returns to the
      orbital scale. Reset returns it to 10; presets and scrubbing do not change it. It never
      affects a computed value (date, distance, delays, status), proven by a test that changes
      the speed at a fixed date. The speed is a page parameter: a parameter set and frame number
      give an identical state and image, tested at a non-default speed. At 1440x900 and
      1024x768 everything stays visible without scrolling; page heights reported. Strings from
      the locale file; draft label "Rýchlosť obehu".
      Evidence: `earth-mars-state.test.js`, orbital speed and reproducible frames;
      `sim001-controls.spec.js`, orbital speed; `sim001-frames`, `sim001-panel` and
      `sim001-page.spec.js`; re-audit of 31320c2. Page heights at 1440x900, 1024x768, 768x1024
      and 390x844: 900, 768, 1626 and 1523 px.
- [x] A28 2026-12-02 Add SIM-001.14 to the requirement file (owner instruction): "The learner
      can change the orbital time scale in fixed steps; the scale in force is always shown; the
      signal scale is not affected; reset restores the default." SIM-001.6 changes only if its
      wording now contradicts this.
      Evidence: the requirement file, commit f7be097; SIM-001.6 does not contradict it.
- [x] A29 2026-12-02 Audit findings: N2, a test for blocking on the outbound leg only; N4, the
      step-button order test proves it comes after send; N5, the model page states the
      light-time residual as an upper bound with the sampling it was measured on, the test stays
      at below 1 m; N6, the source URL in the SOLAR_RADIUS comment. N3 (Sun point below 1 px)
      is accepted: true scale stays. The backlog and milestone M2 overlap is left to the
      architect.
      Evidence: commits 81d17f7 and 395b8f7; re-audit of 31320c2.
- [x] A30 2026-12-02 String change: note.switchOff becomes "Signál sa teraz nedá vyslať. Ak
      vypneš vplyv Slnka, môžeš ho vyslať ako idealizovaný prípad."
      Evidence: `sim001.test.js`, the switched-off note.
- [x] A31 2026-12-02 Before the merge approval: tick the acceptance criteria with their
      evidence and the amendments as each is proven; full gate; captures retaken, including a
      non-default orbital speed, at 1440 and 390; ask for permission to push so CI covers the
      final commit; report changes, gate counts, CI result, page heights, capture names and how
      to open the page; short re-audit by a fresh read-only agent scoped to the new control and
      N2, N4, N5 and N6, its report unedited. No merge, Status line or tag before the owner's
      approval message after seeing the speed control.
      Evidence: commits cb4435d and later; gate logs; captures 18 and 19;
      push approvals up to d1dc56b; CI run 46996575922 on d1dc56b; re-audit of 31320c2; final
      report of 2026-12-03.

Owner's follow-up of 2026-12-03, before the push: "One more change from the owner before the
push, as an amendment to the speed control". It carries A32 to A34.

- [x] A32 2026-12-03 CHANGE to A27: the orbital speed steps are 10, 20, 50 and 100 days per
      second (replacing 1, 2, 5, 10, 20 and 50). The default stays 10, now the lowest step;
      reset returns to 10. Test first, including frame reproducibility at a non-default speed.
      Check at 100 days per second: date readout, panel and time-scale statement stay stable
      and readable (no layout shift); the disrupted and blocked states still appear when the
      date passes through them, although they last under two seconds of real time; the clock
      finishes exactly at the end of the date window. SIM-001.14 changes only if it names the
      steps; the values belong here and in the model or page documentation.
      All of it holds except that the blocking of 2038 (about 1.08 days) can fall between two
      frames at 100 days per second (one frame covers 1.67 days). ACCEPTED by the owner on
      2026-12-03: "Every date drawn shows its correct state; the disrupted period always appears
      and sending is refused throughout it; scrubbing to the date shows blocked. Keep the
      limitation on the model page and the test that pins it. Tick A32."
      Evidence: `earth-mars-state.test.js`, orbital speed and orbits running at 100 d/s;
      `sim001-controls`, `sim001-panel` and `sim001-frames.spec.js`; `docs/models/light-time.md`,
      limitations.
- [x] A33 2026-12-03 CHANGE to A4 (re-audit finding F1, the owner chose the hold): while the
      orbits run, "reply received" stays for the same real time at every speed, about 2 s
      (what 20 simulated days are at 10 days per second), tested at 10, 50 and 100.
      Evidence: `earth-mars-state.test.js`, "reply received".
- [x] A34 2026-12-03 Retake capture 18 at the new maximum and rename it. Push approval, owner:
      "The push approval already given covers the commit that includes this change and the F1
      hold, after a passing full gate."
      Evidence: captures 18-e11-orbit-speed-100; pushed 0314086 after a passing local
      gate (CI run 46993673535 failed on a width reservation); fix pushed up to d1dc56b with a
      further approval; CI run 46996575922 passed.

Owner's message of 2026-12-03 after the failed CI run on 0314086: push approved for the two
fix commits (up to d1dc56b); a further CI failure is reported, with no further push without
asking. The date-readout width fix and the value-and-unit pairing fix are accepted as in scope
(layout stability, PL-4.3).

- [x] A35 2026-12-03 Before the merge: after CI passes, a second audit by a fresh read-only
      agent on the final commit, scoped to everything after 31320c2 (speed steps, 2-second
      reply hold, width reservations and the spare-room test, phone wrapping fixes, A31 and
      A32), asking whether any added test could pass with the behaviour broken; its report
      unedited and kept in render-out/audit/. Then the final report: CI run URL and result,
      gate counts, both audit reports in full, captures, page heights, and every amendment
      ticked or explained. Merge, Status line and v0.0.1 tag wait for a separate approval.
      Evidence: CI run 46996575922; second audit of 964cb82, kept unedited in
      render-out/audit/; final report of 2026-12-03.

Owner's message of 2026-12-03 after the second audit: both reports received, CI on d1dc56b
confirmed, the speed control seen live and publishing approved. "One real defect and several
weak tests remain from the second audit: fix this fixed list, then merge. No further audit
round; the architect verifies the result on main." After the fixes the same message approves in
advance, stopping at any failure: full gate; push of the branch and CI; squash merge to main;
full gate on main; the Status line; the local tag v0.0.1 (tag not pushed); removal of the
worktree (branches kept) after stopping the preview server run from it. main is not pushed.

- [x] A36 2026-12-03 Fix list from the second audit, test first, every commit after RED green:
  - [x] a (finding 2): when the clock reaches the end of the date window during the "reply
        received" hold, the hold still ends after about 2 s of real time and the status then
        shows the end of the date range; tested at 10 and 100 days per second, and with the
        reduced-motion preference, where the message stays until the next user action and the
        end-of-range status follows it.
        Evidence: commits 7bcf85b (RED), 066e9d3 (fix), 6bb34b5 and 54c2fc3 (one more
        case; 6bb34b5 fails lint, repaired by 54c2fc3). Tests: `earth-mars-state.test.js`,
        "reply received" at the end of the date window; `sim001-controls.spec.js`, "a reply held
        at the end of the window" and "reduced motion at the window end".
  - [x] b (finding 1): a layout test fails if the date reservation is too narrow for the widest
        date in the window (computed from the locale month names, with real spare room), and
        "stays put at 100 d/s" fails if the orbits are not moving.
        Evidence: commit 2c1e809; `sim001-panel.spec.js`, "widest date" and "stay put and
        fit". Both failed with the fault injected (14ch; no frame driver).
  - [x] c (finding 3): a spare-room test for the marker column; widen it if the test shows need.
        Evidence: commits 9849ea4 (RED, 0.05 em spare in the wide font), 8bb5d7c (7.5em);
        `sim001-panel.spec.js`, "marker column".
  - [x] d (finding 5): the 2038 test asserts that on the frame that skips the blocking the status
        is disrupted and sending is refused; a test that scrubbing to 1 November 2038 shows
        blocked.
        Evidence: commit 2c1e809; `earth-mars-state.test.js`, "skips the blocking of 2038"
        and "scrubs to 1 November"; `sim001-controls.spec.js`, "scrubbing to 1 November 2038".
        They failed with a hole in the refused period and with the blocking removed.
  - [x] e (finding 7): the model page states that the shortest blocking can also be skipped at
        50 days per second on a device running below about 46 frames per second.
        Evidence: commit d6dfebe; `docs/models/light-time.md`, limitations.
  - [x] f (finding 4): A27 carries a "superseded by A32" note.
        Evidence: commit c74c849, which added the note after the second audit.
  - [x] g (finding 8): a browser test that value and unit stay on one line in the rendered
        time-scale statement; the other minor gaps of finding 8 go to the backlog.
        Evidence: commit 2c1e809, `sim001-panel.spec.js`, "never breaks a line" (failed with
        ordinary spaces in the rendered text); commit d6dfebe, `.planning/BACKLOG.md`.

Checked boxes A1 to A22, A24 and A25: verified by the completion audit of 2026-12-02 (fresh
read-only agent) and the test commits that closed its gaps (A15 with the handoff); A1 and A24 by
the scale-statement test in tests/unit/policy/sim001.test.js. A23 and A26 by the STOP 3 handoff.
A27 to A30: verified by the re-audit of commit 31320c2 (fresh read-only agent). A32 by its tests,
the owner's acceptance and the second audit; A33 by its tests and the second audit, which found
that the hold does not end when the date window ends during it (fixed by A36a). A31, A34, A35
and A36: see their evidence.

## Status

Status: Complete - 2de985d, 2026-12-03 (squash merge on the owner's approval of 2026-12-03).
