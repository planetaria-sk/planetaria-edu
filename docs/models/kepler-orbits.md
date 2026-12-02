# Keplerian planet orbits

Modules: `site/lib/physics/constants.js`, `kepler.js`, `planets.js`; calendar conversion in
`site/lib/core/calendar.js`. Used by SIM-001.

All sources on this page were opened on 2026-12-02.

## Equations

For each planet the six elements (semi-major axis a, eccentricity e, inclination I, mean
longitude L, longitude of perihelion w', longitude of the ascending node N) are linear in
time: `x(T) = x0 + x1 T`, with T in Julian centuries of 36 525 days from J2000.0.

- Argument of perihelion `w = w' - N`; mean anomaly `M = L - w'`.
- Kepler's equation `M = E - e sin E`, solved for E by Newton's method inside the bracket
  `[M, min(M + e, pi)]` (after reducing M by symmetry), with bisection when a step would leave
  it. It converges for every `0 <= e < 1`.
- Orbital plane: `x' = a (cos E - e)`, `y' = a sqrt(1 - e^2) sin E`.
- Ecliptic coordinates: `r = Rz(-N) Rx(-I) Rz(-w) r'`.

Units inside the model are SI: metres, radians, seconds. The origin is the Sun; the frame is
the mean ecliptic and equinox of J2000.

## Constants

Astronomical unit: 149 597 870 700 m, exact (IAU 2012 Resolution B2). The speed of light and
the solar radius are listed in `light-time.md`.

## Elements

Table 1 of JPL's "Approximate Positions of the Planets", value / rate per century.

| Element | Earth-Moon barycentre | Mars |
|---|---|---|
| a, au | 1.00000261 / 0.00000562 | 1.52371034 / 0.00001847 |
| e | 0.01671123 / -0.00004392 | 0.09339410 / 0.00007882 |
| I, deg | -0.00001531 / -0.01294668 | 1.84969142 / -0.00813131 |
| L, deg | 100.46457166 / 35999.37244981 | -4.55343205 / 19140.30268499 |
| w', deg | 102.93768193 / 0.32327364 | -23.94362959 / 0.44441088 |
| N, deg | 0.0 / 0.0 | 49.55953891 / -0.29257343 |

## Time scale of the simulation date

Simulation time is in seconds from J2000.0 (JD 2451545.0) on the ephemeris time scale,
JPL's T_eph, which that page equates with Barycentric Dynamical Time (TDB). The date shown on
the page is the TDB calendar date, in the proleptic Gregorian calendar, with days of 86 400 s.
The difference between TDB and civil time (UTC) is ignored. **The displayed precision is one
day.**

## Assumptions

- Two-body motion with elements fitted over 1800 to 2050. JPL notes that the elements are not
  a mean of anything; they are a best fit and are not valid outside that interval.
- No perturbations beyond what the linear rates absorb.
- The Earth-Moon barycentre stands in for the Earth. In the window the two are up to 4 942 km
  apart (JPL Horizons, target 3 from the geocentre, daily samples 2000 to 2050).
- Planets are points.

## Validity range

The page uses 2000-01-01 to 2050-01-01. The module accepts 1800-01-01 to 2051-01-01: the
extra year lets a signal sent just before 2050 be followed to its arrival, less than an hour
past the end of the fit.

## Limitations

- Nominal errors stated by JPL for 1800 to 2050: Earth-Moon barycentre 20 arcsec in
  longitude, 8 arcsec in latitude, 6 000 km in distance; Mars 40 arcsec, 2 arcsec,
  25 000 km. These are nominal figures, not maxima.
- Against JPL Horizons the Earth-Mars distance is wrong by up to 75 222 km (3 653 samples,
  every 5 days, 2000 to 2050; worst on 2005-07-13). The page shows distance to 0.1 million km.
- The model is not suitable for navigation, pointing or any use needing better than this.

## References

- E. M. Standish and J. G. Williams, "Approximate Positions of the Planets", JPL Solar System
  Dynamics, https://ssd.jpl.nasa.gov/planets/approx_pos.html
- JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api (DE441, mar099)
- NASA planetary fact sheets, https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html
  and https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html
- R. E. Deakin, "Solutions of Kepler's Equation", December 2017,
  http://www.mygeodesy.id.au/documents/Solutions%20of%20Keplers%20Equation.pdf. Example 3,
  p. 6, is used as a reference value. The paper attributes the example to another work; that
  attribution was not checked.
- IAU 2012 Resolution B2 (astronomical unit), in the resolutions of the XXVIII General
  Assembly, https://doi.org/10.1017/S1743921315005463

## Validation

| Quantity | Reference | Model | Tolerance | Test |
|---|---|---|---|---|
| Kepler's equation, M = 7 deg, e = 0.999 | E = 52.270261528 deg (Deakin, p. 6) | differs by 1.6e-12 rad | 1e-9 rad | `kepler.test.js` |
| Earth perihelion / aphelion | 147.095 / 152.100 million km | 147.0983 / 152.0982 | 10 000 km | `planets.test.js` |
| Mars perihelion / aphelion | 206.650 / 249.261 million km | 206.6549 / 249.2326 | 50 000 km | `planets.test.js` |
| Orbital period, Earth / Mars | 365.256 / 686.980 d | 365.25647 / 686.98222 | 0.005 d | `planets.test.js` |
| Equal areas in equal times | analytic | holds | relative 1e-9 | `kepler.test.js` |

Reasons for the tolerances: Earth 10 000 km is JPL's 6 000 km plus margin. Mars 50 000 km is
JPL's 25 000 km together with the fact sheet's own J2000 a and e, which give an aphelion about
32 000 km below the one it lists. The periods allow for the sheets' rounding and for the slow
motion of the perihelion, which a period measured from positions includes.

The Earth-Mars distance validation is in `light-time.md`.

## Slovak terminology

| English | Slovak |
|---|---|
| orbit | dráha, obežná dráha |
| distance | vzdialenosť |
| top view | pohľad zhora |

Draft, subject to the owner's copy pass.
