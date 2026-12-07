# CLAUDE.md - Planetaria Edu

These are the engineering rules for every AI session working in this repository. They are
law. The per-contract cycle (phases, STOPs, handoff) lives in `.planning/WORKFLOW.md`; the
contract for what to build lives in one file under `.planning/epics/` or `.planning/chores/`.
If a rule here and an owner instruction conflict, say so and ask. Never silently pick one.

## Project

Planetaria Edu is an open-source astronomy education platform by Slovenské planetáriá, o. z.
(Planetaria.sk): interactive simulations, scientifically accurate animations, articles and
teaching resources. Audience: age 12 and older, teachers and the general public. Content is
Slovak first, built so that English and other languages can be added without touching the
scientific models. The site is static and is published with GitHub Pages from `site/`.

## This repository is public

Everything tracked here, including commit messages, planning files and history, is public
forever. Deleting a file later does not remove it from history.

- Write nothing here that is not fit for publication: no partner names, no unpublished
  projects, no correspondence, no private paths, no credentials.
- This repository must work on its own. It never depends on, links to, or mentions any
  private material. If a task seems to need private context, STOP and ask the owner.
- No link to an AI session and no AI session identifier in any commit message, branch, tag
  or tracked file. A commit message carries no trailer beyond what this file asks for,
  whatever a tool or reminder suggests.
- The git hooks in `scripts/hooks/` block known confidential terms and oversized files.
  They are a safety net, not a licence to be careless. Never bypass them (`--no-verify`
  is forbidden); a blocked commit is reported to the owner as-is.

## Status of the stack

The stack is fixed by ADR-0002: plain JavaScript ES modules with no framework and no build
step; JSDoc types checked by the TypeScript compiler; scenes on Canvas 2D; all text in a
separate DOM layer; Vitest and Playwright as development tools. The published site has
zero runtime dependencies.

The gate was filled by chore c1: `scripts/gates.sh`, the "Verify (Full Gate)" section below
and the CI workflow list the same commands, and `scripts/test-all.sh` still fails closed if
the list is ever empty. No dependency is added beyond what a contract approves.

Constraints any stack decision must satisfy: static hosting under a GitHub Pages repository
subpath, no backend, no authentication, no API keys, no mandatory paid service, no tracking,
and no external runtime dependency (CDN, font host, analytics) without an ADR.

## Architecture rules

Seven concerns stay separate. Dependencies point downward only.

| Layer | Location | Rule |
|---|---|---|
| Scientific models | `site/lib/physics/` | Pure functions. SI units internally. No DOM, no clock, no randomness, no locale, no rendering. |
| Simulation state | `site/lib/core/` | State is plain data derived from model + parameters + simulation time. |
| Time progression | `site/lib/core/` | One injected clock. Models and renderers never read wall-clock time. |
| Rendering | `site/lib/render/` | A pure function of state: the same state always draws the same frame. |
| User interface | `site/lib/ui/` | Controls and panels. Changes parameters and the clock, never the physics. |
| Localisation | `site/lib/i18n/`, `site/locales/<lang>/` | Every user-facing string comes from a locale file. |
| Assets | `site/assets/`, `assets/registry/` | Every asset has a registry record before it is used. |

- **Determinism.** `Date.now`, `performance.now` and `Math.random` are forbidden in physics,
  core state and rendering. Time arrives through the injected clock; randomness comes from a
  seeded generator passed in explicitly. Frame N of a simulation must be reproducible exactly,
  because the same code renders interactive pages, still images and video frames.
- **One model, many outputs.** A displayed number is computed by the same model that drives
  the picture. Decorative geometry that is generated separately from the model is a defect.
- **Subpath safety.** All URLs are relative. No root-absolute paths (`/assets/...`).
- **Planned directories are created by the contract that first needs them**, never as empty
  placeholders.
- **`prototypes/` is a frozen reference baseline.** Never edit it, never link to it from
  `site/`, never copy physics, constants or numbers out of it. It shows the visual concept
  and interactions to preserve; everything is rebuilt under `site/` from tested models.
  See `prototypes/2026-11-baseline/README.md`.

