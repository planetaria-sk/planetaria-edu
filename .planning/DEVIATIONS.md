# Sanctioned-deviation register

Owner preference may legitimately override an architect ruling or a documented convention.
What separates governed taste from drift is that the override lands here, with rationale,
at decision time.

| Date | Surface / contract | What was overridden | Rationale | Decided by |
|------|--------------------|---------------------|-----------|------------|
| 2026-12-02 | Dates on SIM-001, epic E1.1 | `docs/standards/i18n.md` rule 3: dates formatted with the platform `Intl` facilities | A date must render identically in every browser and every rendered frame; month names come from the locale file (amendment A10). The standard's text is unchanged | Owner, STOP 1 |
| 2026-12-03 | Dates in all simulations, from epic E1.2 on (extends the row above) | `docs/standards/i18n.md` rule 3: dates formatted with the platform `Intl` facilities | The same reason as above: a date must render identically in every browser and every rendered frame, so month names come from the locale file. The override holds for every simulation and is not recorded again per simulation. The standard's text is unchanged | Owner, STOP 3 of E1.2 |
| 2026-12-03 | Pages workflow, hotfix chore c4 | `CLAUDE.md` and `.planning/WORKFLOW.md`: one contract per branch in its own worktree; only small docs-only chores commit directly to `main` | The deploy of the site was failing and the change is one waiting step in one workflow file, committed directly on `main` after a passing gate | Owner, hotfix instruction |
| 2026-12-04 | SIM-003 stage labels, epic E1.4 | The architect's fix f of STOP 2 (A14): the label of the Sun keeps clear of the planet's spoke and of the line of apsides | A label keeps one fixed position relative to the thing it names; it never changes sides or jumps to avoid a label, a line or a body (A26) | Owner |
| 2026-12-04 | SIM-003, epic E1.4 | `.planning/WORKFLOW.md` steps 2 to 4: RED tests are turned green by a `feat:` or `fix:` commit, which does not rewrite them | Two tests that were wrong were corrected inside the `feat:` commit `fb30d55`; the tests of `3ec9f97` were turned green by a commit labelled refactor | Owner, STOP 3 of E1.4 |
| 2026-12-04 | SIM-010, epic E2.7 | `CLAUDE.md`, TDD: every commit after RED is green; the full gate runs before each commit | One documents commit was chained after a gate that had exited 1 (a unit test timing out on a busy machine, corrected afterwards). From then on a commit is never chained after a gate in the same command | Owner, STOP 3 of E2.7 |
| 2026-12-04 | SIM-015, epic E2.8 | `.planning/WORKFLOW.md` step 3: one commit per logical unit | The page is turned green by one `feat:` commit (`7692903`): all the failing tests had been committed together, so no smaller commit could have passed the full gate | Owner, STOP 2 of E2.8 |
| 2026-12-04 | SIM-015, epic E2.8 | `CLAUDE.md`, TDD: every commit after RED is green | Two wrong tests of this epic were corrected in commits of their own (`c870141`: a step pressed a disabled button; `abb47b1`: the clock kept running while a test looked at one moment), so some intermediate commits of the branch were not green | Owner, STOP 3 of E2.8 |
