# Epic E2.1: Gravitational lens (SIM-008)

Status: Complete - c7b1db0 (v0.0.13), 2026-12-05

Milestone: M2 · Item 1

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-008-gravitational-lens.md`, under the batch rules.

## Scope

A page at `site/simulations/gravitational-lens/` that replaces the reserved page. One
point-mass lens. A flat side view with the two light paths that reach the observer, and
the observer's view with the computed images of an extended source: two images, arcs, and
the ring when the source is exactly behind the lens. A sweep carries the source across.
Kind of content: Scientific simulation in the thin-lens approximation.

NOT included (backlog): an extended lens with four images; a three-dimensional side view;
time delays; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- The side view is flat. No second lens type. The sweep is required (SIM-008.11).
- Light paths are smooth curves that bend most near the lens (SIM-008.5).
- Layout: several views. Left: the side view and the observer's view side by side. Right:
  the controls, the presets, the values.

## Decide and record

- The three presets (a star, a galaxy, a cluster): mass and distances from sources you
  open, with the Einstein radius they give compared with a published value for a
  comparable system. A preset you cannot source is left out.
- The smooth curve used for a path: one stated construction whose directions far from the
  lens are those of the lens equation; the page says the region of bending is drawn wider
  than it is.
- The size of the source and the range of the mass control.
- Duration and time scale of the sweep; the steps of the reduced-motion mode (far, first
  arcs, ring, and back).

## Model

New pure code under `site/lib/physics/`: the Einstein radius, the lens equation and its
two images, the magnification, the mapping of an outline through the lens. Model page in
`docs/models/`.

## Dependencies

The Supernova Refsdal page: link to it as a real example, and reuse its drawing parts
where they fit without changing them. The shared kit.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [x] The page is served at `site/simulations/gravitational-lens/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [x] SIM-008.1 to .12 each demonstrated by a named test or capture.
- [x] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [x] The page states its kind of content, what is and is not to scale, and its
      assumptions, near the picture.
- [x] The label rule holds, proven by a test.
- [x] Standard browser tests for this page: no console errors, every control, playback
      where the page has it, nothing shifts layout, everything stays in frame, subpath,
      four viewports, label switch, reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; CI green on one
      squashed commit; completion audit by a fresh read-only agent.

## Amendments (decisions made under the batch rules, and anything approved later)

Decided by the implementer under batch rule 1, 2026-12-04; approved by the owner with the handoff,
2026-12-05, with the change below.

1. **Presets** (`docs/models/point-lens.md`): a star of 0.3 solar masses at 4 kpc before a source
   at 8 kpc (Gaudi, 550 microarcseconds); a galaxy after the ring IAC J010127-334319
   (1.86e12 solar masses, z = 0.581 and 1.165, measured radius 2.16 +- 0.13 arcsec); a cluster
   after Abell 1689 (1.91e14 solar masses inside 45 arcsec, z = 0.18, source z = 2, radius
   47.0 +- 1.2 arcsec from another analysis). The page starts with the galaxy. The galaxy's mass
   was derived from its radius, and the page says so.
2. **Distances** of the far presets in a flat universe with Omega_M 0.3 and H0 70 km/s/Mpc, the
   cosmology of their papers; the parsec added to the constants.
3. **Source:** a disc of even brightness with an angular radius of 0.15 Einstein radii of the
   preset at its own mass, the same for every mass set. The brightening shown is that of this
   disc.
4. **Mass control:** 0.25 to 4 times the mass of the preset, evenly in the logarithm. Choosing a
   preset returns to its mass.
5. **Sweep:** the source goes from 2 Einstein radii below the lens to 2 above in 20 s, which the
   page says is no real time; it starts at 1 below, so that both images are seen at once. The
   playback slider is the control of the source position; it can also be dragged up and down in
   the observer's view. A change of mass keeps the position of the source.
6. **Reduced motion:** a step button through -0.4, 0, 0.4 and 2 from the start at -1 (far, first
   arcs, ring, and back).
7. **Side view:** angles exaggerated so that the Einstein radius of a preset is drawn as a slope
   of 0.16 (stated on the page, about 60 000 000, 15 000 and 720 times); each path straight with
   the directions of the lens equation, joined by one smooth change of slope within 0.07 of the
   length of the view on each side of the lens, which the page says is far wider than real.
8. **Observer's view:** 3.8 Einstein radii of the preset to each side, one scale for all masses,
   with a scale bar. The upper image and what lies above the lens are in the colour of the upper
   path. Every name keeps one offset from what it names; that of the lens stands below
   it. Names may cross for a moment while the source passes (PL-4.7); at the start, in the ring
   and at the ends of the sweep none do. In the reduced-motion step at -0.4
   the names of the lens and of the source without the lens do cross.
9. **Einstein radius** in arcseconds for every preset, three figures (0.000553 for the star).
10. **The link to the Supernova Refsdal page** (SIM-008.10) names its directory. The policy test
    of SIM-006 allowed only the home page to do so; it now allows this link too. The computed
    version that page is to get later would take over the address, and the words of the link
    would then need to follow.
11. **Validation:** every reference with its source, the date opened (2026-12-04), the measured
    value, the tolerance and its reason is in the table of `docs/models/point-lens.md`. The
    sources the requirement leaves to the contract: the deflection grazing the Sun, Will,
    arXiv:1403.7377, eq. 60 (1.7505 arcsec, 0.1 %); the presets, Gaudi arXiv:1002.0332 (1 %),
    Bettinelli et al. arXiv:1605.03938 (0.5 %), Coe et al. arXiv:1005.0398 (3 %).
12. **Side view up close:** a path that passes close to the lens turns over a narrower region,
    and the mark of the lens shrinks where needed, so that no path runs through it. The lens is
    drawn halfway whatever the distances are, which the page says.

Approved by the owner with changes, 2026-12-05 (review of the handoff):

- [x] 13. In the observer's view the names "Zdroj bez šošovky" and "Šošovka" lay on each other in
      ordinary states. The name of the source now stands right of the source (it stood left); the
      name of the lens moved 10 px further left, for a clear gap between the two; the names of the two images moved 2 px further above and
      below their images. This replaces what amendment 8 says about names that cross: with the
      page's fonts and a wider one, at 1440, 1024, 768 and 390 px wide, no two names of that view
      meet anywhere in the sweep at 0.25, 1 and 4 times the mass of the preset.
- Accepted as they are: the change to the policy test of SIM-006; the galaxy preset with its
  statement that the mass comes from the ring; the light lens with the source far out.

## Status

Kickoff received 2026-12-04 (implementer, branch `feature/gravitational-lens`).
