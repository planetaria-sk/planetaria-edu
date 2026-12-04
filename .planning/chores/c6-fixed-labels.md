# Chore c6: Labels keep a fixed position

Status: Complete - 90c56f4 (v0.0.7), 2026-12-04

Contract status: APPROVED 2026-12-04 (owner, in the kickoff message: "The owner approves it as
written")

This chore changes what a learner sees on published pages, so it merges as a fix with the
next free PATCH tag (branch `fix/fixed-labels`).

## Scope

Owner rule, 2026-12-04. On the stage of a running simulation a label sometimes jumps to
another side of the thing it names, because the shared code picks the first free place out
of a list. The owner does not want that: labels keep their place and may overlap; the label
switch (PL-4.6) lets the learner hide them.

### A. The rule, written down (this contract is the owner instruction for both edits)

1. `docs/requirements/platform.md` gains, after PL-4.6:

   > - PL-4.7 A label keeps one fixed position relative to the thing it names for the whole
   >   run. It never changes sides or jumps to avoid another label, a line or a body. Labels
   >   may overlap for a moment; the label switch (PL-4.6) lets the learner hide them. The
   >   fixed position of each label is chosen in the blueprint so that the default state
   >   reads clearly. (Added by owner instruction, 2026-12-04.)

2. `docs/standards/visual.md` gains one sentence to the same effect where it speaks of
   labels or controls. Propose the exact place and wording at STOP 1.

### B. The shared code

`site/lib/render/labels.js` no longer chooses between alternative positions. It offers
fixed placement only: a label at one named offset from its anchor (for example lower right,
below, above), the same for the whole run. Remove the code and the tests that pick among
candidates or keep labels clear of each other.

### C. The published pages

For every label on the stage of each published simulation, choose one fixed offset so that
the ready state at the default settings reads clearly:

- Earth - Mars communication (SIM-001)
- Transfer to Mars and launch windows (SIM-002)
- Supernova Refsdal (SIM-006): most labels name things that do not move; confirm each, and
  fix any that can change place.
- Kepler's second law (SIM-003) only if it is on `main` when you start: it is being built
  with fixed labels by another session; verify it, and change nothing there if it holds.

A label may leave its usual offset only to stay inside the stage, and then it slides
continuously along the edge; it never switches to another side. If you can avoid even that
by choosing the offset well, do.

NOT included: any change to physics, state, panels or strings; the reserved pages; new
simulations in progress (their contracts carry the rule).

## Acceptance criteria

- [ ] PL-4.7 is in the platform requirements and the visual standard says the same.
- [ ] `labels.js` has no code path that chooses between positions; its tests prove fixed
      placement.
- [ ] For each page above: a test proves that over a full run, at the default settings and
      at the extremes of each slider, every label's offset from its anchor is constant (or
      changes only by the continuous edge slide, if one is used), and that every label
      stays inside the stage at the four viewports.
- [ ] No test requires labels to be clear of each other.
- [ ] Captures of each page in the ready state, and of the worst overlap you can find on
      each, at 1440 and 390.
- [ ] Full gate green on every commit except RED; CI green on one squashed commit;
      completion audit by a fresh read-only agent.

## STOPs

1. Blueprint: for each page a table of its labels with the proposed fixed offset, the
   wording for the visual standard, and the test plan.
2. Screenshot checkpoint: the captures above.
3. Handoff with the completion audit.

## Kickoff prompt

