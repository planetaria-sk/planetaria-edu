# Chore c7: Image cut-outs page, controls at the top right and 35 objects

Contract status: PROPOSED 2026-12-04

This chore changes what a learner sees on a published page, so it merges as a fix with the
next free PATCH tag (branch `fix/image-cutouts-layout`).

## Scope

Owner review of the published page `site/simulations/image-cutouts/` (SIM-015), 2026-12-04.
Two changes, nothing else.

### A. Layout as on the single-picture pages

At 1024 px and wider the page follows the arrangement of Earth - Mars communication,
transfer to Mars and Kepler's second law: the picture on the left; on the right, from the
top, the controls (the two step buttons, reset, the label switch), the status line, then
the library of cut-outs with its note. The credit, licence and link stay directly under
the image. The explanation and sources stay full width below.

Read the `page.css` of those three pages and use the same proportions and breakpoints; do
not invent new ones, and keep the layout code in this page's own stylesheet. The module
fits 1440x900 and 1024x768 without scrolling, with and without reduced motion. Below
1024 px everything stacks in this order: image with its credit, controls, status, library,
explanation.

### B. 35 objects

The page marks and saves the first 35 objects of the detection instead of 24. The
detection and its parameters do not change. The library reserves 35 slots from the start.
Every text, test and document that states the number follows: the status strings take it
from the same constant as before, the model page, the requirement file (SIM-015.4 says
"about 24": by this contract, the owner's instruction is to change that to 35), the epic's
record and the captures.

More rectangles mean more numbers that touch or overlap. That is accepted: numbers keep
their fixed place above the top right corner, and the chosen one is drawn on top.

NOT included: any change to the detection, the image, the strings other than the number,
the animation timing per object (the total grows with the count; state the new totals),
or any other page.

## Acceptance criteria

- [ ] At 1440 and 1024 px the controls sit at the top of the right column, above the
      library; nothing shifts between states; the module fits without scrolling at both
      sizes, with and without reduced motion.
- [ ] The stacking order below 1024 px is as stated.
- [ ] 35 rectangles, 35 slots, 35 cut-outs, each pixel-identical to its rectangle; slot i
      shows number i and the cut-out of rectangle i.
- [ ] The requirement file, the model page and the strings state 35.
- [ ] The existing tests of the page pass with the new number; no test is loosened.
- [ ] Captures of every state at 1440 and 390, and of the ready and filled states at 1024.
- [ ] Full gate green on every commit except RED; CI green on one squashed commit.

## STOPs

1. Screenshot checkpoint: the captures above, with the list of number pairs that overlap at
   each viewport.
2. Handoff. A completion audit is not required for this chore.

## Kickoff prompt

```
You are the IMPLEMENTER session for Planetaria Edu. Your task is the chore in
.planning/chores/c7-image-cutouts-layout.md. It is your ENTIRE scope. The owner approves it
as written; your first commit marks it approved.

Read CLAUDE.md, .planning/WORKFLOW.md, the chore file, the page under
site/simulations/image-cutouts/ with its tests, and the page.css of the three pages the
chore names. Other sessions are building new simulations in parallel; one of them uses
findObjects, which you do not change.

git worktree add ../planetaria-edu-wt-image-cutouts-layout -b fix/image-cutouts-layout main

Never run `git config core.hooksPath`, alone or inside a chain. Run the gate as exactly
`bash scripts/test-all.sh`, only in your own worktree, and never chain a commit after it
in one command. If `npm ci` or the worktree command is refused, say so with the exact
command.

Report the actual repo state first. A failing test is committed on its own before the code
that satisfies it; one commit per logical unit; full gate before each commit. Before your
squash and again before the merge, bring current main into your branch with a merge commit
and re-run the gate. CI runs on one squashed commit on ci/image-cutouts-layout, pushed on
the owner's permission; list first every commit that push would make public. Commit
messages carry no trailer and no link of any kind. This repository is public.

STOP at the screenshot checkpoint.
```

## Amendments (approved mid-chore)

## Status
