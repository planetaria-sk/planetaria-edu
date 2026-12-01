# Risk register

> Reviewed at every milestone close. Likelihood / impact: L, M, H.

| # | Risk | L | I | Mitigation |
|---|------|---|---|-----------|
| R1 | Confidential information reaching this public repository | L | H | Commit, message and push guard with an external denylist; push always asks the owner; public-only context for sessions working here |
| R2 | Plausible but wrong physics shipped in a polished simulation | M | H | Tests against cited independent reference values; model documentation; architect review of the validation table |
| R3 | Third-party asset used under a misread licence | M | H | Per-asset registry record with verified licence and date; unknown permission means not used |
| R4 | Quality drift in AI-written code (scope creep, silent deviation) | M | M | Contract as scope, owner-approved test plans, completion audit, squash-merged small branches |
| R5 | Single reviewer bottleneck | H | M | Small contracts, checklists with evidence so reviews are fast, batching where safe |
