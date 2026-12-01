#!/usr/bin/env bash
# setup-hooks.sh - enable the repository guard hooks for this clone (run once per clone).
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
git config core.hooksPath scripts/hooks
echo "hooks enabled: core.hooksPath = $(git config core.hooksPath)"
