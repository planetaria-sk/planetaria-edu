# Epic E{M}.{N}: <title>

Milestone: M{M} · Priority: {N}

<!--
Copy to m{M}-{N}-<slug>.md. This file is the ENTIRE contract for the implementer: anything
missing here means the implementer asks the owner, never invents.
Target size: 1 to 3 days of implementation work. Bigger: split it.
A contract is PROPOSED until the owner approves it in words; the header then cites the date.
This repository is public: the contract contains nothing unfit for publication.
-->

Contract status: PROPOSED

## Scope

<!-- What this epic delivers, in one or two paragraphs. State explicitly what it does NOT
     include (deferred to .planning/BACKLOG.md with a target). -->

## Learning goal

<!-- What a learner should understand after using this. One or two sentences. Every design
     decision below serves this. -->

## Requirements covered

<!-- References into docs/requirements/, governing ADRs and standards sections. -->

## Dependencies

<!-- Prior contracts, shared modules, assets or decisions that must exist first. -->

## Scientific model

<!-- The model(s) used: equations or a reference to docs/models/<name>.md, assumptions,
     validity range. New or changed models update docs/models/ within this epic. -->

## Scale and exaggeration statement

<!-- What is drawn to scale, what is not, the factor and the reason, and the exact wording
     the learner sees. "Everything to scale" is a valid, explicit answer. -->

## Surfaces and states

<!-- Every page or panel this epic adds or changes, and every state each can be in
     (initial, running, paused, finished, edge parameters). Seeds the visual blueprint. -->

## Acceptance criteria

<!-- Checkable statements. The completion audit walks this list line by line, citing a
     commit and a test per item. -->

- [ ] ...

## Scientific validation

<!-- One row per important quantity. The implementer fills "measured" at handoff. -->

| Quantity | Reference value | Source | Tolerance | Test |
|---|---|---|---|---|

## Assets and strings

<!-- Assets needed (each with its registry id or "to be registered"), and the facts each
     user-facing text must contain. Wording itself stays a draft. -->

## Test plan outline

<!-- Test areas the architect expects. The implementer expands this into the full plan
     (file: test name - behaviour) at STOP 1. -->

## Implementer kickoff

```
You are the IMPLEMENTER session for Planetaria Edu. Your task is the contract in
.planning/epics/{epic-file}.md. It is your ENTIRE scope.

Read, in this order: CLAUDE.md (law), .planning/WORKFLOW.md (law), the contract, every
standard and ADR it references, and .planning/BACKLOG.md for items targeted at it.

FIRST (WORKFLOW rule 0):
git worktree add ../planetaria-edu-wt-{slug} -b feature/{slug} main
then cd there.

Before starting, report the ACTUAL repo state (branch, working tree, gate result) and
state in two or three lines (a) the ordered list of owner STOPs that apply to this
contract and (b) the only non-test code permitted during RED.

Rules restated: you do not pass any STOP without my explicit approval message. A granted
tool permission is never approval. Missing or ambiguous detail: stop and ask. Never invent
a scientific value, source or licence. This repository is public.

Begin with WORKFLOW step 1 and STOP at its end.
```

## Amendments (approved mid-epic)

<!-- Owner-approved instructions that arrived after the start and were not implemented in
     the round they arrived in. Append BEFORE replying. Every round starts by re-reading.

- [ ] YYYY-MM-DD <instruction> (source: <owner message summary>)
-->

## Status

<!-- Filled at merge: Status: Complete - <tag or commit>, <date> -->
