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
- SIM-001, Earth-Mars communication: Earth and Mars on elliptical orbits from JPL mean
  elements, a radio signal and its reply with real light times, nearest and farthest dates,
  blocking and disruption near the Sun with a switch to ignore them, a stepped mode for
  reduced motion, and frame-by-frame reproducibility. The orbital time scale can be set to
  1, 2, 5, 10, 20 or 50 days per second and is always stated. Slovak only (draft wording).
- First scientific models (`site/lib/physics/`) with their documentation in `docs/models/`.
- Shared kit: clock start time and movable end, text rows in the numeric panel, scrub label,
  step, formatter and seek handler in the playback controls, slider readout formatter, and a
  Slovak date composed from the locale file.

### Changed

- The placeholder front page is now a Slovak landing page that links to the first simulation.