```
You are the IMPLEMENTER session for Planetaria Edu. Your task is the chore in
.planning/chores/c6-fixed-labels.md. It is your ENTIRE scope. The owner approves it as
written; your first commit marks it approved.

Read CLAUDE.md, .planning/WORKFLOW.md, the chore file, docs/standards/visual.md,
docs/requirements/platform.md, site/lib/render/labels.js with its tests, and the label code
and tests of each published simulation. Other sessions are building new simulations in
parallel; they do not edit labels.js and you do not touch their worktrees.

git worktree add ../planetaria-edu-wt-fixed-labels -b fix/fixed-labels main

Report the actual repo state first. A failing test is committed on its own before the code
that satisfies it; one commit per logical unit; full gate before each commit. Before your
squash and again before the merge, bring current main into your branch with a merge commit
and re-run the gate. CI runs on one squashed commit on ci/fixed-labels, pushed on the
owner's permission; list first every commit that push would make public. Commit messages
carry no trailer and no link of any kind. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## Amendments (approved mid-chore)

- [x] 2026-12-04 A1 (owner instruction on resuming the chore) The list of pages is extended to
      all six published simulations: SIM-001, SIM-002, SIM-003, SIM-006, SIM-010 and SIM-015.
      SIM-003, SIM-010 and SIM-015 were built with fixed labels: each is verified, and nothing
      is changed there if it holds.
- [x] 2026-12-04 A2 (STOP 1, question 1) SIM-002: the ship's label stands at the lower right for
      the whole flight and the label of Mars at the upper right. That the label of Mars stands
      differently on SIM-001 and SIM-002 is accepted.
- [x] 2026-12-04 A3 (STOP 1, question 2) Kepler's unit test of the ready state loses only its
      label-against-label part; label-against-body stays.
- [x] 2026-12-04 A4 (STOP 1, question 3) Stated exception to "every label stays inside the
      stage": on SIM-010 the names of Jupiter and Saturn are clipped with their planet at the edge
      of the sky view (amendment A15 of epic E2.7).
- [x] 2026-12-04 A5 (STOP 1, question 4) The older backlog items aimed at the next chore that
      touches SIM-001 or the kit are retargeted to a later chore on shared page layout.
- [x] 2026-12-04 A6 (STOP 1) `placeFixed` is the only implementation, in `labels.js`;
      `fixed-label.js` stays as a re-export and its removal goes to the backlog. The continuous
      edge slide is a safeguard only.
- [x] 2026-12-04 A7 (STOP 1) Screenshot checkpoint: the ready state and the worst overlap of each
      of the six pages at 1440 and 390, and for SIM-002 also departure and arrival.
- [x] 2026-12-04 A8 (STOP 1) The handoff says which tests passed at once because the behaviour
      already held.
- [x] 2026-12-04 A9 (found while implementing A6, not in the approved test plan; confirmed by the
      owner at STOP 2) The policy test of SIM-010 forbade `fixed-label.js` to import `labels.js`.
      The re-export of A6 needs that import, so `fixed-label.js` is taken out of that test's
      list; the page and its renderers stay under the same check.
- [x] 2026-12-04 A10 (owner instruction, STOP 2; for the rest of this chore and for chore c7
      after it) The full gate and the whole browser suite are not run on the owner's machine,
      which is saturated by sessions running it at once. Before each commit, each as its own
      command: `npx prettier --check .`, `npx eslint .`, `npx tsc --noEmit -p tsconfig.json`,
      `npx vitest run --coverage`, and the browser tests of the pages and files touched (here
      `fixed-labels.spec`, `sim001-page.spec`, `sim002-page.spec`). A commit follows only checks
      that passed and is never chained after them. Failing tests are still committed on their own.
      The complete gate runs once, in CI, on the squashed commit before the merge; nothing is
      merged without it, and that run is still to come. If CI fails on a page not tested locally,
      stop and report; no second CI branch is pushed without the owner's word. Only the captures
      asked for are taken. Each report says which checks were run.
- [x] 2026-12-04 A11 (owner decision, STOP 2) The 2 px move of the Sun label in the blueprint is
      withdrawn on SIM-001 and SIM-002; the label returns to its old height, the browser test
      changed first. Why: on SIM-001 at 1440 the move put the label onto a background star, which
      then read as a mark under a letter. Captures 01 and 03 are taken again at 1440.
- [x] 2026-12-04 A12 (owner decision, STOP 2) The overlaps listed at STOP 2 are accepted under
      PL-4.7. The one commit for `placeFixed` with SIM-001 and SIM-002 is accepted and recorded
      as a deviation.

STOP 2: APPROVED by the owner. Owner message of 2026-12-04: "Chore c6, STOP 2: APPROVED by the
owner."

STOP 1: APPROVED by the owner. Owner message of 2026-12-04: "Chore c6, STOP 1: APPROVED by the
owner, all recommendations." The same message approves the blueprint table of fixed offsets,
PL-4.7 as written above, the sentence for `docs/standards/visual.md`, the CHANGELOG lines and the
test plan.

## Status

Merged 2026-12-04 as 90c56f4, tag v0.0.7, after the owner's approval of the handoff (STOP 3).
CI run 47353528064 on the squashed commit 2a56615 of `ci/fixed-labels` passed the complete gate
(1147 unit tests; 1222 browser tests passed, 16 skipped). The tree of the merge commit is the
tree CI tested (9fc8bbe).

STOP 3: APPROVED by the owner. Owner message of 2026-12-04: "Chore c6, STOP 3: handoff APPROVED
by the owner."

The completion audit by a fresh read-only agent found test gaps (the last date of the slider on
SIM-001 and SIM-002; labels of SIM-010 not checked against their view, and anchored on the
page's own list), closed before the handoff.
