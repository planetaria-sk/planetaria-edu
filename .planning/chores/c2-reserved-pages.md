# Chore c2: Reserved pages for the planned simulations, and a guard against session links

Status: Complete - 46609f0, 2026-12-03

Contract status: APPROVED 2026-12-03 (owner: "The owner approves chore c2 as written")

## Scope

Two deliverables.

### A. Reserved pages

The nine planned simulations get their final, permanent addresses now. Each address serves
a finished-looking "in preparation" page until its simulation is built; the epic that
builds the simulation later replaces the page at the same address.

Addresses (approved by the owner 2026-12-03; permanent, never renamed), all under
`site/simulations/`:

| Directory | Planned as | Draft Slovak title |
|---|---|---|
| `kepler-second-law/` | SIM-003 | Druhý Keplerov zákon |
| `newton-cannon/` | SIM-004 | Newtonova hora |
| `planetary-transits/` | SIM-005 | Prechody planét |
| `supernova-refsdal/` | SIM-006 | Supernova Refsdal |
| `cepheids-and-distance/` | SIM-007 | Cefeidy a vzdialenosť |
| `gravitational-lens/` | M2 item 1 | Gravitačná šošovka |
| `geocentric-heliocentric/` | M2 item 2 | Geocentrický a heliocentrický model |
| `jupiter-moons/` | M2 item 3 | Jupiterove mesiace |
| `galaxy-rotation-curves/` | M2 item 4 | Rotačné krivky galaxií |

Where a draft title differs from the heading of the requirement file, list both at STOP 1;
the owner chooses.

Each reserved page shows, and only shows:

1. The platform page frame and base stylesheet, as the two published simulations use them.
2. The title, and a description of two or three sentences saying what the simulation will
   show. Draft the Slovak text from the requirement file (SIM-003 to SIM-007) or from the
   one-line goal in `.planning/MILESTONES.md` (M2 items). The description makes no
   numerical claim and promises no date.
3. The stage with the seeded star field (a fixed seed per page) and nothing else drawn on it.
4. The standard playback buttons of the shared kit, visibly disabled and disabled for
   assistive technology.
5. A clearly visible notice over the stage, "Pripravujeme" with one sentence, that does not
   trap focus and needs no dismissal.
6. Links to the home page and to the two published simulations.

The nine pages are produced from one shared module and one data list (directory, locale
keys, seed). Each `index.html` stays minimal. All text comes from locale files.

The home page lists all eleven simulations: the two published ones as now, the nine
reserved ones marked as in preparation.

Not included (do not start): any simulation-specific control, slider, panel, number,
diagram or physics; any model code; English text; changes to the two published
simulations beyond the home page list. Anything else you find goes to
`.planning/BACKLOG.md`.

### B. Guard against session links

Owner rule, absolute: no link to an AI session, and no AI session identifier, in any commit
message, branch, tag or tracked file of this repository.

1. `scripts/hooks/commit-msg` rejects a message containing `claude[.]ai/`.
2. `scripts/hooks/pre-push` rejects a push whose new commits contain it in a message or in
   added lines.
3. The pattern is written so that the hook files and their tests do not themselves contain
   the rejected text.
4. `CLAUDE.md`, section "This repository is public", gains one bullet stating the rule and
   that commit messages carry no trailer beyond what `CLAUDE.md` asks for. This contract is
   the owner instruction for that edit.

## Dependencies

- Standards: `docs/standards/visual.md`, `docs/standards/i18n.md`.
- Requirements: `docs/requirements/platform.md` (PL-2 to PL-4), the five requirement files
  SIM-003 to SIM-007 for the descriptions only. Their status stays PROPOSED; this chore
  does not approve or change them.

## Acceptance criteria

- [ ] The nine directories exist with exactly the names above and each serves a page.
- [ ] A policy test fixes the list of all eleven simulation directories, so that a rename
      or removal fails the gate.
- [ ] Every reserved page: no console error, warning or failed request; works from a
      subpath; title and description come from the locale file; playback buttons are
      disabled; the notice is visible; no horizontal overflow at 1440, 1024, 768 and 390 px.
- [ ] No reserved page contains a number other than in its title or description text as
      approved, and no canvas drawing beyond the star field.
- [ ] The home page lists eleven simulations and distinguishes published from reserved.
- [ ] Both hooks reject a message or pushed change containing the pattern and accept clean
      ones; tests prove both directions.
- [ ] `CLAUDE.md` states the rule.
- [ ] Full gate green on every commit; CI green; completion audit by a fresh read-only agent.

## Test plan outline