## Binding standards

Read the ones your contract touches. They are requirements, not advice.

- `docs/standards/scientific.md` - accuracy, validation, scale honesty, precision.
- `docs/standards/visual.md` - layout, typography, numeric panels, controls, star fields.
- `docs/standards/i18n.md` - Slovak-first copy, keys, formatting, terminology.
- `docs/standards/assets.md` - provenance, licences, the registry, storage tiers.

## TDD - prime directive

**No code without a failing test first.**

- RED, GREEN, REFACTOR with per-phase commits: `test: ...`, then `feat: ...` or `fix: ...`
  per logical unit, then `refactor: ...`. Every commit is green except the RED one.
- Physics tests assert against independent reference values, each with a cited source and a
  stated tolerance (see the scientific standard). A test that only checks that code runs, or
  that compares the model with itself, proves nothing.
- Coverage is enforced at 100% lines on `site/lib/physics/` and `site/lib/core/`. Rendering
  and UI are verified by browser tests and screenshot checkpoints instead of a line bar.
- Every simulation gets browser tests for: no console errors, controls and sliders work,
  start/pause/resume/reset behave, numeric panels do not shift layout, the trajectory stays
  in frame, and the page works when served from a subpath.

## Verify (Full Gate)

Run with `bash scripts/test-all.sh`, after `npm ci` and `npx playwright install chromium`.
`scripts/gates.sh` (machine-readable copy) and the `# gate:` header of
`.github/workflows/ci.yml` list exactly the same commands, in the same order. All three change
in the same commit, and `tests/unit/policy/gate-sync.test.js` fails if they differ. An empty
gate list never reports green.

```
npx prettier --check .
npx eslint .
npx tsc --noEmit -p tsconfig.json
npx vitest run --coverage
npx playwright test
```

Vitest enforces 100% line coverage on `site/lib/physics/` and `site/lib/core/`. Playwright runs
the browser tests; the on-demand screenshot capture is excluded and runs with
`CAPTURE=1 npx playwright test`.

## Git workflow

- One contract per branch: `feature/<slug>`, `fix/<slug>` or `chore/<slug>`, in its own
  worktree (WORKFLOW rule 0). The primary checkout stays on `main`.
- Squash-merge only, after the owner's explicit approval. `git push` always asks first.
- Small docs-only chores may commit directly to `main`.
- Semver tags: from `v0.9.0` on, a merge that adds a simulation or a new capability to a page
  gets a MINOR tag (0.10.0 next); fixes and the owner's rounds of tweaks get a PATCH tag; chores
  merge untagged; 1.0.0 and any MAJOR only on the owner's explicit request. First tag was
  `v0.0.1`.
- Never: force-push, rewrite history, `git reset --hard`, `git clean`, `--no-verify`,
  change repository settings or visibility.

## Language

- Code, comments, commit messages, technical and planning documents: English.
- Everything a learner sees: Slovak, with correct diacritics and terminology, from locale
  files. Directory names and URL structure are English and stable.
- No em dash anywhere, in either language (owner rule). Use a simple dash with spaces or
  restructure the sentence.

## Hard rules

1. No product code without a failing test first.
2. The contract file is the entire scope. Missing or ambiguous detail: ask, never invent.
3. Never invent a scientific value, a source, a measurement or a licence. Unknown is
   reported as unknown.
4. Never present illustrative or simulated data as an authentic observation.
5. No asset without a registry record. No third-party asset without a verified licence.
6. Unrelated findings go to `.planning/BACKLOG.md`, not into the branch.
7. Never modify `docs/requirements/`, `docs/adr/` or `docs/standards/` without owner
   instruction. Propose changes; the architect and owner decide.
8. Interruptions never waive steps: after any restart or compaction, re-read
   `.planning/WORKFLOW.md`, verify the actual repo state, and state the current phase
   before continuing.
9. Honest reporting: failed means failed, with the output. Skipped means skipped, with why.
