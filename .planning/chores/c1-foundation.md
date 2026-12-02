# Chore c1: Foundation - tooling, gate, CI and the shared core

Status: Complete - e5cac56, 2026-12-02

Contract status: APPROVED 2026-12-01 (owner: "approved - looks good enough")

## Scope

Everything the seven simulations will stand on, and no simulation. After this chore a
simulation epic can start by writing a failing physics test and composing shared parts.

Delivers:

1. **Development tooling** per ADR-0002: Node project with Vitest (with coverage),
   Playwright (Chromium), ESLint, Prettier, and the TypeScript compiler in check-only mode
   over JSDoc-annotated JavaScript. Dev dependencies only; the published site keeps zero
   runtime dependencies.
2. **The gate**: `scripts/gates.sh` filled, `scripts/test-all.sh` running it, the
   "Verify (Full Gate)" section of `CLAUDE.md` listing exactly the same commands, and a CI
   workflow that runs `bash scripts/test-all.sh`. All three in the same commit.
3. **Shared core modules** under `site/lib/core/`, each built test-first:
   - `clock` - the single simulation clock.
   - `rng` - the single seeded pseudorandom generator.
   - `format` - the single number and unit formatter.
4. **Localisation loader** under `site/lib/i18n/` with a first Slovak locale file.
5. **Shared interface kit** under `site/lib/ui/`: playback controls, numeric panel,
   labelled slider, and the base stylesheet with design tokens.
6. **Seeded star field generator** under `site/lib/render/`.
7. **A kit showcase page** used for browser tests and the screenshot checkpoint. It is a
   test fixture, not part of the published site.

Not included (do not start): any simulation, any physics model, branch and worktree
wrapper scripts, a release script, asset registry validation, font selection (use the
system font stack), English locale, video frame capture. Anything else you find goes to
`.planning/BACKLOG.md`.

## Dependencies

- ADR-0002 (technology stack) must be Accepted. If its status line still says Proposed
  when you start, STOP and tell the owner.
- Standards: `docs/standards/scientific.md` (section 2, number format),
  `docs/standards/visual.md`, `docs/standards/i18n.md`.
- Requirements: `docs/requirements/platform.md`, PL-2 to PL-4 and PL-6.

## Approved dev dependencies

`vitest`, `@vitest/coverage-v8`, `@playwright/test`, `eslint`, `prettier`, `typescript`,
and a minimal static file server for tests if Playwright's own cannot serve a subpath.
Anything beyond this list: STOP and ask. Pin exact versions; commit the lockfile.

## Specification

### Clock (`site/lib/core/clock`)

- Holds simulation time. Never reads wall-clock time itself: the caller passes elapsed
  real seconds in (`advance(dt)`), or sets time directly (`seek(t)`).
- States: stopped at start, running, paused. Operations: play, pause, resume, reset, seek.
- A rate (simulation time units per real second) that a simulation sets explicitly.
- Reset returns exactly to the initial time and state.
- Frame mode: time for frame `n` at `fps` is exact and independent of how many calls
  preceded it.
- Frame-rate independence: advancing one second in 30 steps or in 60 steps gives the same
  simulation time, within a stated floating-point tolerance.
- An optional end time at which the clock stops and reports that it finished.

### Seeded generator (`site/lib/core/rng`)

- Created from an integer seed. The same seed gives the same sequence on every machine.
- Provides at least: a float in [0, 1), a float in a range, an integer in a range.
- The algorithm is named and referenced in the module documentation.
- `Math.random` appears nowhere in `site/`.

### Formatter (`site/lib/core/format`)

Implements `docs/standards/scientific.md` section 2, item 4, exactly:

- Decimal point. Thousands separator is the narrow no-break space U+202F. Never a comma.
- Integer part grouped in threes from the decimal point leftward, four-digit integers
  included (`1 234`). Digits after the decimal point are not grouped.
- The caller states the number of decimals; rounding is half away from zero.
- Value and unit are joined by a no-break space.
- Negative numbers use a proper minus sign consistently (state which character in the
  test plan). Non-finite input: propose the behaviour in the test plan; do not invent it
  silently.
- Not locale-dependent: the output is identical for every language.

### Localisation (`site/lib/i18n`)

- Loads `site/locales/<lang>/<namespace>.json` by relative URL, so it works under any
  subpath.
- `t(key, tokens)` returns the whole sentence with `{tokens}` replaced. A missing key
  returns the key itself, visibly, and is reported once in the console as a warning.
- First file: `site/locales/sk/common.json` with the strings of the shared kit (play,
  pause, resume, reset and the like). Slovak wording is a draft for the owner's copy pass.
- No user-facing literal in any module or page.

### Interface kit (`site/lib/ui`)

- **Playback controls**: play, pause, resume, reset, and a scrub slider bound to a clock.
- **Numeric panel**: rows of label, value, unit in a fixed grid with tabular numerals.
  Changing any value changes no element's position or size anywhere on the page.
