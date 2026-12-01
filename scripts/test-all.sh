#!/usr/bin/env bash
# test-all.sh - runs exactly the gate list in scripts/gates.sh, in order. CI runs the same file.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
# shellcheck source=scripts/gates.sh
source scripts/gates.sh
if [ "${#GATES[@]}" -eq 0 ]; then
  echo "test-all: scripts/gates.sh is unfilled - refusing to report green" >&2
  exit 1
fi
for gate in "${GATES[@]}"; do
  echo "==> $gate"
  bash -c "$gate"
done
echo "test-all: all gates passed"