- Unit: the reserved-page data list (nine entries, unique directories and seeds, every
  locale key present); the directory policy test; the hook scripts run against sample
  messages and a scratch repository.
- Browser: one parametrised spec over the nine pages and four viewports; the home page list.
- Screenshots: each reserved page at 1440 and 390; the home page at 1440 and 390.

## STOPs

1. Blueprint, test plan, and the Slovak titles and descriptions for the owner's approval.
2. Screenshot checkpoint.
3. Handoff with the completion audit. CI runs on a single squashed commit pushed as
   `ci/reserved-pages`; the working branch is not pushed.

## Kickoff prompt (paste into a fresh IMPLEMENTER session)

````
You are the IMPLEMENTER session for Planetaria Edu. Your task is the chore in
.planning/chores/c2-reserved-pages.md. It is your ENTIRE scope.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the chore file, and
.planning/BACKLOG.md for items targeted at this chore.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-reserved-pages -b chore/reserved-pages main
then cd there.

Report the ACTUAL repo state before starting (branch, working tree, gate result). Any
surprise: stop and ask.

A chore follows the same cycle as an epic, with every owner STOP, and merges untagged.
Run the full gate before each commit; never chain a commit after a failed check. A failing
test is committed on its own before the code that satisfies it. Commit messages carry no
trailer and no link of any kind. Anything else you find goes to .planning/BACKLOG.md, not
into this branch. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
````

## Amendments (approved mid-chore)

STOP 1: APPROVED. Owner message of 2026-12-03: "STOP 1 of chore c2: APPROVED by the owner."
Blueprint and test plan approved as written; decisions D1 to D6 accepted as recommended;
titles "Druhý Keplerov zákon", "Newtonova hora", "Prechody planét"; the other new strings
and the `CLAUDE.md` bullet approved.

- [x] 2026-12-03 A1 (D1) The label-switch policy test skips the slugs of the reserved list. An
      epic that builds a page removes its entry, and the rule then applies to it.
- [x] 2026-12-03 A2 (D2, D4, D5, guard gaps) The backlog retargets the wrapper scripts, the
      release script, registry validation and the width of disabled buttons, and records the
      Slug lines of the SIM-003 and SIM-007 requirement files (the architect corrects them) and
      the gaps of the session-link guard. No requirement file is touched.
- [x] 2026-12-03 A3 (D3) `createPlaybackButtons` is extracted into the shared kit, with no visible
      change to the published pages.
- [x] 2026-12-03 A4 (D6) That the stars are an illustration is said in the accessible name of the
      canvas only.
- [x] 2026-12-03 A5 The nine descriptions use impersonal wording throughout, with no second
      person; the final nine are shown at STOP 2, with what `docs/standards/i18n.md` prescribes
      for the form of address.
- [x] 2026-12-03 A6 The notice sentence is "Túto simuláciu pripravujeme." (replaced by A8)

STOP 2: APPROVED. Owner message of 2026-12-03: "STOP 2 of chore c2: APPROVED by the owner."

- [x] 2026-12-03 A7 The owner confirms rule 6 of `docs/standards/i18n.md` (tykanie for text that
      addresses the learner): the words "To be confirmed by the owner" leave that rule, by owner
      instruction. The nine impersonal descriptions of A5 stay: they address nobody and do not
      break the rule. The implementer's reading of the rule was right; the architect's
      instruction at STOP 1 was based on a wrong premise.
- [x] 2026-12-03 A8 The notice sentence is "Na tejto simulácii ešte pracujeme." The heading stays
      "Pripravujeme".
- [x] 2026-12-03 A9 One-letter prepositions at line ends are not part of this chore; the backlog
      gets an item for a platform-wide rule.

STOP 3: APPROVED. Owner message of 2026-12-03: permission to run
`git push origin ci/reserved-pages` (that branch only, commit 71b8886) "GRANTED by the owner.
The approval to squash merge on green CI stands, including the four commits added after the
audit." CI run 47191290611 passed on 71b8886. The squash commit 46609f0 was made by the
architect, with the tree and message of 71b8886, because the implementer's `git commit` on
`main` was denied by the permission system.

Decisions of the same message:

1. The byte weakness of the confidential-term scan is not part of this chore. The backlog item
   stays, marked as the next tooling chore; the architect writes the contract.
2. The local branch `feature/hohmann-transfer` (never pushed) and the merged local branch
   `ci/hohmann-transfer` are deleted, after showing that their tree is on `main`. Done
   2026-12-03: both had the tree of eae183c; their worktrees no longer existed; nothing remote
   was deleted.

## Status