- **Labelled slider**: label, current value through the formatter, unit; keyboard operable.
- **Base stylesheet** with design tokens: dark astronomical background, text and accent
  colours, spacing scale, type scale. Take the baseline's palette and general feel as the
  starting point (`prototypes/2026-11-baseline/`), since the owner likes its look.
- Keyboard operable, visible focus, sufficient contrast, reduced-motion respected.
- All text comes through the localisation loader. Nothing textual is drawn on a canvas.

### Star field (`site/lib/render`)

- Given a seed, a size and a count, returns star positions and brightnesses and can draw
  them on a Canvas 2D context.
- Deterministic for a seed. Positions are independent uniform draws: no grid, no diagonal
  lines, no repeating pattern. Brightness follows a documented distribution with many
  faint and few bright stars.

### Showcase page (test fixture)

- One page composing every kit part with a running clock and a star field canvas, used by
  the browser tests and the screenshot checkpoint. Lives under `tests/`, is not linked
  from the site and is not deployed.

## Acceptance criteria

- [x] `npm ci` followed by `bash scripts/test-all.sh` passes on a clean checkout.
- [x] `scripts/gates.sh`, the gate section of `CLAUDE.md` and the CI workflow list the same
      commands in the same order, changed in one commit.
- [x] CI runs the gate on push and pull request; the Pages deploy workflow is unchanged.
- [x] Line coverage of `site/lib/core/` is 100% and enforced by the gate.
- [x] Type check passes over `site/` with no errors.
- [x] Clock: every behaviour in its specification has a named test, including frame mode
      and frame-rate independence.
- [x] Generator: same seed, same sequence; `Math.random`, `Date.now` and
      `performance.now` do not occur in `site/lib/` (enforced by a lint rule or a test).
- [x] Formatter: tests cover grouping (including four-digit integers and seven-digit
      numbers), ungrouped decimals, rounding, the exact separator characters, negative
      numbers, units, and identical output regardless of locale.
- [x] Localisation: loads under a subpath; token replacement; missing-key behaviour.
- [x] Numeric panel: a browser test changes values across several orders of magnitude and
      asserts that the bounding boxes of the panel and its neighbours do not change.
- [x] Playback controls: a browser test drives play, pause, resume, reset and scrub and
      asserts the clock state after each; reset restores the initial state exactly.
- [x] Star field: deterministic for a seed; a documented statistical check rejects grid
      and diagonal patterns.
- [x] Browser tests run the showcase at 1440x900, 1024x768, 768x1024 and 390x844 with no
      console errors and no horizontal scrolling.
- [x] The site works when served from a subpath (tested), with only relative URLs.
- [x] Screenshot checkpoint done per WORKFLOW step 3: committed on-demand capture test,
      files present, per-element checklist, owner direction check recorded.
- [x] No runtime dependency: nothing under `site/` imports from `node_modules`.
- [x] `.claude/settings.json` gains allow rules for the new recurring commands only
      (test, lint, format check, type check); nothing is removed from ask or deny.
- [x] `README.md` developer section states how to install, test and serve locally.
- [x] `CHANGELOG.md` updated under Unreleased.

## Test plan outline

- Unit (Vitest): clock; generator; formatter; localisation token logic; star field
  generation and its statistical check.
- Browser (Playwright): showcase at four viewports; numeric panel stability; playback
  controls against the clock; keyboard operation; subpath serving; console cleanliness.
- Capture (Playwright, on demand, excluded from the normal run): showcase screenshots.

## Kickoff prompt (paste into a fresh IMPLEMENTER session)

````
You are the IMPLEMENTER session for Planetaria Edu. Your task is the chore in
.planning/chores/c1-foundation.md. It is your ENTIRE scope.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the chore file,
docs/adr/adr-0002-technology-stack.md, docs/standards/scientific.md, visual.md and
i18n.md, docs/requirements/platform.md, and .planning/BACKLOG.md for items targeted at
this chore.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-c1-foundation -b chore/c1-foundation main
then cd there.

Report the ACTUAL repo state before starting: branch, working tree, and the status lines
of the chore contract and of ADR-0002. If either still says PROPOSED or Proposed, STOP
and tell me. Then state in two or three lines (a) the ordered list of owner STOPs that
apply to this chore and (b) the only non-test code permitted during RED.

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Missing or ambiguous detail: stop and ask, never
invent. Add no dependency outside the contract's approved list. This repository is
public: write nothing unfit for publication. Never bypass the git hooks. git push and
git merge always wait for me.

A chore follows the same cycle as an epic, with every owner STOP, and merges untagged.
Anything else you find goes to .planning/BACKLOG.md, not into this branch.

Begin with WORKFLOW step 1: present the visual blueprint for the kit (it is a UI
surface) and the complete test plan, and STOP.
````

## Amendments (approved mid-chore)

<!--
- [ ] YYYY-MM-DD <instruction> (source: <owner message summary>)
-->

All items below: source is the owner's STOP 1 approval message, 2026-12-01.

