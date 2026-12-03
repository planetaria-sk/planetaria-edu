# Chore c4: Hotfix - the Pages deploy waits for its artifact

Status: Complete - 4b92696, 2026-12-03

Contract status: APPROVED 2026-12-03 (owner instruction, hotfix directly on `main`)

- Problem: from 22:06 UTC on 2026-12-03 the Pages deploy failed in `actions/deploy-pages`,
  although the same job had just reported the artifact uploaded and finalized.
- Change: `.github/workflows/pages.yml` waits 30 seconds between the upload and the deploy.
- Evidence: five failed attempts (runs 47213734606 and 47214840118, two each; 47215445147,
  one). Four found no artifact, 0.3 to 0.5 s after finalization; the second attempt of
  47214840118 found two and failed on that. Last success before: run 47199409154 on 46609f0.
  With the wait, run 47217874955 on 4b92696 found one artifact and succeeded.
