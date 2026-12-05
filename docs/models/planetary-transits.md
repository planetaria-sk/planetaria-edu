# Planetary transits

Code: `site/lib/physics/transit.js` (model), `site/lib/physics/transit-systems.js` (the systems
and their values). Used by SIM-005, `site/simulations/planetary-transits/`.

## What it models

The light of a star that a planet, its moon or its rings stop while they pass in front of the
star's disc, as a function of time, and the duration of a central transit.

## Equations

The plane is the sky. The star is a disc of radius R at the origin; the planet's centre moves
along x through the middle at the constant speed v = 2 pi a / P (a: orbital distance, P: period),
x = v t.

- Overlap of two discs of radii r1 and r2 with centres d apart: 0 for d >= r1 + r2, pi min(r1,
  r2)^2 for d <= |r1 - r2|, otherwise two circular segments,
  r1^2 (A1 - sin 2 A1 / 2) + r2^2 (A2 - sin 2 A2 / 2), cos A1 = (d^2 + r1^2 - r2^2) / (2 d r1).
- Depth: the stopped area divided by pi R^2; brightness: 1 minus the depth.
- A planet wholly on the disc: depth = (Rp / R)^2.
- Duration: 2 R / v, the time the planet's centre takes to cross the star's diameter.
- A ring is a set of flat circles opened by the angle i from edge on, seen as ellipses with half
  axes r along x and r sin i along y; a band stops the share `opacity` of the light behind it.
  Behind an opaque disc the ring adds nothing.

Where two discs overlap each other, and for the ring outside the discs, the area is summed over
strips parallel to x. Along a strip the lengths are exact. Across the strips the range is cut at
the top and bottom of every shape and each piece is summed by Gauss and Legendre quadrature with
48 nodes in the variable y = low + (high - low)(1 - cos theta)/2.

## Assumptions and simplifications

- The star's disc is uniformly bright (no limb darkening).
- Every transit is central; the orbit is a circle travelled at a constant speed; the path across
  the disc is straight.
- No noise; the observer is very far away.
- The moon keeps its place beside the planet for the whole transit.
- The rings are drawn with their long axis along the motion.
- Light of the planet itself and bending of light are left out.

## Validity

Bodies much smaller than the orbit, transits much shorter than the period. It shows the shape
and the size of the dips; it is not a tool for fitting measured light curves.

## Limitations

Measured depths and durations differ: limb darkening, an orbit not crossing the middle, and the
definition of the ends of a transit. For HD 209458 b the uniform disc gives 1.46 % against a
published 1.55 %; for GJ 1214 b the central crossing gives 0.807 h against a published 0.870 h
from contact to contact.

## Chosen values (not measurements)

- Saturn's rings: opening 26.7 degrees; shares of light stopped: C 0.15, B 0.8, Cassini division
  0.05, A 0.5.
- The Earth with the Moon: the Moon behind the Earth along its path at the mean distance.
- Illustrative models (not real objects), in radii of the Sun, on the Earth's orbit around the
  Sun: a planet of 0.09 with a moon of 0.065 standing 0.55 behind it; a planet of 0.07 with a
  ring from 0.13 to 0.25, opened 30 degrees, stopping 0.6 of the light.

## References

Opened 2026-12-05.

- NASA planetary fact sheets (radius, semimajor axis, period, mean orbital velocity; Moon),
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/
- NASA Saturnian Rings Fact Sheet (edges of the rings),
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html
- IAU 2015 Resolution B3 (nominal radii of the Sun, the Earth and Jupiter),
  https://arxiv.org/abs/1510.07674
- NASA Exoplanet Archive, published parameter sets, https://exoplanetarchive.ipac.caltech.edu/
- HD 209458 b: Torres, Winn and Holman 2008, ApJ 677, 1324, https://arxiv.org/abs/0801.1841
  (values as the archive lists them). Duration: Albrecht et al. 2012, ApJ 757, 18 (archive).
- GJ 1214 b: Mahajan et al. 2024, ApJ 963, L37 (values as the archive lists them; the paper
  itself was not opened). Label: https://science.nasa.gov/exoplanet-catalog/gj-1214-b/
  ("a Neptune-like exoplanet"); class of super-Earths and mini-Neptunes:
  https://science.nasa.gov/exoplanets/super-earth/
