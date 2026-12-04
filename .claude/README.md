# .claude/ - harness configuration

## settings.json - the permissions model

Broad **allow** for the harmless recurring operations of the workflow, explicit **deny**
for destructive or irreversible actions, and everything unmatched falls through to a normal
permission prompt. That prompt is the manual audit stop, so `defaultMode` stays `default`.
Precedence is deny, then ask, then allow; a deny at any scope wins.

- **Ask tier** - operations a session legitimately runs but only with the owner's approval
  in place: `git push`, `git merge`, `git tag`, branch and worktree removal, and the `gh`
  command groups listed there. The read-only CI status commands `gh run watch`,
  `gh run view` and `gh run list` are allowed; a `gh` command on no list still prompts.
- **Deny tier** - never-do operations: force-push, history rewriting, hard reset, discard
  forms of checkout and restore, `rm -rf`, bypassing or reconfiguring the commit guard
  (`--no-verify`, `core.hooksPath`), changing or deleting the repository on GitHub.

A session that hits a denial reports the exact command to the owner. It never retries and
never works around it.

Stack-specific allow rules (test runner, linters) are added by the tooling chore that
follows the stack decision.

Bash rules are a usability layer, not a security boundary: argument matching is fragile.

`settings.local.json` is gitignored and holds per-machine rules.

## hooks/notify.sh

Desktop notification (macOS) when a session finishes a turn or needs approval, with
optional mobile push through ntfy when `CLAUDE_NTFY_TOPIC` is set in the environment. The
title names the session: `CLAUDE_SESSION_NAME`, else the tmux session name, else the
directory name. Fire-and-forget; it can never block a session.
