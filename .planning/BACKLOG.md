# Backlog

> Deferrals recorded at decision time: what, why, target. Every new epic or chore begins by
> checking this file for items assigned to it.

## Deferred work

- **Branch and worktree wrapper scripts (2026-12-01)** - WORKFLOW currently uses raw git
  commands for worktree start and squash finish. Replace with guarded scripts. Target:
  chore c2 (c1 is kept to the gate and the shared core).
- **Release script (2026-12-01)** - tagging with a gate preflight. The gate and CI
  themselves are in chore c1. Target: chore c2.
- **Registry validation (2026-12-01)** - a check that every file under `site/assets/` has a
  valid registry record, wired into the gate. Target: chore c2.
- **Typeface (2026-12-01)** - c1 uses the system font stack. Choosing and self-hosting a
  typeface is an owner design decision. Target: before the first simulation is published.
- **Tooling hardening candidates (2026-12-02)** - found by the c1 completion audit. Target:
  the next tooling chore.
  - (a) A lint rule that catches `new Date()` and aliasing of `Math.random`, `Date.now` and
    `performance.now` (for example via `no-restricted-globals` or equivalent). The current rule
    only catches direct property access; a text-scan test covers `new Date()`.
  - (b) A test asserting that the manual preview ports (4173, 4174) and the browser-test ports
    (4373, 4374) differ.
  - (c) A test that the frame driver is the only module touching frame timestamps.
  - (d) A browser test of the formatter under a non-default browser locale.

## Future topics (not scheduled)

Candidate subjects for later simulations, animations and articles, recorded 2026-12-01.
Shared physics models they would build on: celestial mechanics, light propagation and
lensing, photometry.

- Astronomical image analysis; citizen science (Galaxy Zoo); archival discoveries.
- Motion and expansion seen over time; gravitational lensing; angular size.
- Exoplanet detection and light curves; the point spread function.
- Solar magnetism; rover navigation and autonomy.
- Microgravity; the speed of light and communication delays; space medicine.
- Historical models of the universe; spectroscopy; women in astronomy.
- The distance ladder; the expanding universe; dark matter; space observatories.
- Geocentric and heliocentric models; galaxy rotation curves.
