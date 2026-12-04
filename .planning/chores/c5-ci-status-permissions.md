# Chore c5: Read-only CI status commands run without a prompt

Status: Complete - f7bdabe, 2026-12-04

Contract status: APPROVED 2026-12-04 (owner, in the kickoff message: "The owner approves it
as written")

## Scope

A session that watches a CI run is stopped by a permission prompt every time, because
`.claude/settings.json` asks for every `gh` command. Reading the status of a run changes
nothing. This chore lets the three read-only status commands run without a prompt and keeps
every other `gh` command behind one.

In `.claude/settings.json`:

1. **Allow**, added: `Bash(gh run watch *)`, `Bash(gh run view *)`, `Bash(gh run list*)`.
2. **Ask**: the broad `Bash(gh *)` is replaced by one rule per other command group, so that
   everything else under `gh` still asks. An ask rule beats an allow rule, so the broad
   rule cannot stay beside the three allows. The groups: `gh run rerun`, `gh run cancel`,
   `gh run delete`, `gh run download`, `gh workflow`, `gh api`, `gh pr`, `gh issue`,
   `gh release`, `gh repo`, `gh secret`, `gh variable`, `gh auth`, `gh config`, `gh cache`,
   `gh gist`, `gh label`, `gh ruleset`, `gh project`, `gh search`, `gh browse`,
   `gh extension`, `gh alias`, `gh codespace`, `gh org`, `gh ssh-key`, `gh gpg-key`,
   `gh attestation`, `gh status`. Each as `Bash(gh <group>*)`.
3. **Deny**: unchanged.
4. `defaultMode` stays `default`, so a `gh` command on neither list still prompts.

Also: `.claude/README.md` describes the ask tier as "any `gh` call"; correct that sentence.
`tests/unit/policy/gate-sync.test.js` pins the permission lists; update it so that it
proves the new state: the three allows are present, no ask rule matches them, the broad
`gh *` ask is gone, every group listed above asks, and the deny list is unchanged.

NOT included: any other permission change; hooks; anything outside those three files.

## Acceptance criteria

- [ ] The three status commands are allowed and no ask or deny rule matches them.
- [ ] Every other `gh` command group listed above is in the ask tier; deny is unchanged.
- [ ] The policy test proves all of the above and fails if the broad ask returns or an
      allow for a changing `gh` command is added.
- [ ] `.claude/README.md` agrees with the settings.
- [ ] Full gate green on every commit except RED; CI green on one squashed commit.

## STOPs

No blueprint or screenshot checkpoint: the scope above is the blueprint. One STOP, the
handoff, with the diff of the three files. A completion audit is not required for this
chore.

## Kickoff prompt

```
You are the IMPLEMENTER session for Planetaria Edu. Your task is the chore in
.planning/chores/c5-ci-status-permissions.md. It is your ENTIRE scope. The owner approves
it as written; your first commit marks it approved.

Read CLAUDE.md, .planning/WORKFLOW.md and the chore file. Work in a worktree:
git worktree add ../planetaria-edu-wt-ci-status-permissions -b chore/ci-status-permissions main

Test first: change the policy test, commit it failing on its own, then the settings and
the README. Full gate before each commit. STOP at the handoff with the diff. Then, on the
owner's word: one squashed commit on ci/ci-status-permissions (list first every commit the
push would make public), CI, squash merge untagged. Do not push main. Commit messages carry
no trailer and no link of any kind. This repository is public.
```

## Amendments (approved mid-chore)

## Status
