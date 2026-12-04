# SIM-009 Geocentrický a heliocentrický model (Geocentric and heliocentric models)

Status: APPROVED by the owner, 2026-12-04 (revision 2, with the Venus scene). Amended by owner
instruction the same day (STOP 1 of epic E2.2): SIM-009.10, .14, .15 and the validation row of
the lit fraction in Ptolemy's arrangement. Amended by owner instruction at the second screenshot
checkpoint, 2026-12-04: SIM-009.2 and the first sentence of SIM-009.14. Amended by owner
instruction at the review handoff, 2026-12-04: SIM-009.4, .5 and the first sentence of
SIM-009.14.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `geocentric-heliocentric` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation of two idealised models with circular orbits in
one plane. It compares two explanations of the same observation. It is not a
reconstruction of the historical tables of Ptolemy or Copernicus, and says so.

## Learning goal

Mars sometimes appears to stop and move backwards on the sky. A model with the Earth in
the middle explains this with a circle carried on a circle. A model with the Sun in the
middle explains it simply: the faster Earth overtakes Mars. Both explain what is seen of
Mars. What told the old arrangement apart from the new one was something else: the phases
of Venus, seen through a telescope.

## Requirements

- SIM-009.1 Two model views side by side on one clock. Heliocentric: the Sun in the
  middle, the Earth and Mars on circular orbits. Geocentric: the Earth in the middle, the
  Sun on a circle around it, and Mars on an epicycle whose centre moves along a deferent.
- SIM-009.2 Under each model view, the direction of Mars among the stars as that model gives
  it, computed from that model's own positions: a moving point with its trail along a strip of
  sky.
- SIM-009.3 Both models are computed from the same two radii and two periods, taken from
  the shared constants with their sources. In the geocentric view the deferent turns with
  the period of Mars and the epicycle with the period of the Earth, and the ratio of the
  epicycle to the deferent equals the ratio of the two orbital radii.
- SIM-009.4 The line of sight from the Earth to Mars is drawn in both model views. The two
  lines stay parallel at every moment, and each agrees with the point in the sky chart under
  its model. A test fails if the two models give different directions.
- SIM-009.5 The interval in which Mars moves backwards is marked in the same way in all
  views: on the sky trail under each model, on the loop of the geocentric path, and on the
  parts of the two orbits in the heliocentric view where the Earth is overtaking Mars.
- SIM-009.6 The path of Mars in the geocentric view can be traced, so that its loops are
  visible. The trace is the computed path, cleared by reset.
- SIM-009.7 Each model view can be shown alone and enlarged, and the two can be shown
  together.
- SIM-009.8 The page states the simplifications near the picture: circular orbits in one
  plane, uniform motion, sizes of the bodies enlarged. It states that the real orbits are
  ellipses, and links to the page that shows the real motion on real dates (SIM-010).
- SIM-009.9 The explanation says, with sources: that Ptolemy's model also used further
  devices not shown here; that Copernicus placed the Sun in the middle but kept circles;
  and that in this simplified form both models give the same direction to Mars, so that
  the difference lies in what they say is really moving. No historical claim is made
  without a source.
- SIM-009.10 Displayed: the time since the start in days, the angle between the Sun and
  Mars as seen from the Earth, and whether Mars is moving forwards, moving backwards, or is
  stationary (within 0.5 days of a stationary point). No calendar date is shown, because the
  model is idealised.
- SIM-009.11 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.

### Second scene: the phases of Venus (owner decision, 2026-12-04)

The loop of Mars does not decide between the two models. This scene shows an observation
that did tell two arrangements apart.

- SIM-009.12 The page has two scenes, chosen by a clearly labelled switch: "Mars: the loop"
  (requirements .1 to .10) and "Venus: the phases". Reset returns to the first scene.