- [x] 2026-12-01 Tooling skeleton commit before RED: `package.json`, lockfile and tool
      configs only. `scripts/gates.sh` stays unfilled in that commit; it is filled in GREEN
      when the gate-sync test demands it.
- [x] 2026-12-01 Minus sign is U+2212. A value that rounds to zero shows no minus sign.
- [x] 2026-12-01 Formatter throws `RangeError` for NaN, Infinity and -Infinity, and
      `TypeError` for non-numbers. No placeholder character.
- [x] 2026-12-01 Numeric panel accepts an explicit `null` for a row and renders a localised
      label from the locale file (key `panel.noValue`, Slovak draft wording proposed by the
      implementer). Tests: the throw, the null row, and a null row keeps the same bounding
      boxes as a numeric row.
- [x] 2026-12-01 Locale base resolved from `import.meta.url`. Subpath test server is a
      dependency-free Node script under `tests/`.
- [x] 2026-12-01 Clock: `seek` clamps to [initial time, end time], no upper clamp without
      an end time; `seek` to a time before the end clears "finished" and leaves the clock not
      running; `advance` with a negative or non-finite dt throws `RangeError`. Frame time is
      initial time + (n / fps) x rate, computed directly, never accumulated. Subscription is
      kept minimal.
- [x] 2026-12-01 RNG is mulberry32; module documentation states it is for illustrative
      fields, not scientific Monte Carlo; the known-answer vector is pinned in the tests;
      statistical tests use fixed seeds.
- [x] 2026-12-01 Formatter documentation states that rounding half away from zero is applied
      to the shortest round-trip decimal representation of the number, with the 1.005 example.
- [x] 2026-12-01 (A) The animation-frame driver lives in `site/lib/ui`, is the only place
      that touches frame timestamps, and caps dt so a backgrounded tab does not make the clock
      jump. The cap is stated and tested.
- [x] 2026-12-01 (B) Star positions and sizes are in logical units; the canvas backing store
      follows the device pixel ratio. Test: the same seed gives the same field in normalised
      coordinates at two canvas sizes and at device pixel ratio 1 and 2.
- [x] 2026-12-01 (C) The star-field brightness distribution is stated, and every threshold in
      the tests is derived from it analytically in the RED commit. Thresholds are never
      adjusted after seeing output; a wrong one means STOP and tell the owner.
- [x] 2026-12-01 (D) Captures at 1440 and 390 px, with two added states:
      `05-c1-extreme-values` (every numeric row at its widest possible content: largest
      magnitude, negative, maximum decimals, plus one null row) and `06-c1-focus` (a control
      with the keyboard focus ring visible).
- [x] 2026-12-01 (E) `@eslint/js` and `globals` are approved dev dependencies in addition to
      the contract's list. Nothing else without asking.
- [x] 2026-12-01 (F) Node version pinned (`engines` in `package.json`, same version in CI).
      CI installs the Playwright browser as a setup step, which is not a gate command.
- [x] 2026-12-01 (G) `.claude/settings.json` also gains an allow rule for
      `npx playwright test`.

Added at the STOP 2 architect review, 2026-12-02 (owner approved the direction check; the
architect listed the required changes):

- [x] 2026-12-02 Browser tests use dedicated ports that the documented manual preview commands
      do not use; the preview ports are documented in the README developer section;
      `reuseExistingServer` stays off (source: architect review, point 1).
- [x] 2026-12-02 Reset restores ALL state (PL-4.2): both showcase sliders and their readouts,
      asserted by the reset browser test (source: architect review, point 2).
- [x] 2026-12-02 `CLAUDE.md` "Status of the stack": replace the paragraph saying `gates.sh`
      is unfilled with the true state (gate filled by c1, no dependency beyond what a contract
      approves) (source: architect review, point 3).
- [x] 2026-12-02 Merge `main` into the branch (two docs commits), after the owner's merge
      permission (source: architect review, point 4).
- [x] 2026-12-02 Captures 05 and 06 show one consistent extreme-values state at both widths
      (source: architect review, point 5).
- [x] 2026-12-02 Before the handoff, push the branch after the owner's permission so that CI
      runs; the CI result goes in the handoff; if `setup-node` cannot provide Node 26.5.0,
      report it and propose the nearest available pin (source: architect review, point 6).

Evidence notes (2026-12-02):

- Screenshot checkpoint: the owner's direction check was APPROVED at STOP 2 (owner viewed the
  screenshots and the live page; approval relayed in the architect's message). The per-element
  checklist is in the implementer's STOP 2 report; the captures are local and gitignored.
- Merge and push: both done on the owner's explicit permission. CI run 46819830887 on merge
  commit 0848b3a passed, including `setup-node` with Node 26.5.0 from `.nvmrc`:
  https://github.com/planetaria-sk/planetaria-edu/actions/runs/46819830887

## Status

Status: Complete - e5cac56, 2026-12-02 (squash merge on the owner's STOP 3 approval; untagged).
