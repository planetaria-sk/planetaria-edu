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
- **Typeface (2026-12-01, retargeted 2026-12-02)** - c1 uses the system font stack, and so
  does the first simulation (E1.1, owner decision). Choosing and self-hosting a typeface is
  an owner design decision, no longer tied to the first publication. Target: not scheduled.
- **Video frame export (2026-12-02)** - E1.1 proves that any frame can be reproduced; the
  export tool is not part of it. Target: a later chore.
- **English locale (2026-12-02)** - E1.1 is Slovak only, with no hard-coded string. Target:
  not scheduled.
- **Other planets, spacecraft trajectories and relay satellites for SIM-001 (2026-12-02)** -
  outside E1.1. Target: not scheduled.
- **Site icon (2026-12-02)** - E1.1 pages carry an empty inline favicon so that no request
  fails. A real icon is an asset and needs a record in `assets/registry/`. Target: not
  scheduled.
- **SIM-001 test gaps (2026-12-03)** - minor gaps from the second audit of E1.1; the page
  behaves correctly today. Target: the next chore or epic that touches SIM-001.
  - (a) No test fails if the hidden copy that reserves the room of the orbital time-scale line
    becomes visible or is read by a screen reader.
  - (b) The browser test of the orbital speed cannot tell a frame driver that uses timestamps
    from one with a fixed step of 1/60 s, because the test browser runs at 60 Hz.
  - (c) The 2 s hold of "reply received" is not tested at 20 days per second.
- **Communication delay over the journey, SIM-002.10 (2026-12-03)** - the optional graph is not
  part of E1.2. Target: not scheduled.
- **Planetary orbits and burns in SIM-002 (2026-12-03)** - parking orbits, planetary gravity,
  departure and capture burns. Target: not scheduled.
- **Other transfers (2026-12-03)** - return flights, other planets, gravity assists and faster
  high-energy crewed trajectories. Target: not scheduled.
- **Shared simulation layout (2026-12-03)** - the page styles of SIM-001 and SIM-002 repeat each
  other; moving them into the kit would touch SIM-001, outside E1.2. Target: the next chore or
  epic that touches SIM-001.
- **Tooling hardening candidates (2026-12-02)** - found by the c1 completion audit. Target:
  the next tooling chore.
  - (a) A lint rule that catches `new Date()` and aliasing of `Math.random`, `Date.now` and
    `performance.now` (for example via `no-restricted-globals` or equivalent). The current rule
    only catches direct property access; a text-scan test covers `new Date()`.
  - (b) A test asserting that the manual preview ports (4173, 4174) and the browser-test ports
    (4373, 4374) differ.
  - (c) A test that the frame driver is the only module touching frame timestamps.
  - (d) A browser test of the formatter under a non-default browser locale.
- **Disabled buttons are 2 px wider (2026-12-03)** - the kit gives a disabled button a 1 px
  border that an enabled one has not, so the reduced-motion step button changes width when it
  is enabled. Nothing else moves. Target: the next chore or epic that touches the kit.

- **Reject session links in the git hooks (2026-12-03)** - the commit-msg and pre-push hooks
  should refuse a link to a session of an AI service (owner rule, A24 of E1.2). Approved in
  principle by the architect. Target: a chore after E1.2, contract to follow.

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
