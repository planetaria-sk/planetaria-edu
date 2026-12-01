# Backlog

> Deferrals recorded at decision time: what, why, target. Every new epic or chore begins by
> checking this file for items assigned to it.

## Deferred work

- **Branch and worktree wrapper scripts (2026-12-01)** - WORKFLOW currently uses raw git
  commands for worktree start and squash finish. Replace with guarded scripts. Target:
  first tooling chore after the stack ADR.
- **Gate, CI and release tooling (2026-12-01)** - fill `scripts/gates.sh`, mirror it in CI,
  add the release script. Target: first tooling chore after the stack ADR.
- **Registry validation (2026-12-01)** - a check that every file under `site/assets/` has a
  valid registry record, wired into the gate. Target: first tooling chore.
