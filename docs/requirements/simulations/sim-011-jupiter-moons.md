# SIM-011 Jupiterove mesiace (Jupiter's moons)

Status: Accepted 2026-12-04 (revision 2) - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `jupiter-moons` (address approved by the owner 2026-12-03) · Baseline mode: none

Kind of content: Scientific simulation of the positions of the four large moons on real
dates. Reproductions of Galileo's published drawings, if shown, are authentic historical
documents with a registry record. The two are never mixed in one picture without labels.

## Learning goal

Night after night the four points of light beside Jupiter change places. Following them
shows that they circle Jupiter, not the Earth. This is what Galileo recorded in 1610.

## Requirements

- SIM-011.1 Telescope view: Jupiter and its four large moons (Io, Europa, Ganymede,
  Callisto) in a line, at their computed positions for the chosen date and time, as seen
  from the Earth. Offsets are measured in radii of Jupiter.
- SIM-011.2 View from above, in step with the first: Jupiter, the four orbits, the moons
  at their computed positions and the direction to the Earth.
- SIM-011.3 The model is documented in `docs/models/`: the orbital periods and radii, the
  reference positions at a stated epoch, the method, its simplifications and its accuracy,
  each with a source. The geometry of the Earth and Jupiter comes from the platform's
  planetary model. Whether the travel time of light is included is stated.
- SIM-011.4 Time moves by playback, by scrubbing, and in steps of one night. The date and
  time are shown, with the time standard stated.
- SIM-011.5 A record of nights: stepping through consecutive nights builds a column of
  rows, one row per night, each showing Jupiter and the moons as computed for that night,
  in the manner of an observing notebook.
- SIM-011.6 The date control has two parts. It starts with the nights of Galileo's first
  observations in January 1610, and continues with dates from 2000 to 2050. The learner
  sees clearly where one part ends and the other begins. The calendar used for the 1610
  dates is stated on the page.
- SIM-011.15 The platform's planetary model is valid from 1800 to 2050. For 1610 this
  simulation adds the long-range elements of the Earth and Jupiter from the same published
  source, as new data beside the existing model, which stays unchanged. The model page
  states the accuracy reached for 1610, measured against an ephemeris.
- SIM-011.7 A moon that is in front of Jupiter or behind it is shown as such in the view
  from above and is not drawn as a separate point in the telescope view. The page says
  that two moons close together could look like one in a small telescope.
- SIM-011.8 The moons can be shown without names, as Galileo saw them, and with names and
  one colour each, so that each can be followed. This is a control of its own, separate
  from the label switch.
- SIM-011.9 The page links to an institution's copy of Galileo's published drawings for
  those nights; no reproduction is embedded. Differences between a drawing and the
  computed row are explained, not hidden.
- SIM-011.10 Historical statements (the dates, what Galileo saw and concluded, where he
  published it) carry sources.
- SIM-011.11 Scale honesty near the picture: the offsets of the moons are to scale with
  Jupiter's disc in the telescope view, or the page says exactly what is enlarged. The
  orientation of the view (which side is east) is stated.
- SIM-011.12 Displayed, in a stable table: for each moon its offset in radii of Jupiter
  and its side, and whether it is in front of or behind the planet.
- SIM-011.13 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.
- SIM-011.14 Jupiter is drawn so that it is recognised at once: its cloud bands and the
  Great Red Spot. This drawing is an illustration: the page does not claim that the
  bands or the position of the spot are computed for the date.

## Reference values for validation

Reference positions are taken from a published ephemeris, opened by the implementer and
recorded in the contract with the address and the date of access. Nothing is typed from
memory.

| Quantity | Expected | Note |
|---|---|---|
| Orbital period of each moon | published values | source recorded in the contract |
| Largest offset of each moon | its orbital radius in radii of Jupiter | published values |
| Offsets of the four moons on several modern dates | ephemeris values | tolerance in radii of Jupiter stated with its reason |
| Offsets on at least two nights of January 1610 | ephemeris values | shows the model holds across four centuries, or states the limit if it does not |
| Order of the moons on those nights | as in the ephemeris | |

## Open points

- If the accuracy for 1610 is not good enough to show the moons on the right sides of
  Jupiter on Galileo's nights, the implementer stops and reports; the 1610 part is not
  shown with wrong positions.
