# SIM-005 Prechody planét (Planetary transits)

Status: Accepted 2026-12-04 (revision 3) - approved by the owner. Amended 2026-12-05 and 2026-12-06
by the owner's instruction (chore c10): SIM-005.12 (the default time axis and the switch),
SIM-005.4 (the depth axis), SIM-005.7 (the contact marks and their legend) and SIM-005.10 (the
simulated measurements).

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
     rocky super-Earth. Each is a named, confirmed planet with its radius, its star's
     radius and the source of both.
  4. Illustrative models, clearly labelled as not real objects: a planet with a large
     moon and a planet with a wide ring, chosen so that their marks on the light curve
     are easy to see.
- SIM-005.2 The default host star is Sun-like. All radii are documented with sources. For
  a named exoplanet the star is its own star, with its own radius.
- SIM-005.3 Central transit depth for a uniform disc is (Rp/Rs)^2.
- SIM-005.4 The light curve uses ONE common scale across all options: a square-root
  depth axis with percent labels (owner, 2026-12-06; it replaces the logarithmic axis of
  2026-12-04, which turned every ingress into a vertical drop), so that depths can
  be compared: the dip is smallest for Mars, a little larger for Earth, and much larger
  for the bigger planets. The root of the depth is proportional to the ratio of the radii,
  so equal steps are equal steps in that ratio; the page says so, and says that the small
  dips are small and which switch enlarges them. The scale need not be exactly proportional (owner, 2026-12-01),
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
  curve so that they can be seen, without changing the common scale of SIM-005.4. On the
  curve the first and the last contact of the planet, of the rings and of the moon with the
  star's edge are marked (amended 2026-12-06), each kind in its own shape and colour and
  named in a legend, so that the shoulders of the rings and the step of the moon are
  identified. Saturn's rings use documented dimensions; their tilt and transparency are stated as
  chosen values, not measurements.
- SIM-005.8 Displayed: both radii, their ratio, maximum and current depth, relative
  brightness, and the duration of the transit in hours.
- SIM-005.12 The duration of a central transit is computed for each real planet from the
  diameter of its star and the planet's orbital speed at its documented distance, and is
  shown in hours. The time axis of the light curve is in hours. Amended 2026-12-05: by
  default it fits the chosen transit, about 1.5 times its total duration (rings or moon
  included), centred, with round tick values, and it never rescales during playback; a
  switch restores the common time axis of the group, which is the same for every option of
  the group, so that the different durations can be compared. For the illustrative models
  the duration follows from stated, chosen orbits and is labelled as such.
- SIM-005.9 The star and the planet are drawn to scale with each other. Anything that is
  not (the distance between them, the duration of the transit) is stated near the picture.
- SIM-005.10 Limb darkening, noise and impact parameter are optional and come only after
  the basics are correct. Noise is now part of the page (owner, 2026-12-06) as an optional
  layer of simulated measurements: the computed curve always shows, and a switch adds dots
  scattered about it, one for each stated interval of time, from the seeded generator so that
  every run and every frame is the same, appearing as the playback reaches them. A second
  control chooses a telescope on the ground or one in space, each with a typical photometric
  precision per measurement from a quoted source, labelled illustrative. The dots are named
  simulated in the legend of the chart and in the statement of content, and are never called
  observations or data; the page says in one sentence what they are for (the dip of Jupiter
  stands out in both, the 84 ppm of the Earth is lost in the noise from the ground and shows
  only from space, in the mean of each hour). While the switch is on the depth axis is linear and
  fitted to the chosen option and telescope by a stated rule (its half is the largest depth plus
  the cut of the scatter, rounded up to round ticks, the same above the level as below it),
  labelled in percent or in ppm as fits, and the caption of the chart says that depths are then
  not comparable between options. Besides the single measurements the mean of each whole hour
  is drawn as a larger mark, named in the legend as the mean of an hour, and the computed curve
  is drawn on the same axis. With the switch off the common square-root axis and everything else
  are as before. (Amended again 2026-12-06: the first form, the square-root axis with room above
  the level, did not show the 84 ppm of the Earth.)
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
