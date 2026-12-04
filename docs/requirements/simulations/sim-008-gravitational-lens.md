# SIM-008 Gravitačná šošovka (Gravitational lens)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `gravitational-lens` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation of the simplest lens: one compact mass, in the
thin-lens approximation. Image positions, the ring and the brightening are computed. The
side view is drawn with strongly exaggerated angles and compressed distances, and says so.

## Learning goal

Mass bends the path of light. A massive object between us and a distant source makes
several images of that source, stretches them into arcs, and when all three are in line
turns them into a ring.

## Requirements

- SIM-008.1 Two views driven by one state. Side view: the source, the lens, the observer
  and the light paths that reach the observer. Observer's view: what a telescope would
  show, with the lens in the middle and the images of the source around it.
- SIM-008.2 The lens is one point mass. Image positions follow the lens equation
  beta = theta - thetaE^2 / theta, with the Einstein radius
  thetaE = sqrt(4 G M / c^2 * Dls / (Dl Ds)).
- SIM-008.3 The learner moves the source across the line of sight (drag and slider) and
  changes the mass of the lens. Both views follow at once.
- SIM-008.4 The source has a visible size. Its images are computed by mapping its outline
  through the lens equation, so that they are stretched and curved as the model requires,
  not drawn by hand. With the source exactly behind the lens the images join into a ring.
- SIM-008.5 The side view shows exactly the paths that belong to the images in the
  observer's view: two paths for a point lens, one on each side. Each path is drawn as a smooth curve that
  bends most strongly where it passes the lens and is nearly straight far from it. Its
  directions far from the lens, at the source and at the observer, are those the lens
  equation gives. The page says that the region of bending is drawn wider than it
  really is.
- SIM-008.6 The undeflected position of the source can be shown in the observer's view, so
  that the learner sees where the source would appear without the lens.
- SIM-008.7 Displayed: the Einstein radius in arcseconds for the stated mass and
  distances, the angular offset of the source in units of the Einstein radius, the
  positions of both images, and the total brightening. The mass and the distances that
  these values belong to are stated on the page.
- SIM-008.8 Presets with documented values: a star as the lens for a star in our Galaxy
  (microlensing), a galaxy as the lens for a distant galaxy, and a cluster of galaxies.
  Each preset states that a real galaxy or cluster is not a point mass and that its
  images look more complicated.
- SIM-008.9 Scale honesty near the picture: the bending angles are exaggerated enormously
  in the side view, the distances are compressed, and the observer's view is a computed
  schematic, not a telescope image.
- SIM-008.10 The page links to the Supernova Refsdal page as a real example. Drawing parts
  are shared with that page where they fit.
- SIM-008.11 The label switch (PL-4.6), reset, and keyboard operation of every control.
  The page has no running clock unless the blueprint adds an optional sweep of the source
  across the lens; if it does, playback controls and a stepped mode for reduced motion
  apply.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Deflection of light grazing the Sun | 1.75 arcsec | 4 G M / (c^2 R); source recorded in the contract |
| Image positions | theta = (beta +- sqrt(beta^2 + 4 thetaE^2)) / 2 | analytic |
| Source exactly behind the lens | ring of radius thetaE | limiting case |
| Total brightening at an offset of one Einstein radius | 3 / sqrt(5), about 1.34 | (u^2 + 2) / (u sqrt(u^2 + 4)) |
| Brightening far from the lens | tends to 1 | limiting case |
| Einstein radius of each preset | value computed from the documented mass and distances, compared with a published value for a comparable system | source and tolerance recorded in the contract |
| Mapped outline of the source | area ratio of images to source equals the computed brightening | numerical, for small sources |

## Open points

- Whether the side view is flat or an oblique, three-dimensional looking projection. The
  flat view is simpler and exact; the oblique view shows better that the paths surround
  the lens. Sketches of both at the first owner STOP.
- Whether a second lens type (an extended galaxy, giving four images) is added. Not part
  of this requirement unless the owner asks at the first owner STOP.
