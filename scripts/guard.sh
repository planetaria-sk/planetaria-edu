#!/usr/bin/env bash
# guard.sh - repository safety guard, called by the git hooks in scripts/hooks/.
#
#   guard.sh staged                 pre-commit: staged paths, staged content, file sizes
#   guard.sh message <file>         commit-msg: the commit message
#   guard.sh push <remote> <url>    pre-push: every commit about to be pushed (ref lines on stdin)
#
# Behaviour depends on the tracked .repo-visibility file (public | private):
#   public  - blocks any term from the organisation denylist (kept OUTSIDE this repository)
#             in paths, content, commit messages and pushed history; 2 MB file limit.
#   private - blocks a push unless the remote is verified private on GitHub; 10 MB file limit.
#
# In every repository kind it also refuses a link to an AI session in a commit message or in an
# added line of a push (owner rule).
#
# The guard fails closed: if it cannot check, it blocks. It is a safety net, not a
# substitute for review. Enable it once per clone with: bash scripts/setup-hooks.sh

set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
VIS_FILE="$ROOT/.repo-visibility"

fail() {
  printf 'guard: BLOCKED - %s\n' "$*" >&2
  exit 1
}

[ -f "$VIS_FILE" ] || fail "missing .repo-visibility at the repository root"
VISIBILITY="$(tr -d '[:space:]' < "$VIS_FILE")"

case "$VISIBILITY" in
  public)  MAX_BYTES="${PLANETARIA_MAX_FILE_BYTES:-2097152}" ;;
  private) MAX_BYTES="${PLANETARIA_MAX_FILE_BYTES:-10485760}" ;;
  *)       fail ".repo-visibility must contain 'public' or 'private', found '$VISIBILITY'" ;;
esac

PATTERNS=""

load_denylist() {
  [ "$VISIBILITY" = "public" ] || return 0
  local common org list
  # The common git dir is the same for the primary checkout and for every worktree.
  common="$(cd "$(git rev-parse --git-common-dir)" && pwd)"
  org="$(dirname "$(dirname "$common")")"
  list="${PLANETARIA_DENYLIST:-$org/guard/public-denylist.txt}"
  [ -f "$list" ] || fail "denylist not found at $list (set PLANETARIA_DENYLIST or restore the organisation checkout)"
  PATTERNS="$(mktemp)"
  trap 'rm -f "$PATTERNS"' EXIT
  grep -v -E '^[[:space:]]*(#|$)' "$list" > "$PATTERNS" || true
  [ -s "$PATTERNS" ] || fail "denylist at $list has no patterns"
}

# scan <label>: reads content on stdin, blocks when a denylist pattern matches.
scan() {
  if [ "$VISIBILITY" != "public" ]; then
    cat > /dev/null
    return 0
  fi
  local hits
  hits="$(grep -a -i -n -E -f "$PATTERNS" | head -20 || true)"
  if [ -n "$hits" ]; then
    printf 'guard: BLOCKED - confidential term found in %s:\n%s\n' "$1" "$hits" >&2
    return 1
  fi
  return 0
}

# A link to an AI session never enters the history. The bracket keeps this file free of the very
# text it rejects.
SESSION_LINK='claude[.]ai/'

# refuse_session_link <label>: reads text on stdin, blocks when it holds a session link.
refuse_session_link() {
  local count
  # grep -c reads all of its input and prints 0 when nothing matches. Anything else, also no
  # answer at all, blocks. The C locale reads bytes: in a UTF-8 locale a byte of a legacy
  # encoding can hide the rest of its line.
  count="$(LC_ALL=C grep -a -c -i -E "$SESSION_LINK" || true)"
  [ "$count" = "0" ] && return 0
  printf 'guard: BLOCKED - session link found in %s\n' "$1" >&2
  return 1
}

check_staged_sizes() {
  local path size
  while IFS= read -r -d '' path; do
    size="$(git cat-file -s ":$path")"
    if [ "$size" -gt "$MAX_BYTES" ]; then
      fail "$path is $size bytes (limit $MAX_BYTES). Large media belongs in the vault, not in git."
    fi
  done < <(git diff --cached --name-only --diff-filter=ACMR -z)
}

verify_private_remote() {
  local url="$1" slug vis
  slug="$(printf '%s' "$url" | sed -E 's#^(git@github\.com:|ssh://git@github\.com/|https://github\.com/)##; s#\.git$##')"
  command -v gh > /dev/null 2>&1 || fail "gh CLI not available, cannot verify that $slug is private"
  vis="$(gh api "repos/$slug" --jq .visibility 2> /dev/null)" || fail "could not verify the visibility of $slug"
  [ "$vis" = "private" ] || fail "remote $slug is '$vis', expected private. Nothing was pushed."
}

MODE="${1:-}"
case "$MODE" in
  staged)
    load_denylist
    check_staged_sizes
    git diff --cached --name-only --diff-filter=ACMR | scan "staged file paths" || exit 1
    git diff --cached -U0 --no-color --diff-filter=ACMR | { grep -a '^+' || true; } | scan "staged content" || exit 1
    ;;
  message)
    [ -n "${2:-}" ] && [ -f "$2" ] || fail "usage: guard.sh message <file>"
    refuse_session_link "the commit message" < "$2" || exit 1
    load_denylist
    scan "the commit message" < "$2" || exit 1
    ;;
  push)
    REMOTE="${2:-origin}"
    URL="${3:-}"
    if [ "$VISIBILITY" = "private" ]; then
      [ -n "$URL" ] || fail "pre-push did not receive the remote URL"
      verify_private_remote "$URL"
    fi
    load_denylist
    while read -r lref lsha rref rsha; do
      [ -n "${lsha:-}" ] || continue
      if printf '%s' "$lsha" | grep -q -E '^0+$'; then
        continue # branch deletion, nothing to scan
      fi
      if printf '%s' "$rsha" | grep -q -E '^0+$'; then
        range=("$lsha" --not --remotes="$REMOTE")
      else
        range=("$rsha..$lsha")
      fi
      git rev-list "${range[@]}" > /dev/null 2>&1 || fail "cannot read the commits being pushed ($lref)"
      git log --no-color --format='%B' "${range[@]}" |
        refuse_session_link "a commit message being pushed to $REMOTE ($lref)" || exit 1
      # --text reads binary files too, --root shows what a first commit adds, and a merge is
      # compared with its first parent.
      git log -p --root --no-color --no-ext-diff --no-textconv --text --diff-merges=first-parent --format= "${range[@]}" |
        { LC_ALL=C grep -a '^+' || true; } |
        refuse_session_link "a line added by the commits being pushed to $REMOTE ($lref)" || exit 1
      git log -p --no-color --format='commit %H%n%B' "${range[@]}" |
        scan "commits being pushed to $REMOTE ($lref)" || exit 1
    done
    ;;
  *)
    fail "usage: guard.sh staged | message <file> | push <remote> <url>"
    ;;
esac

exit 0
