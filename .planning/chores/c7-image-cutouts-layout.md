# Chore c7: Image cut-outs page, controls at the top right and 35 objects

Status: Complete - e7f79e9 (v0.0.9), 2026-12-04

Contract status: APPROVED 2026-12-04 (owner, with the task to the implementer: "The owner approves it
as written; your first commit marks it approved.")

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

- [x] At 1440 and 1024 px the controls sit at the top of the right column, above the
      library; nothing shifts between states; the module fits without scrolling at both
      sizes, with and without reduced motion.
- [x] The stacking order below 1024 px is as stated.
- [x] 35 rectangles, 35 slots, 35 cut-outs, each pixel-identical to its rectangle; slot i
      shows number i and the cut-out of rectangle i.
- [x] The requirement file, the model page and the strings state 35.
- [x] The existing tests of the page pass with the new number; no test is loosened.
- [x] Captures of every state at 1440 and 390, and of the ready and filled states at 1024.
- [x] Full gate green on every commit except RED; CI green on one squashed commit.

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

Owner, 2026-12-04, with the task to the implementer:

- [x] A1. In place of the full gate on the owner's machine: before each commit, as separate
      commands, `npx prettier --check .`, `npx eslint .`, `npx tsc --noEmit -p tsconfig.json`,
      `npx vitest run --coverage`, then only the browser tests of this page and of the files
      touched. The complete gate runs once, in CI, on the squashed commit before the merge;
      nothing is merged without it.

Owner, 2026-12-04, on the question whether 35 slots of 80 px or the column widths of the three
pages give way at 1024x768:

- [x] A2. The slots shrink smoothly with the column, 7 per row, with no new breakpoint; 80 px
      again where the column allows. The picture keeps the size the reference pages' proportions
      give it.
- [x] A3. Accepted with it, in this page's own stylesheet: the controls in two rows (the two
      step buttons, then reset with the label switch); "Knižnica je zatiaľ prázdna." on the line
      of the library heading; the slightly tighter button padding, status line spacing and
      header gap.
- [x] A4. The numbers inside the smaller slots and the highlight of a chosen pair stay readable
      at the smallest slot size; the report says what the smallest slot is and includes one
      capture of a chosen pair at 1024.

Owner, 2026-12-04, on the finding that with 35 objects the rectangle of object 27 starts at the
left edge of the picture, so that the box of the image cut its number off and "27" read as "7"
at 390 px:

- [x] A5. The image box no longer clips the numbers: a number keeps its fixed place above the
      top right corner of its rectangle and may reach beyond the picture into the page margin.
      The relaxation of the two existing tests (`sim015-page.spec.js`, `fixed-labels.spec.js`) is
      approved: a number may pass an edge of the image, but lies wholly inside the window and is
      fully visible, never cut off by any box. The limits for the rectangles, the fixed offset
      from the corner and the check that the chosen number is on top and fully visible stay. A
      test asserts at the four viewports that no number is clipped. No horizontal scrolling
      appears and no number covers the page's own text beside the picture; the report says what
      was measured.
- [x] A6. The new timings (marking 3.5 s, travel about 3 s) are accepted.

## Status

Screenshot checkpoint: APPROVED by the owner, 2026-12-04: "Chore c7, screenshot checkpoint:
APPROVED by the owner. The architect viewed captures 06 at 390, 11 and 12." Accepted with it, as
they are: the overlapping number pairs of the report (PL-4.7); the two step buttons wrapping onto
two lines in tall windows 1024 px wide; the highlight of object 27 cut on its left side at the edge
of the picture; the single commit `c27cf52` (recorded in `.planning/DEVIATIONS.md`).

Totals of the demonstration with 35 objects: marking 3.5 s, travel 3.04 s, together 6.54 s.

The criterion on the gate is met as A1 replaces it on the owner's computer. The criterion "no test is loosened" is met with the exception A5 approves.

### Column widths

The three pages named in the scope do not share one proportion: Earth - Mars communication and the
transfer to Mars keep at least 400 px for the right column, Kepler's second law 440 px. This page
uses 400 px. At 1440x900 and 1024x768 the two give the same picture, since the window height sets
it; in tall windows 1024 px wide, 440 px would give a picture 40 px narrower.

### Figures of the screenshot checkpoint, 2026-12-04

Measured by `sim015-capture.spec.js` in headless Chromium with the system font.

| Window | Number pairs that overlap (shared area, px) | Touching only | Number 27 past the picture, from the window edge |
|---|---|---|---|
| 1440x900 | 21/23 (2.7 x 1.8) | none | 4.6 px, 91.4 px |
| 1024x768 | 19/32 (1.2 x 3.4), 21/23 (6.3 x 4.5) | 3/18 | 7.8 px, 8.2 px |
| 768x1024 | 21/23 (1.6 x 1) | none | 3.6 px, 60.4 px |
| 390x844 | 3/18 (7.1 x 3.7), 13/32 (0.7 x 12.9), 19/32 (5.4 x 5.9), 21/23 (9.3 x 6.7) | 19/34 | 10.5 px, 5.5 px |

No horizontal scrolling at any of the four; the nearest text of the page beside the picture is at
least 88 px from number 27. Slots: 80 px at 1440x900, 69.7 px at 1024x768, and 53.7 px at the
smallest, in a window 1024 px wide and at least 880 px tall.

### Completion audit, 2026-12-04

Run by a fresh read-only agent on `be70bc0`, although the contract does not require it. Its
findings and what became of them:

- The complete gate had not run: open until CI on the squashed commit.
- The three reference pages do not share one proportion: stated above and in the comments.
- Tests of A4, A5 and of "nothing shifts" were narrower than the wording: the clip check now runs
  marked and filled, also in a wide font; the next row of slots is checked beside the next slot;
  a test compares every control and slot between states, with and without motion. It found that
  the controls shifted by 2 px when a button was disabled; fixed at 1024 px and wider, backlogged
  below.
- Left as they are: the header of the requirement file does not note the change of SIM-015.4 (the
  file is protected and the contract asked for the number only; the change is recorded in the
  epic); the loading and load-error states are not captured.

### Handoff and merge, 2026-12-04

CI run 47398823380 passed on the squashed commit `d7535b8` of branch `ci/image-cutouts-layout`:
1280 unit tests, 1373 browser tests, 34 skipped. Its tree is
`58f7b24316fd00356a34589ea3327fef12d0efbe`.

STOP 3 APPROVED by the owner, 2026-12-04: "Chore c7, STOP 3: handoff APPROVED by the owner."
Accepted with it: the fix of the 2 px shift made after the screenshot approval; the right column at
400 px; the remaining shift below 1024 px in the backlog; no captures of the loading and error
states.

Merged into `main` as `e7f79e9`, whose tree is the one CI tested, and tagged v0.0.9.

