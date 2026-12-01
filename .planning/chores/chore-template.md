# Chore: <title>

<!--
Copy to c{N}-<slug>.md (slug matches the branch chore/<slug>). One chore per file. This file
is the ENTIRE contract: anything missing means the implementer asks the owner, never
invents. Same discipline as an epic, lighter ceremony: sections marked OPTIONAL may be
omitted when they do not apply. Chores merge untagged.
This repository is public: the contract contains nothing unfit for publication.
-->

Contract status: PROPOSED

## Scope

<!-- What this chore delivers and what it does NOT include. -->

## Dependencies

<!-- OPTIONAL. -->

## Acceptance criteria

- [ ] ...

## Test plan outline

<!-- OPTIONAL for chores with no executable surface (pure docs or config). -->

## Kickoff prompt (paste into a fresh IMPLEMENTER session)

````
You are the IMPLEMENTER session for Planetaria Edu. Your task is the chore in
.planning/chores/{chore-file}.md. It is your ENTIRE scope.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the chore file, and
.planning/BACKLOG.md for items targeted at this chore.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-{slug} -b chore/{slug} main
then cd there.

Report the ACTUAL repo state before starting (branch, working tree, gate result). Any
surprise: stop and ask.

A chore follows the same cycle as an epic, with every owner STOP, and merges untagged.
Anything else you find goes to .planning/BACKLOG.md, not into this branch. This
repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
````

## Amendments (approved mid-chore)

<!--
- [ ] YYYY-MM-DD <instruction> (source: <owner message summary>)
-->

## Status

<!-- Filled at merge: Status: Complete - <commit>, <date> -->
