# SIM-006 Supernova Refsdal

Status: Accepted 2026-12-03 (revision 2) - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `supernova-refsdal` · Baseline mode: `lens`

## Kind of content

**Illustration** (scientific standard, section 4). The page explains a principle with a
schematic animation. It does not calculate the lens: light paths, image positions and
arrival times in the animation are drawn to explain, not computed, and the page says so.
The real event is told beside the animation in cited facts.

## Learning goal

Gravity bends light: a massive galaxy cluster makes several images of one distant
supernova, the images arrive at different times, and astronomers correctly predicted
where and when the next one would appear.

## Requirements

- SIM-006.1 Split screen. Left: the source galaxy with the supernova, the cluster lens,
  the Earth, and light pulses travelling along several bent paths. Right: a schematic of
  the telescope image.
- SIM-006.2 The schematic image shows diffuse cluster light, several galaxies, and a
  prominent elliptical lensing galaxy. The background galaxy appears as related, stretched
  and curved arcs.
- SIM-006.3 Four images forming an Einstein cross, and a fifth appearing later in a
  separate lensed image of the host galaxy, not as an isolated point.
- SIM-006.4 Each image appears in the telescope view at the moment its light pulse reaches
  the Earth in the left view. One state drives both views. Fading is optional.
- SIM-006.5 The page explains in plain words that a delay has two parts: a longer path
  (geometric) and time running slower in stronger gravity (gravitational).
- SIM-006.6 The page states near the picture that it is an illustration: the lens is not
  calculated, distances are compressed enormously, and the time in the animation is
  shortened and not to scale. The telescope view is labelled as a schematic, not a
  telescope image.
- SIM-006.7 The real event is shown as cited facts beside the animation: when the four
  images were found, that the reappearance was predicted, when the fifth image was seen,
  and the measured delay between them. Every such fact has a source. No number on the page
  comes from the animation.
- SIM-006.8 An authentic comparison image is shown if its licence permits (asset standard).
  Otherwise the page links to the institution's own page.
- SIM-006.9 Playback controls, the label switch (PL-4.6), a label-free view, and a stepped
  mode for reduced motion.

## Planned successor (owner decision, 2026-12-03)

This illustration is version one. A later version computes the images and delays from a
documented simple lens model (kind: Scientific simulation) and takes over the address
`supernova-refsdal/`. The illustration then moves, unchanged, to a new permanent address
`supernova-refsdal-illustration/`, and each page links to the other. The address
`supernova-refsdal/` therefore never stops answering. The computed version gets its own
requirement; nothing of it is built now.

## Relation to other simulations

"Gravitačná šošovka" (planned) reuses the drawing parts of this page for free exploration
of how a lens bends light paths. It is a separate requirement.

## Open points

- Reference facts (dates, the measured delay, the names of the cluster and the galaxy) are
  taken from the published literature and recorded with sources in the contract's table.
- Whether the comparison image is embedded or linked is decided at the first owner STOP,
  after its licence has been read on its own page.
