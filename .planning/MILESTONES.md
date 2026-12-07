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
complete 2026-12-03 (v0.0.2). E1.3 Supernova Refsdal (SIM-006) as a labelled illustration,
`epics/m1-3-supernova-refsdal.md`, complete 2026-12-04 (v0.0.3); a computed version that takes
over its address is planned and not scheduled. E1.4 Kepler's second law (SIM-003),
`epics/m1-4-kepler-second-law.md`, complete 2026-12-04 (v0.0.4). E1.5 Newton's cannon (SIM-004),
`epics/m1-5-newton-cannon.md`, complete 2026-12-05 (v0.0.12). E1.6 Planetary transits (SIM-005),
`epics/m1-6-planetary-transits.md`, complete 2026-12-05 (v0.0.15). E1.7 Cepheids and distance
(SIM-007), `epics/m1-7-cepheids-and-distance.md`, complete 2026-12-05 (v0.0.16).

Chore c2, `chores/c2-reserved-pages.md`, complete 2026-12-03 (46609f0, untagged): SIM-003 to
SIM-007 and M2 items 1 to 4 have their permanent addresses and a page in preparation; the git
hooks refuse links to AI sessions.

Chore c8, `chores/c8-newton-cannon-mountain.md`, complete 2026-12-05 (b8605b5, v0.0.17): the
cannon of SIM-004 stands at 2 km, with the presets Mach 3 and Mach 10.

Chore c9, `chores/c9-number-format-setting.md`, complete 2026-12-06 (1bbe220, untagged): the
number format is a setting of the visitor, decimal point or decimal comma, kept in the browser;
the formatter, the interface kit and every page take it. The control comes with the new site
shell.

Chore c10, `chores/c10-owner-review-fixes.md`, complete 2026-12-06 (50fe5bd, v0.0.19): the owner's
review of the live site. Kepler's second law draws no area before it is swept; the transits have
a fitted time axis, contact marks, a square-root depth axis and simulated measurements; the
Cepheids have a stronger pulsation, a map of three places and a broken chart axis.

Version 0.9.0, 2026-12-07: the content-complete baseline of the platform, approved by the owner
after the review of the live site: sixteen published simulations, no page in preparation. It was
first prepared as 1.0.0; the version 1.0.0 is reserved for the new site design and comes on the
owner's word. Chore c11, `chores/c11-slow-unit-tests.md`, made the unit tests fast before it
(untagged).

## M2: Next simulations

Goal: the owner's selection from the later candidates of `docs/requirements/platform.md`
(PL-8.2), chosen 2026-12-02. Requirement files are written when M1 is under way.

1. Gravitational lens with light paths (shares its light-path model with SIM-006).
2. Geocentric and heliocentric models: how each explains the retrograde motion of Mars.
3. Jupiter's moons night by night, beside Galileo's published sketches.
4. Galaxy rotation curves, with the dark halo switched on and off.
5. Leavitt's stars: plotting period against brightness, as a mode of SIM-007.
6. Angular size in the distant universe (to be tried; kept only if it teaches clearly).
7. Apparent retrograde motion of Mars: the two orbits and the path on the sky in step, on real
   dates, computed from the existing planetary model.
8. From an image to a library of objects: the objects a brightness threshold finds on a real
   deep-field image, cut out into a library (SIM-015). Added by the owner 2026-12-04, with
   priority over the others.
9. From a star field to an exoplanet: stars of a real TESS image that dim in an illustration,
   each recorded as a light curve (SIM-016). Added by the owner 2026-12-04, with priority.

Items 2 and 7 were one item until the owner split it on 2026-12-03.

Epics: E2.7 Apparent retrograde motion of Mars (SIM-010, item 7),
`epics/m2-7-mars-retrograde-motion.md`, complete 2026-12-04 (v0.0.5). E2.8 From an image to a
library of objects (SIM-015), `epics/m2-8-image-cutouts.md`, complete 2026-12-04 (v0.0.6). E2.2
Geocentric and heliocentric models (SIM-009, item 2), `epics/m2-2-geocentric-heliocentric.md`,
complete 2026-12-04 (v0.0.8). E2.3 Jupiter's moons (SIM-011, item 3),
`epics/m2-3-jupiter-moons.md`, complete 2026-12-04 (v0.0.10). E2.4
Galaxy rotation curves (SIM-012, item 4), `epics/m2-4-galaxy-rotation-curves.md`, complete
2026-12-05 (v0.0.11). E2.1 Gravitational lens (SIM-008, item 1),
`epics/m2-1-gravitational-lens.md`, complete 2026-12-05 (v0.0.13). E2.9 From a star field to an
exoplanet (SIM-016), `epics/m2-9-star-field-transits.md`, complete 2026-12-05 (v0.0.14). E2.6
Stellar parallax (SIM-013), `epics/m2-6-stellar-parallax.md`, complete 2026-12-06 (v0.0.18). E2.5
Angles on the sky (SIM-014), `epics/m2-5-angles-on-the-sky.md`, complete 2026-12-07 (v0.9.0).
