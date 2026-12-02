#!/usr/bin/env bash
# gates.sh - the machine-readable Verify gate. The authoritative list is the
# "Verify (Full Gate)" section of CLAUDE.md; keep both, and the "# gate:" header of
# .github/workflows/ci.yml, identical in the same commit (tests/unit/policy/gate-sync.test.js
# checks it). Run with: bash scripts/test-all.sh
GATES=(
  "npx prettier --check ."
  "npx eslint ."
  "npx tsc --noEmit -p tsconfig.json"
  "npx vitest run --coverage"
  "npx playwright test"
)
