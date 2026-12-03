# Milestones

> Each milestone is a publishable increment. Epics live in `.planning/epics/`.

## M0: Foundations

Goal: repository conventions, standards, licences and deployment pipeline in place; stack
decided by ADR; gate and tooling filled.

Status: complete 2026-12-02 (standards and requirements accepted, stack fixed by ADR-0002,
gate, CI and shared core delivered by chore c1).

## M1: First simulations

Goal: the seven simulations of `docs/requirements/simulations/` (SIM-001 to SIM-007)
rebuilt on the platform architecture, validated and published. Epics follow the stack ADR.

Epics: E1.1 Earth - Mars communication (SIM-001), `epics/m1-1-earth-mars-communication.md`,
complete 2026-12-03 (v0.0.1). E1.2 Transfer to Mars and launch windows (SIM-002),
`epics/m1-2-hohmann-transfer.md`,
complete 2026-12-03 (v0.0.2).

Chore c2, `chores/c2-reserved-pages.md`, complete 2026-12-03 (46609f0, untagged): SIM-003 to
SIM-007 and M2 items 1 to 4 have their permanent addresses and a page in preparation; the git
hooks refuse links to AI sessions.

## M2: Next simulations

Goal: the owner's selection from the later candidates of `docs/requirements/platform.md`
(PL-8.2), chosen 2026-12-02. Requirement files are written when M1 is under way.

1. Gravitational lens with light paths (shares its light-path model with SIM-006).
2. Geocentric and heliocentric models, with the retrograde loop of Mars.
3. Jupiter's moons night by night, beside Galileo's published sketches.
4. Galaxy rotation curves, with the dark halo switched on and off.
5. Leavitt's stars: plotting period against brightness, as a mode of SIM-007.
6. Angular size in the distant universe (to be tried; kept only if it teaches clearly).
