# Sanctioned-deviation register

Owner preference may legitimately override an architect ruling or a documented convention.
What separates governed taste from drift is that the override lands here, with rationale,
at decision time.

| Date | Surface / contract | What was overridden | Rationale | Decided by |
|------|--------------------|---------------------|-----------|------------|
| 2026-12-02 | Dates on SIM-001, epic E1.1 | `docs/standards/i18n.md` rule 3: dates formatted with the platform `Intl` facilities | A date must render identically in every browser and every rendered frame; month names come from the locale file (amendment A10). The standard's text is unchanged | Owner, STOP 1 |
| 2026-12-03 | Dates in all simulations, from epic E1.2 on (extends the row above) | `docs/standards/i18n.md` rule 3: dates formatted with the platform `Intl` facilities | The same reason as above: a date must render identically in every browser and every rendered frame, so month names come from the locale file. The override holds for every simulation and is not recorded again per simulation. The standard's text is unchanged | Owner, STOP 3 of E1.2 |
| 2026-12-03 | Pages workflow, hotfix chore c4 | `CLAUDE.md` and `.planning/WORKFLOW.md`: one contract per branch in its own worktree; only small docs-only chores commit directly to `main` | The deploy of the site was failing and the change is one waiting step in one workflow file, committed directly on `main` after a passing gate | Owner, hotfix instruction |
