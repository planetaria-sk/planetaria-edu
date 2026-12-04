# Kepler's second law: swept sectors

Modules: `site/lib/physics/sectors.js` (sectors, speed, period) on top of `kepler.js` and
`constants.js`; `site/lib/physics/area-morph.js` (the transformation of the comparison); state in
`site/lib/core/kepler-state.js`. Used by SIM-003.

All sources on this page were opened on 2026-12-03.

## Equations

An orbit of semi-major axis a and eccentricity e around the Sun, with the Sun at the origin and
x towards perihelion.

- Semi-minor axis `b = a sqrt(1 - e^2)`.
- Kepler's equation `M = E - e sin E`; position `x = a (cos E - e)`, `y = b sin E`
  (`kepler-orbits.md`).
- Time: the mean anomaly grows uniformly, `M(t) = M0 + 2 pi t / T`, with the period
  `T = 2 pi sqrt(a^3 / GM)` and the Sun's GM.
- Area swept from the focus between two mean anomalies: `A = a b (M2 - M1) / 2`. It follows from
  the area measured from perihelion, `(a b / 2) (E - e sin E) = a b M / 2`. Over a whole turn it
  is the area of the ellipse, `pi a b`.
- Equal times: two sectors with the same `M2 - M1` have the same area. For a length of time that
  is the fraction f of the period, sector A is `M` in `[-pi f, pi f]` and sector B is `M` in
  `[pi - pi f, pi + pi f]`.
- Speed (vis-viva): `v^2 = GM (2 / r - 1 / a)`, with `r = a (1 - e cos E)`.
- Speeds at the apsides: there the velocity is at right angles to the radius, and angular momentum
  is conserved, so `v_p r_p = v_a r_a`. With `r_p = a (1 - e)` and `r_a = a (1 + e)` this is
  `v_p / v_a = (1 + e) / (1 - e)`. None of the pages below states this ratio as one formula.

The boundary of a sector, used to draw it, is the focus followed by 721 points of the arc,
evenly spaced in eccentric anomaly.

## Transformation of a sector into a rectangle

The comparison (SIM-003.6, form (c)) turns a copy of each sector into a rectangle of width
0.8 au and of height `A / width`, below the sector.

1. The points of the sector's boundary are matched with points of the rectangle and move to them
   in straight lines: the focus becomes the side that faces away from the arc, and the arc's 721
   points spread evenly along the other side.
2. The outline so found is scaled about its centroid so that its area goes evenly from that of
   the drawn boundary to that of the rectangle. The two differ only by the chords of the drawn
   boundary.

At progress 0 the outline is the computed boundary of the sector; at 1 it is the rectangle. The
transformation takes 1.5 s of real time, on a clock of its own, slow at both ends
(`s^2 (3 - 2 s)`); the page and video frames compute it from the same state. The scaling of step 2
stays between about 0.86 and 1.19 (measured over eccentricities 0 to 0.8 in steps of 0.04, four
intervals, 19 steps of progress).

The motion is a way of showing that two areas are equal. It is not a physical process.

## The orbit shown

a = 1 au around the Sun, so T = 365.2569 d; the eccentricity is the learner's, from 0 to 0.8,
and does not change the period. It is "a planet", not the Earth. The run is one period starting
at `M0 = -pi / 2`.

## Assumptions

- Two bodies, both points. The planet's mass is neglected beside the Sun's.
- No perturbations, no relativity.

## Validity range

Elliptical orbits, `0 <= e < 1`, in the module; the page offers 0 to 0.8. A sector is at most
one turn; the two equal-time sectors are each shorter than half a period.

## Limitations

- Real planets are disturbed by one another; their orbits are only nearly Keplerian.
- Neglecting a planet's mass changes the period of a 1 au orbit by about one part in 600 000 for
  an Earth mass and about one part in 2 000 for a Jupiter mass.
- The displayed areas are the analytic ones, so the ratio of two complete equal-time sectors is
  one by the law itself. The independent evidence is the numerical integration in the tests.

## Slovak terminology

| English | Slovak |
|---|---|
| Kepler's second law | druhý Keplerov zákon |
| eccentricity | excentricita (výstrednosť) |
| semi-major axis | veľká polos |
| perihelion, aphelion | perihélium, afélium |
| focus | ohnisko |
| line from the Sun to the planet | spojnica planéty so Slnkom |
| sector | výsek, plocha |

Draft, subject to the owner's copy pass.

## References

- NASA Science, "Orbits and Kepler's Laws",
  https://science.nasa.gov/solar-system/orbits-and-keplers-laws/ (the second law in words).
- B. Weber, Orbital Mechanics and Mission Design, elliptical orbits and time since periapsis:
  https://orbital-mechanics.space/time-since-periapsis-and-keplers-equation/elliptical-orbits/
  (swept area, areal velocity, period) and
  https://orbital-mechanics.space/the-orbit-equation/elliptical-orbits/ (apsis distances).
- "Kepler's laws of planetary motion",
  https://en.wikipedia.org/wiki/Kepler%27s_laws_of_planetary_motion (areal velocity, second
  check).
- "Vis-viva equation", https://en.wikipedia.org/wiki/Vis-viva_equation
- MathWorld, "Ellipse", https://mathworld.wolfram.com/Ellipse.html (area, semi-minor axis).
- NASA planetary fact sheets,
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html and
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html
- The Sun's GM: see `constants.js` (JPL, https://ssd.jpl.nasa.gov/astro_par.html).

## Validation

| Quantity | Reference | Model | Tolerance | Test |
|---|---|---|---|---|
| Sector area, e 0 to 0.8, 15 to 90 d | integrated numerically from positions | agrees | relative 1e-9 | `sectors.test.js` |
| Drawn boundary (720 chords) | analytic area | worst 6.5e-6 | relative 1e-5 | `sectors.test.js` |
| Areas of the two equal-time sectors, integrated | equal | equal | relative 1e-9 | `sectors.test.js` |
| Sectors over one period | pi a b | agrees | relative 1e-9 | `sectors.test.js` |
| Earth speed at perihelion / aphelion | 30.29 / 29.29 km/s | 30.286 / 29.291 | 0.01 km/s | `sectors.test.js` |
| Mercury speed at perihelion / aphelion | 58.97 / 38.86 km/s | 58.975 / 38.860 | 0.01 km/s | `sectors.test.js` |
| Period of an orbit of 1 au | 365.256 d (Earth, sidereal) | 365.2569 | 0.005 d | `sectors.test.js` |
| Speed ratio at the apsides | (1 + e) / (1 - e) | agrees | relative 1e-12 | `sectors.test.js` |
| Circle, e = 0 | congruent sectors, constant speed | agrees | 1e-12 au | `sectors.test.js` |
| Area of the transformation at every step, e 0 to 0.8 in steps of 0.01, 15 and 90 d, 21 steps | analytic area of the sector | worst 6.5e-6 | relative 1e-5 | `area-morph.test.js` |
| Outline of the transformation, e in steps of 0.04, 15 and 90 d, 21 steps | no side crosses another | none does | exact | `area-morph.test.js` |
| Heights of the two final rectangles | equal | agree to 5.6e-16 | relative 1e-12 | `kepler-scene.test.js` |

Reasons for the tolerances: 1e-9 is the error of the extrapolated numerical integration; 1e-5
covers the chords of the drawn boundary; 0.01 km/s is half the last printed digit of the fact
sheets plus the rounding of their eccentricities; 0.005 d covers the difference between the
Earth's semi-major axis and 1 au and the Earth's mass.
