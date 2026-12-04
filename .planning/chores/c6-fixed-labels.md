# Chore c6: Labels keep a fixed position

Contract status: PROPOSED 2026-12-04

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

## Status
