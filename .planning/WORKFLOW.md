# Implementation Workflow

> How every epic and chore is driven. The implementer follows `CLAUDE.md` (law) and this
> file. The contract file is the entire scope. The owner approves every STOP in words.

## Seats

| Seat | Does | Never does |
|---|---|---|
| Owner | Approves every STOP, relays prompts between sessions, reviews in the browser | - |
| Architect | Contracts, reviews, ADR drafts, planning documents, relay prompts fenced in `---` | Product code, self-approval |
| Implementer | Everything in this file: tests, code, gates, commits, handoff | Exceeding the contract, self-approving a STOP |

## Per-contract cycle

### 0. One checkout per code session

Code sessions do not work in the primary checkout. First commands of every contract:

```
git worktree add ../planetaria-edu-wt-<slug> -b <type>/<slug> main
cp .claude/settings.local.json ../planetaria-edu-wt-<slug>/.claude/   # if the file exists
cd ../planetaria-edu-wt-<slug>
```

The primary checkout stays on `main` for the architect's planning commits. Never two
sessions in one worktree. (Wrapper scripts replace these raw commands in a later chore.)

### 1. Start and plan - STOP 1

Read the contract, the standards and ADRs it references, and `.planning/BACKLOG.md` for
items targeted at it. Verify the actual repo state and report it.

- **Visual blueprint first for UI surfaces.** If the contract adds or reshapes a visible
  surface, the first deliverable is a blueprint presented in the conversation: every panel
  and control in order, each with its content and data source; the layout per breakpoint;
  what is to scale and what is exaggerated, by how much and why; every state (initial,
  running, paused, finished, edge parameters). The test plan is derived from the approved
  blueprint. Geometry is approved on paper before any test pins it.
- **Complete test plan.** Grouped by test file, one line per test:
  `file: test name - plain-language behaviour`. It includes a **scientific validation
  table**: quantity, reference value, source, tolerance, test that checks it.

Show the plan and STOP. Do not write tests yet.

### 2. RED

Write the test files first, run them, watch them fail on assertions. The only non-test
code allowed is the smallest empty scaffold that turns a loading error into an assertion
failure. Commit: `test: add failing tests for <what>`.

### 3. GREEN - STOP 2 for UI surfaces

Minimum code to pass, one test file at a time, one commit per logical unit.

**Screenshot checkpoint.** When a new or changed surface first renders, capture it and STOP
for the owner's direction check before polishing:

- Captures come from a committed, on-demand capture test, never from a temporary script.
  Files persist in the gitignored `tests/browser/screenshots/` until the contract merges.
- Names carry a two-digit order prefix so they sort in the order a learner meets the
  states: `01-<contract>-<state>-<width>.png`. Desktop (1440 px wide) and phone (390 px wide), two of the supported viewports.
- The self-review is a per-element checklist against the blueprint (content, order,
  placement, scale statement), each line marked pass or fail. "Looks right" is not a review.
- Any claim that files exist includes the pasted directory listing, taken after all cleanup.

### 4. REFACTOR

Clarity and project patterns; tests stay green. Commit: `refactor: <what>`.

### 5. Verify, audit and handoff - STOP 3

1. Run the full gate (`bash scripts/test-all.sh`). Add the CHANGELOG entry.
2. **Completion audit**: every acceptance criterion and every amendment, quoted, with the
   commit and test that prove it, marked done, partial or missing. Run it inline or in a
   FRESH read-only agent given only the contract, the branch name and the checklist. Never
   delegate it to an agent that inherits this conversation. The list reaches the owner
   as-is, gaps included.
3. **Review handoff**, every command executed by you with real output shown, never
   authored from expectation:
   - the local URL of every page added or changed, and the exact commands to serve the
     site, including a run from a subpath;
   - the scientific validation table with the measured values;
   - the screenshot paths, with a fresh listing;
   - browser console output for each page (it must be clean);
   - every new or changed user-facing string, in all locales, for the owner's read-through;
   - every asset added, with its registry record;
   - `git status --short`, which must be empty.

Stop and wait for the review. The architect verifies claims against the contract; the
owner checks direction and copy. The three layers are not interchangeable.

### 6. Merge and release

Only after the owner's approval message:

```
cd <primary checkout> && git status --short && git branch --show-current   # clean, main
git merge --squash <type>/<slug> && git commit -m "<type>: <description>"
git worktree remove ../planetaria-edu-wt-<slug>
```

Then add `Status: Complete - <tag or commit>, <date>` under the contract's title. A
contract without a Status line is not done. Pushing and tagging ask the owner first.

## Standing rules

- **STOP gates are conversational.** The deliverable is presented in the conversation and
  the session waits for an explicit approval message. A granted tool permission is never
  approval of content. An answer to one question approves that decision only. An `APPROVED`
  label must cite the owner's approving reply and date; self-labelling is a violation.
- **Contract is the scope.** Missing detail: ask the owner. Never invent.
- **Amendments.** An owner-approved instruction not implemented in the current round is
  appended to the contract's Amendments checklist before replying. Every round starts by
  re-reading it. Nothing merges with an unchecked item unless marked
  `deferred -> <target>` with owner sign-off.
- **Deferrals** go to `.planning/BACKLOG.md` at decision time: what, why, target.
- **Owner overrides** of an architect ruling or a documented convention are legitimate and
  are recorded in `.planning/DEVIATIONS.md` with the rationale, at decision time.
- **Interruptions never waive a step.** Re-read this file, verify the repo state, state
  the phase.
- **Owner actions** that only the owner can perform are written on their own line between
  warning signs: `⚠️ <action> ⚠️`. An owner action buried in prose is treated as not
  communicated.
- **Never retry into a denial.** If a command is blocked by permissions, report the exact
  command to the owner. No workaround.
- **Scratch output never goes in the repo.** Use the session scratch directory.
- **Copy is never final inside a contract.** Contracts bind the facts a text must contain;
  wording in every language stays a draft until the owner's dedicated copy pass.
- **Science changes are decisions.** A change to a model, constant, assumption or scale
  convention is never a silent refactor: it is stated in the handoff and, when it changes a
  documented model, recorded in `docs/models/`.
