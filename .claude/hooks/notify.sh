#!/usr/bin/env bash
# notify.sh - desktop + optional mobile push when a session finishes a turn or
# needs approval. Wired in .claude/settings.json under "hooks":
#   Stop                        → "<session> - finished, waiting for you"
#   Notification (permission_prompt) → "<session> - needs approval"
#
# Fire-and-forget: always exits 0; never blocks the session.
#
# Desktop (macOS): osascript. Grant notification permission once - test with:
#   osascript -e 'display notification "test"'
# Mobile push (optional): export CLAUDE_NTFY_TOPIC in your shell profile (NOT
# committed - the topic name is effectively a password; pick a long random one).
# Server override via CLAUDE_NTFY_SERVER (default https://ntfy.sh).
# Subscribe to the same topic in the ntfy Android/iOS app.

set -u
INPUT="$(cat 2>/dev/null || true)"

field() {
  if command -v jq >/dev/null 2>&1; then
    printf '%s' "$INPUT" | jq -r --arg k "$1" '.[$k] // empty' 2>/dev/null
  else
    printf '%s' "$INPUT" | sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -1
  fi
}

EVENT="$(field hook_event_name)"
NTYPE="$(field notification_type)"
MSG="$(field message)"

# Which session fired? Resolution order:
#   1. CLAUDE_SESSION_NAME - explicit override; needed in plain terminal tabs, where
#      all sessions would otherwise collapse to the project directory name
#   2. tmux session name (e.g. krok-arch / krok-code / krok-blueprint)
#   3. project directory name
SESSION="${CLAUDE_SESSION_NAME:-}"
if [ -z "$SESSION" ] && [ -n "${TMUX:-}" ] && command -v tmux >/dev/null 2>&1; then
  SESSION="$(tmux display-message -p '#S' 2>/dev/null || true)"
fi
[ -n "$SESSION" ] || SESSION="$(basename "${CLAUDE_PROJECT_DIR:-$PWD}")"

case "$EVENT" in
  Stop)
    TITLE="$SESSION - finished, waiting for you"
    BODY="${MSG:-Turn complete.}"
    ;;
  Notification)
    case "$NTYPE" in
      permission_prompt) TITLE="$SESSION - needs approval" ;;
      idle_prompt)       TITLE="$SESSION - waiting for input" ;;
      *)                 TITLE="$SESSION - attention" ;;
    esac
    BODY="${MSG:-Claude Code needs your attention.}"
    ;;
  *)
    TITLE="$SESSION - Claude Code"
    BODY="${MSG:-}"
    ;;
esac

# Desktop notification (macOS).
if command -v osascript >/dev/null 2>&1; then
  osascript -e "display notification \"${BODY//\"/\\\"}\" with title \"${TITLE//\"/\\\"}\"" \
    >/dev/null 2>&1 || true
fi

# Optional mobile push via ntfy - only when CLAUDE_NTFY_TOPIC is set.
if [ -n "${CLAUDE_NTFY_TOPIC:-}" ] && command -v curl >/dev/null 2>&1; then
  curl -fsS -m 5 \
    -H "Title: $TITLE" \
    -d "$BODY" \
    "${CLAUDE_NTFY_SERVER:-https://ntfy.sh}/${CLAUDE_NTFY_TOPIC}" \
    >/dev/null 2>&1 || true
fi

exit 0
