# SIM-005 Prechody planét (Planetary transits)

Status: Accepted 2026-12-04 (revision 3) - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `planetary-transits` (address approved by the owner 2026-12-03) · Baseline mode: `transit`

Kind of content: Scientific simulation. The light curve is computed from the overlap of
the drawn discs. Systems that are not real objects are labelled as illustrative models.

## Learning goal

A planet too faint to see can still be found: when it crosses its star it blocks a tiny,
measurable fraction of the light, and the size of the dip tells us the size of the planet.

## Requirements

- SIM-005.1 Planet selector, in four labelled groups:
  1. Solar System planets in front of the Sun as seen from far away: Mars, Earth,
     Neptune, Saturn (with its rings) and Jupiter.
  2. Real examples of a moon and of rings: the Earth with the Moon, and Saturn with its
     rings (the Saturn of group 1 can be shown with and without them).
  3. Known exoplanets: one hot Jupiter, one super-Earth or mini-Neptune, and one massive
     rocky planet of the kind informally called a mega-Earth. Each is a named, confirmed
     planet with its radius, its star's radius and the source of both. The page says
     that "mega-Earth" is an informal name.
  4. Illustrative models, clearly labelled as not real objects: a planet with a large
     moon and a planet with a wide ring, chosen so that their marks on the light curve
     are easy to see.
- SIM-005.2 The default host star is Sun-like. All radii are documented with sources. For
  a named exoplanet the star is its own star, with its own radius.
- SIM-005.3 Central transit depth for a uniform disc is (Rp/Rs)^2.
- SIM-005.4 The light curve uses ONE common scale across all options: a logarithmic
  depth axis with percent labels (owner, 2026-12-04), so that depths can
  be compared: the dip is smallest for Mars, a little larger for Earth, and much larger
  for the bigger planets. The scale need not be exactly proportional (owner, 2026-12-01),
  but it must be the same for every option, monotonic, and honestly labelled. The chart
  never auto-normalises each curve to fill the plot (the baseline does; that is a defect).
- SIM-005.5 The light-curve axis carries percent values; depths are also shown in ppm
  (parts per million), with the term explained on the page.
- SIM-005.6 The planet can be dragged or moved by a slider across the star, and animated.
  The light curve is computed from the actual overlap of the discs, including ingress and
  egress. The marker on the light curve and the planet on the star move in step.
- SIM-005.7 Moon and ring: projected blocking area including overlaps; ring tilt and
  transparency. Their marks appear in the computed light curve: a moon adds its own
  step when it enters and leaves the disc at a different moment than the planet, and a
  ring adds shoulders before and after the planet's own dip. For the Earth with the
  Moon these marks are very small; the page offers a labelled enlarged view of the
  curve so that they can be seen, without changing the common scale of SIM-005.4.
  Saturn's rings use documented dimensions; their tilt and transparency are stated as
  chosen values, not measurements.
- SIM-005.8 Displayed: both radii, their ratio, maximum and current depth, relative
  brightness, and the duration of the transit in hours.
- SIM-005.12 The duration of a central transit is computed for each real planet from the
  diameter of its star and the planet's orbital speed at its documented distance, and is
  shown in hours. The time axis of the light curve is in hours and is the same for every
  option of a group, so that the different durations can be compared. For the
  illustrative models the duration follows from stated, chosen orbits and is labelled as
  such.
- SIM-005.9 The star and the planet are drawn to scale with each other. Anything that is
  not (the distance between them, the duration of the transit) is stated near the picture.
- SIM-005.10 Limb darkening, noise and impact parameter are optional and come only after
  the basics are correct.
- SIM-005.11 Playback controls, the label switch (PL-4.6), and a stepped mode for reduced
  motion.

## Reference values for validation

| Planet (Sun-like star) | Central depth | Note |
|---|---|---|
| Mars | about 0.0024 % | (Rp/Rs)^2 |
| Earth | about 0.0084 % (84 ppm) | |
| Neptune | about 0.125 % | |
| Saturn, disc without rings | about 0.7 % | |
| Jupiter | about 1 % | |
| Duration of a central transit of the Earth across the Sun | about 13 hours | 2 R_Sun / orbital speed; compared with a published value |
| Duration of a central transit of Jupiter across the Sun | about 30 hours | as above |
| Earth with the Moon, both fully on the disc | depth of the Earth times 1 + (R_Moon/R_Earth)^2, about 1.074 | published radii |
| Each named exoplanet | published depth | source and tolerance recorded in the contract |
| Disc overlap during ingress and egress | analytic two-circle overlap area | against numerical integration |
| Ring and moon blocking area | numerical integration of the projected shapes | including overlaps with the planet and the limb |

## Open points

- Which named exoplanets. The implementer chooses confirmed planets whose radii and whose
  stars' radii it can open in a source; a group for which no source opens is left out.
