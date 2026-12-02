# Changelog

All notable changes to this project are documented here. Format: Keep a Changelog.
Versioning: Semantic Versioning.

## [Unreleased]

### Added

- Repository conventions, engineering rules, standards (scientific, visual, localisation,
  assets), planning structure, licences and the commit guard.
- Development tooling (Vitest, Playwright, ESLint, Prettier, TypeScript check-only), the
  full gate (`bash scripts/test-all.sh`) and a CI workflow that runs it on push and pull request.
- Shared core: simulation clock, seeded generator (mulberry32), single number and unit
  formatter (decimal point, U+202F thousands separator, U+2212 minus).
- Localisation loader and the first Slovak locale file (draft wording).
- Shared interface kit: playback controls, numeric panel, labelled slider, base stylesheet
  with design tokens, animation-frame driver with a stated dt cap.
- Seeded star field generator and a device-pixel-ratio canvas fit.
- Interface kit showcase page under `tests/showcase/` (a test fixture, not published).