- SIM-009.13 The Venus scene shows two model views side by side on one clock.
  Heliocentric: the Sun in the middle, Venus and the Earth on circular orbits, Venus inside
  the Earth's orbit. Geocentric, in the arrangement of Ptolemy: the Earth in the middle,
  the Sun on a circle around it, and Venus on an epicycle whose centre always lies on the
  line from the Earth to the Sun, between them.
- SIM-009.14 Under each model view, the disc of Venus as that model predicts it at that
  moment: the lit part (the phase) and the apparent size, both computed from the positions
  of the Sun, Venus and the Earth in that model. The lit fraction is (1 + cos of the angle
  Sun - Venus - Earth) / 2 and the apparent size is inversely proportional to the distance
  from the Earth. The two discs share one size scale. The apparent size relative to each
  model's largest is the same in both models: it is displayed as one value, with the note
  that the difference lies in the phases.
- SIM-009.15 The geometry of both models is computed from the same two radii and two
  periods, with their sources. In the geocentric view the ratio of the epicycle to its
  deferent equals the ratio of the two orbital radii, so that both models keep Venus within
  the same greatest angle from the Sun; a test proves that this greatest angle is the same
  in both. The absolute size of the deferent is not fixed by the arrangement, which only
  requires Venus to stay below the Sun. The lit fraction in Ptolemy's arrangement depends on
  that size; for every admissible size it stays below one half. The page states the value
  used.
- SIM-009.16 The page shows what follows: in the heliocentric model Venus goes through
  every phase, small and nearly full on the far side of the Sun, large and a thin crescent
  on the near side. In Ptolemy's arrangement Venus is never more than a crescent. The
  phases reached in each model over one cycle are shown as a strip of discs, computed.
- SIM-009.17 Beside the two predictions the page states what was observed, as a cited
  fact: Galileo's observations of the phases of Venus in 1610, with the source. If a
  reproduction of his drawings with a verified licence is available it is shown (asset
  standard); otherwise the page links to an institution's copy.
- SIM-009.18 The explanation says, with sources, what the observation did and did not
  settle: it ruled out Ptolemy's arrangement of Venus; it did not by itself prove that the
  Earth moves, because the model of Tycho Brahe, in which the planets circle the Sun and
  the Sun circles the Earth, gives the same phases. No stronger claim is made.
- SIM-009.19 Scale honesty near the picture in the Venus scene: circular orbits in one
  plane; the bodies enlarged; the discs in the telescope view drawn far larger than they
  appear, on one common scale.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Time between two oppositions | 1 / (1/P_Earth - 1/P_Mars), about 780 days | synodic period from the two documented periods |
| Direction of Mars from the Earth | identical in both models at every time | exact, to numerical tolerance |
| Stationary points | where the rate of change of the direction is zero | analytic condition for circular coplanar orbits |
| Length of the backward interval and of the backward arc | analytic values for circular coplanar orbits | compared with published typical values for Mars; source and tolerance recorded in the contract, with the reason for the difference (real orbits are ellipses) |
| Opposition | lies in the middle of the backward interval | symmetry of the idealised model |
| Greatest angle of Venus from the Sun | asin(r_Venus / r_Earth), about 46 degrees, identical in both models | compared with the published greatest elongation of Venus; source and tolerance recorded in the contract |
| Lit fraction of Venus, heliocentric | from nearly 0 at inferior conjunction to nearly 1 at superior conjunction | analytic limits |
| Lit fraction of Venus, Ptolemy's arrangement | never above one half | analytic bound for an epicycle wholly between the Earth and the Sun, tested for several admissible sizes of the deferent |
| Apparent size of Venus, near side against far side, heliocentric | (r_Earth + r_Venus) / (r_Earth - r_Venus), about 6.2 | compared with published largest and smallest apparent diameters; source recorded in the contract |

## Open points

- Whether a second planet (for example Jupiter, with smaller and more frequent loops) can
  be chosen in the first scene. Not part of this requirement unless the owner asks at the
  first owner STOP.
