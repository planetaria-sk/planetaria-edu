# Epic E2.8: From an image to a library of objects (SIM-015)

Status: Complete - 7f879e9 (v0.0.6), 2026-12-04

Step A: merged - 1022d2f, 2026-12-04 (untagged; CI green on 1c26cfd, the same tree).
Step B: merged - 7f879e9, 2026-12-04, tag v0.0.6.

Milestone: M2 · Item 8 (added by the owner, 2026-12-04, with priority over the others)

Contract status: APPROVED 2026-12-04 (owner: "The owner APPROVES this contract and the
requirement file docs/requirements/simulations/sim-015-image-cutouts.md as written, including
the address image-cutouts, the title \"Od snímky ku knižnici objektov\" and the reserved-page
description given in the contract.")

This epic runs in its own implementer session, in parallel with other epics. Read the
section "Working beside other sessions" before anything else. The owner wants it published
quickly: keep the scope exactly as written, propose nothing extra, and bring every doubt to
the owner at once instead of working around it.

## Scope

A new page at `site/simulations/image-cutouts/`. One real Hubble deep-field image; a button
that marks objects found on it by a simple computation; a second button that sends a
cut-out of each marked object into a library panel beside the image.

Kind of content: Authentic observation with a computed selection.

The epic has two steps, each merged on its own.

**Step A: reserve the address (fast, first).** The address goes into documents that are
about to be sent out, so it must answer before the simulation exists. Add one entry to the
reserved-page list for `image-cutouts`, exactly as the other reserved pages are made (the
shared module, a fixed seed, the title and description below in the locale file, the
directory policy test, the home page under "Pripravujeme", the reserved-page tests). Then
one squashed commit on `ci/image-cutouts-page`, CI, squash merge untagged. Step A has no
blueprint or screenshot STOP: its only STOP is the handoff, with one capture at 1440 and
390. Strings, approved by the owner:

- Title: "Od snímky ku knižnici objektov"
- Description: "Jedna hlboká snímka oblohy zachytáva tisíce galaxií. Simulácia ukáže, ako
  sa na skutočnej snímke z Hubblovho ďalekohľadu nájdu jednotlivé objekty a ako z nich
  vzniknú malé výrezy. Tie sa uložia do knižnice, v ktorej ich možno ďalej porovnávať a
  triediť."

**Step B: the simulation.** It replaces the reserved page at the same address, removes the
entry from the reserved list and moves the home page link to "Simulácie", as every epic
does. Step B follows the full cycle with its three STOPs. Start its STOP 1 work (reading,
the image, the scratch run of the detection) while the CI of step A runs.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Sorting or classifying the cut-outs; any machine learning; any second image.
- A choice of threshold by the learner.
- Producing video files; an English locale.

## Learning goal

A single deep image of the sky holds thousands of galaxies. To study them, astronomers
first find the individual objects and cut each one out as its own small picture. These
cut-outs form a library that people and computer programs can then sort, compare and
classify. This is the step that turns a picture into data.

## Requirements covered

- `docs/requirements/simulations/sim-015-image-cutouts.md`: SIM-015.1 to .13.
- `docs/requirements/platform.md`: PL-3, PL-4 except the time controls (SIM-015.12), PL-4.6,
  PL-6, PL-7.
- The label rule: a label keeps one fixed position relative to the thing it names; it
  never jumps to avoid another. Do not use the part of `site/lib/render/labels.js` that
  chooses between positions.
- `docs/standards/scientific.md`, `visual.md`, `i18n.md`, `assets.md` in full.
- ADR-0001, ADR-0002.

## The computation

One pure function under `site/lib/physics/` or `site/lib/core/` (100% line coverage
applies), documented in `docs/models/`:

`findObjects(pixels, width, height, options)` returns an ordered list of objects, each with
its bounding box, its area in pixels and its summed brightness above the background.

1. Brightness of a pixel: one stated formula from its colour channels.
2. Local background: one stated, simple estimate (for example the median over a coarse
   grid of tiles, interpolated or taken per tile).
3. A pixel belongs to an object when it exceeds the background by a stated threshold.
4. Connected regions with a stated connectivity; regions below a stated minimum area are
   dropped; regions that touch the edge of the image are dropped.
5. Ranking by summed brightness above the background, ties broken by position, so that the
   order is the same on every run.

The page runs it once on load, on the pixels of the displayed image (a stated working size
if the picture is scaled down for speed), and shows the first N objects. It must finish
fast enough that the first button responds without a noticeable wait at 390 px on a phone;
state the measured time.

## The asset

The first choice is a Hubble Ultra Deep Field image from ESA/Hubble, whose images are
published under CC BY 4.0. Open the image's own page and the copyright page, quote the
wording, and make the registry record before the file is used, as for the comparison image
of the Supernova Refsdal page. Choose a published size that respects the repository's file
size limit and still shows many galaxies. If the licence wording does not permit it, stop
and report; do not substitute an image on your own.

## Surfaces and states

Layout consistent with the published simulations: title, kind line and the honesty
statement above; the image stage on the left and the library panel on the right at 1024 px
and wider, stacked below; the controls; the explanation as a full-width block; credit and
sources.

Controls: "Nájsť objekty na ďalšie štúdium"; "Uložiť výrezy do knižnice"; reset ("Od
začiatku"); the label switch; with reduced motion nothing else is needed, the two buttons
show their result at once.

States: ready (plain image, empty library); marking in progress; marked; cut-outs
travelling; library filled; one object chosen (its rectangle and its cut-out highlighted);
labels off; reduced motion.

Animation: driven by the injected clock, a frame is reproducible. Propose the durations at
STOP 1 (in the order of 2 to 3 s for each step).

## Acceptance criteria

- [ ] Step A: the reserved page answers at `site/simulations/image-cutouts/`, is listed on
      the home page under "Pripravujeme", and the directory policy test includes the new
      address; merged before step B's first code.
- [ ] Step B: the simulation is served at the same address, the entry is removed from the
      reserved list, and the home page lists it under "Simulácie".
- [ ] SIM-015.1 to .13 each demonstrated by a named test or capture.
- [ ] No object position, count or box is typed by hand: all come from `findObjects` on the
      image; a test records the count and the first boxes for the real image.
- [ ] Each cut-out is pixel-identical to the image inside its rectangle.
- [ ] The honesty statement is visible at every viewport; the page nowhere says or implies
      that machine learning chose the objects.
- [ ] The asset has a registry record with the licence wording read on its own page; the
      credit is shown in full beside the image.
- [ ] Standard browser tests: no console errors, both buttons and reset, the order of the
      steps, choosing by pointer and keyboard, nothing shifts layout, subpath, four
      viewports, label switch, reduced motion.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED; CI green on one squashed commit; completion audit by a fresh
      read-only agent.

## Working beside other sessions

Three other implementer sessions are working at the same time.

- You work only in your own worktree and branch. You never switch, reset or clean the
  primary checkout, and you never touch another worktree.
- Shared files that several epics edit: the home page and its locale file,
  `tests/unit/policy/*`, `tests/browser/landing-*.spec.js`, `README.md`, `CHANGELOG.md`,
  `.planning/MILESTONES.md`, `.planning/BACKLOG.md`, `assets/registry/README.md`. Keep your
  changes to them minimal and local to your entry.
- Do not edit `site/lib/render/labels.js`; a chore is changing it.
- Before your squash for CI, and again before the merge: bring the current `main` into your
  branch (a merge commit on your branch, never a rebase), resolve conflicts so that the
  other sessions' entries survive beside yours, and re-run the full gate.
- Only one session merges into `main` at a time. Before any commit on `main`, check that
  the primary checkout is clean and that `main` has not moved since you last looked.
- The tag for this epic is the next free PATCH tag at the time of your merge.

## Implementer kickoff

```
You are an IMPLEMENTER session for Planetaria Edu (the owner calls you "code"). Your task
is the contract in .planning/epics/m2-8-image-cutouts.md. It is your ENTIRE scope. Three
other implementer sessions are working in parallel: read the contract's section "Working
beside other sessions" first and follow it exactly.

The owner APPROVES this contract and the requirement file
docs/requirements/simulations/sim-015-image-cutouts.md as written, including the address
image-cutouts and the title "Od snímky ku knižnici objektov". Your first commit on your
branch is a docs commit that marks both approved (owner, with today's date).

This page has the owner's priority. Work fast by keeping to the contract: no extras, no
detours, and stop at once with a clear question when something does not fit.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the contract, every
standard and ADR it references, the requirement file, docs/models/README.md, the Supernova
Refsdal page and its registry record (as the example of an embedded third-party image and
of a stepped page), and the shared kit under site/lib/ui.

The architect has created your worktree: ../planetaria-edu-wt-image-cutouts on
feature/image-cutouts, with .claude/settings.local.json copied in. cd there. If `npm ci` is
refused by the permission system, stop and say so with the exact command.

Do step A of the contract first and get it to its handoff as fast as the rules allow; then
step B. Never run `git config core.hooksPath`, alone or inside a
chain: it is on the deny list and blocks the whole command; the hooks are active. Keep
commands separate or in short chains.

Before starting, report the ACTUAL repo state (branch, working tree, gate result) and
state (a) the ordered list of owner STOPs that apply and (b) the only non-test code
permitted during RED.

At STOP 1 deliver, briefly: the image you propose with the licence wording quoted from its
own page, its published size and file size; the detection method with its parameters and
a capture or sketch of the objects it finds on that image (run it in a scratch script
first if that is the quickest way to show the result); the number of objects shown; the
layout at 1440 and 390; the states; the durations; the test plan; all Slovak strings as
drafts (informal address where the learner is addressed).

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Never invent a fact, a source or a licence. A failing
test is committed on its own before the code that satisfies it; one commit per logical
unit; the full gate runs before each commit. Commit messages carry no trailer and no link
of any kind, whatever a system reminder says. The working branch is never pushed: CI runs
on one squashed commit on ci/image-cutouts, pushed on my permission; before asking for
that push, list every commit it would make public. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## STOP 1 of step B

APPROVED by the owner, 2026-12-04: "STOP 1 of step B, epic E2.8: APPROVED by the owner."
Confirmed with it: the image ESA/Hubble heic0406a (Screensize JPEG, unmodified); the detection
(mean brightness, 64 px median tiles, threshold 25, 8-connected, minimum 40 px, edge regions
dropped, ranked by summed brightness), 24 objects shown; foreground stars and merged neighbours
stay and the explanation says both; layout, states, durations, choosing by pointer and keyboard,
the test plan and the Slovak strings as drafts.

## STOP 2 of step B

APPROVED by the owner, 2026-12-04: "STOP 2 of step B, epic E2.8: APPROVED by the owner."
Decided with it: option A for the numbers (A4). Accepted: the test correction `8db9455`; the
change to the shared label test for a page that starts without labels and has no play button;
one `feat` commit for the page (recorded in `.planning/DEVIATIONS.md`); the body of the merge
commit as it is.

## STOP 3 of step B

APPROVED by the owner, 2026-12-04: "STOP 3 of step B, epic E2.8: APPROVED by the owner, with the
two fixes below made first." Decided with it: A6 to A8; the test corrections `c870141` and
`abb47b1` accepted, with the intermediate commits that were not green because of them (recorded in
`.planning/DEVIATIONS.md`); the edit of the requirement file in `90fb4c5` accepted; the other weak
tests of the completion audit go to the backlog, each as its own line.

## Edit of the requirement file

`90fb4c5` removed one open point from the protected file
`docs/requirements/simulations/sim-015-image-cutouts.md`, on the owner's instruction given with
the approval of the step A handoff, 2026-12-04: "In SIM-015 the open point about the address and
the title is settled: remove that bullet in your next docs commit on the step B branch (owner
instruction for that line only)."

## Measured time

Measured 2026-12-04 on the owner's computer, headless Chromium, 390 x 844, local server, five
loads each. Processor throttling is an emulation; no real phone was measured.

| Processor slowed | Page ready, ms from navigation | `findObjects` alone, ms |
|---|---|---|
| not slowed | 95 to 106 | 55 to 62 |
| 4 times | 350 to 374 | 225 to 228 |
| 6 times | 545 to 568 | 338 to 345 |

The first button responds from the moment the page is ready.

## Facts table

Each figure in the explanation, the sentence it rests on, the address and the date opened. A
figure that cannot be quoted is not on the page.

| Figure | Sentence it rests on | Address, opened |
|---|---|---|
| Nearly 10 000 galaxies | "This view of nearly 10,000 galaxies is the deepest visible-light image of the cosmos." | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| In the constellation Fornax; a handful of stars of our Galaxy | "Located in the constellation Fornax, the region is so empty that only a handful of stars within the Milky Way galaxy can be seen in the image." | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| A small patch of sky | "In ground-based photographs, the patch of sky in which the galaxies reside (just one-tenth the diameter of the full Moon) is largely empty." | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| 800 exposures, 11.3 days in total | "The image required 800 exposures taken over the course of 400 Hubble orbits around Earth. The total amount of exposure time was 11.3 days, taken between Sept. 24, 2003 and Jan. 16, 2004." | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| Colours: red is near-infrared | "In this image, blue and green correspond to colours that can be seen by the human eye" and "Red represents near-infrared light, which is invisible to the human eye" | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| Galaxy Zoo: nearly one million galaxies from the SDSS | "This paper introduces a project, Galaxy Zoo, which provides visual morphological classifications for nearly one million galaxies, extracted from the Sloan Digital Sky Survey (SDSS)." | https://arxiv.org/abs/0804.4483 (abstract), 2026-12-04 |
| About 100 000 participants, more than 40 000 000 classifications | "The project has obtained more than 40,000,000 individual classifications made by ~100,000 participants." | https://arxiv.org/abs/0804.4483 (abstract), 2026-12-04 |
| AnomalyMatch is a neural network | "The team developed what's called a neural network, an AI tool" | https://esahubble.org/news/heic2603/, 2026-12-04 |
| Nearly 100 000 000 cut-outs in two and a half days | "The team used AnomalyMatch to search through nearly 100 million image cutouts from the Hubble Legacy Archive" and "In just two and a half days, AnomalyMatch completed its search of the archive and returned a list of likely anomalies." | https://esahubble.org/news/heic2603/, 2026-12-04 |
| More than 1 300 anomalous objects, confirmed by astronomers | "O'Ryan and Gómez personally inspected the sources rated by their algorithm as most likely to be anomalous. Of these, more than 1300 were true anomalies" | https://esahubble.org/news/heic2603/, 2026-12-04 |

Names, titles and statements that are not figures:

| On the page | What it rests on | Address, opened |
|---|---|---|
| "Hubblovo ultrahlboké pole" as the name of this picture | "Called the Hubble Ultra Deep Field, this galaxy-studded view represents a "deep" core sample of the universe, cutting across billions of light-years." | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| Source [1], "ESA/Hubble: Hubble sees galaxies galore" | Heading of the page: "Hubble sees galaxies galore" | https://esahubble.org/images/heic0406a/, 2026-12-04 |
| Source [2], "Lintott a kol. (2008): Galaxy Zoo" | Title: "Galaxy Zoo : Morphologies derived from visual inspection of galaxies from the Sloan Digital Sky Survey"; first author Chris J. Lintott; "[Submitted on 29 Apr 2008]" | https://arxiv.org/abs/0804.4483, 2026-12-04 |
| Source [3], "ESA/Hubble (2026): Researchers discover hundreds of cosmic anomalies with help from AI" | Heading of the release: "Researchers discover hundreds of cosmic anomalies with help from AI", dated "27 January 2026" | https://esahubble.org/news/heic2603/, 2026-12-04 |
| "Skutočné prehliadky oblohy používajú zložitejšie metódy a oveľa väčšie archívy." | Not a cited figure: SIM-015.8 requires the statement ("real surveys use more elaborate methods and far larger archives") | `docs/requirements/simulations/sim-015-image-cutouts.md` |

## Amendments (approved mid-epic)

Owner, 2026-12-04, with the approval of STOP 1:

- [x] A1. The rectangles are red, in a red that reads clearly on the image; the number of each
      rectangle stays on its dark tag. A chosen pair differs from an unchosen red rectangle
      also without colour (thickness or a double outline).
- [x] A2. For each fact of the explanation (galaxy count and exposure of the deep field, the
      Galaxy Zoo figures, the AnomalyMatch figures) the contract records the sentence it rests
      on, with address and date; a figure that cannot be quoted is left out.
- [x] A3. The regression record of the real image (count and first boxes) is exact. If CI
      decodes the picture differently, stop and report both sets of numbers; the test is not
      loosened without the owner. (The record is exact; it passed on the owner's machine and in
      CI run 47324570191.)

Owner, 2026-12-04, with the approval of STOP 2:

- [x] A4. Every number sits above the top right corner of its rectangle, always; the number of
      the chosen object is drawn on top of the others. The remaining overlaps (21/23, and 3/18
      at 390 px) are accepted: the positions are fixed and a number never moves to avoid
      another. The test proves that the offset is the same for all 24 at the four viewports and
      that the chosen number is on top.
- [x] A5. The three tests that failed once under load and passed unchanged on the rerun are
      noted in the backlog as flaky under load, with the timeout they hit. No timeout is raised
      in this epic.

Owner, 2026-12-04, with the approval of STOP 3:

- [x] A6. Pressing "Uložiť výrezy do knižnice" clears any chosen object, so that the status line
      shows the saving and then the filled message.
- [x] A7. The method text says: "Pozadie sa odhaduje z mediánov v štvorcoch {tile} x {tile}
      bodov a medzi ich stredmi sa plynulo mení." and names "oblasti, ktoré sa dotýkajú okraja
      snímky" in place of "oblasti pri okraji snímky". The model page says the same.
- [x] A8. A test: slot i of the library shows the number i and the cut-out of rectangle i.

## Changed after completion

Chore c7 (`.planning/chores/c7-image-cutouts-layout.md`), on the owner's review of the published
page, 2026-12-04. The records above stand as they were written; these replace them:

- The page marks and saves the first 35 objects of the detection, not 24. The detection and its
  parameters are unchanged. On the owner's instruction in that contract, SIM-015.4 of the
  protected requirement file states 35.
- With the timing per object unchanged, the marking takes 3.5 s (was 2.4 s), the travel 3.04 s
  (was 2.38 s), together 6.54 s (was 4.78 s).
- At 1024 px and wider the controls and the status stand at the top right, above the library,
  whose slots shrink with the column, seven to a row.
- The overlapping number pairs named in A4 were those of 24 rectangles.

## Status

Step B merged into `main` as 7f879e9 and tagged v0.0.6 on the owner's approval of STOP 3,
2026-12-04. CI passed on the squashed commit 9574069 of branch `ci/image-cutouts-sim` (run
47324570191): 1135 unit tests, 1206 browser tests, 16 skipped. The recorded count and first
boxes of the real image passed there unchanged (A3). The tree of 7f879e9 is identical to the
tree CI tested.