- TOI-1075 b: Essack et al. 2023, AJ 165, 47, https://arxiv.org/abs/2210.14901. "its mean CMF
  (0.35) and CRF (0.52) are consistent with a predominantly rocky, Earth-like composition and
  internal structure." And: "TOI-1075 b is the most massive and densest super-Earth with 1.6
  R_Earth < Rp < 2 R_Earth discovered to date." (as of the paper, 2023)
- Batalha 2014, PNAS 111, 12647, https://pmc.ncbi.nlm.nih.gov/articles/PMC4156715 : "For
  reference, the Earth orbiting the Sun would produce an 84-ppm signal lasting ∼13 h."

## Validation

Tests: `tests/unit/physics/transit.test.js`, `tests/unit/physics/transit-systems.test.js`.

Sources: Req = the reference table of the requirement SIM-005 (approved 2026-12-04); NASA =
the planetary fact sheets, Batalha = Batalha 2014, Archive = NASA Exoplanet Archive, each opened
2026-12-05 under References; Count and Analytic = references computed in the test.

| Quantity | Model | Reference (source) | Tolerance and reason |
|---|---|---|---|
| Depth, Mars | 0.002374 % | about 0.0024 % (Req) | 0.00005 %: half the last digit |
| Depth, Earth | 83.86 ppm | 84 ppm (Req; Batalha) | 0.5 ppm: half the last digit |
| Depth, Neptune | 0.12526 % | about 0.125 % (Req) | 0.0005 %: half the last digit |
| Depth, Saturn without rings | 0.7006 % | about 0.7 % (Req) | 0.005 %: half the last digit |
| Depth, Jupiter | 1.0098 % | about 1 % (Req) | 0.02 %: the reference says only "about 1 %" |
| Duration, Earth | 12.98 h | about 13 h (Batalha) | 0.5 h: the precision of the sentence |
| Duration, Jupiter | 29.58 h | about 30 h (Req; no further published figure was opened) | 0.5 h: half an hour of "about 30" |
| Speed, Earth | 29.785 km/s | 29.78 km/s (NASA) | 0.02 km/s: circle against mean |
| Speed, Jupiter | 13.067 km/s | 13.06 km/s (NASA) | 0.02 km/s: circle against mean |
| Earth with Moon, both on the disc, over Earth alone | 1.0744 | about 1.074 (Req; NASA radii) | 0.0005: half the last digit |
| HD 209458 b, Rp / R | 0.12091 | 0.12086 (Archive, Torres) | 0.2 %: rounding of the radii |
| HD 209458 b, depth | 1.462 % | 1.55 % (Archive, Torres) | 0.11 %: limb darkening left out |
| HD 209458 b, duration | 3.073 h | 3.072 h (Archive, Albrecht 2012) | 5 %: see below |
| GJ 1214 b, depth | 1.3431 % | 1.343 % (Archive, Mahajan) | 0.003 %: rounding; the listed depth is (Rp/Rs)^2, not an independent measurement |
| GJ 1214 b, duration | 0.807 h | 0.870 h (Archive, Mahajan) | 10 %: contact to contact, orbit not central |
| TOI-1075 b, depth | 0.07987 % | 0.0282^2 = 0.07952 % (Archive, Essack) | 0.6 %: rounding; this compares radii, not a measured depth |
| TOI-1075 b, duration | 1.077 h | 1.070 h (Archive, Lafarga et al. 2026) | 5 %: contact to contact, impact parameter 0.476 |
| Overlap of two discs, ingress | analytic | Count, 1500 x 1500 squares; largest difference 0.003 % | 0.2 %: grid of the count |
| Planet with moon, overlaps included | model | Count; largest difference 0.005 % | 0.3 %: grid of the count |
| Planet with ring, overlaps included | model | Count; largest difference 0.009 % | 0.3 %: grid of the count |
| Equal discs one radius apart | model | Analytic, 2 r^2 (pi/3 - sqrt 3 / 4) | 1e-12: rounding of the arithmetic |

The model's duration is the centre of the planet crossing the whole diameter. HD 209458 b agrees
closely because two differences nearly cancel: the listed orbit has an impact parameter of 0.507
(a shorter chord), and the published duration runs from contact to contact (longer).

Neither the paper on TOI-1075 b nor the archive's default set gives a depth. Another set of the
archive (ExoFOP, the list of candidates) gives 0.103 %, well above the radii of the paper; it is
not used.

## Slovak terminology

prechod (tranzit), svetelná krivka, pokles jasnosti, polomer, prstence, exoplanéta, horúci
Jupiter, super-Zem, mini-Neptún, ppm (milióntina celku).
