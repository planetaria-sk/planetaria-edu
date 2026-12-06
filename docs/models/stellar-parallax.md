# Stellar parallax

Modules: `site/lib/physics/parallax.js` (parallax angle, apparent offset, yearly path, limit of an
instrument) and `site/lib/physics/parallax-data.js` (the real stars and the instruments), on top of
`constants.js`; state in `site/lib/core/parallax-state.js`; drawing in
`site/lib/render/parallax-scene.js`. Used by SIM-013.

All sources on this page were opened on 2026-12-05.

## Equations

d is the distance of the star, beta its ecliptic latitude, theta the heliocentric ecliptic
longitude of the Earth minus the ecliptic longitude of the star, r = 1 au.

- Parallax angle: `tan p = r / d`. In arcseconds and parsecs `p = 1 / d`, from the definition of
  the parsec, 648000 / pi au (reference 1); the difference to the tangent is below 1e-10 of p
  over the whole range of the page.
- Apparent offset: the direction from the Earth to the star relative to the direction from the
  Sun to it, in the plane tangent to the sky. With `q = r / d` and
  `w = 1 - q cos theta cos beta`: towards increasing ecliptic longitude (east)
  `x = -q sin theta / w`, towards the north pole of the ecliptic
  `y = q cos theta sin beta / w`.
- Over a year the path is an ellipse of semi-axes p and `p |sin beta|`: a line for a star in the
  plane of the ecliptic, a circle for one at its pole.
- Between two positions half a year apart at right angles to the star (theta = 90 and 270
  degrees) the direction differs by 2 p.
- Limit of an instrument of typical parallax uncertainty sigma: the smallest parallax it measures
  is `10 sigma` and the greatest distance `1 au / tan(10 sigma)`. A distance is shown as
  measurable when `p >= 10 sigma`.
- Light year: `c x 365.25 x 86400 s = 9 460 730 472 580 800 m` (reference 9).
- Ecliptic latitude of a catalogue position: `sin beta = sin dec cos eps - cos dec sin eps
  sin ra`, with eps = 23.43928 degrees (reference 10).
- Comparison of scale: on a drawing with an orbit of radius 1 cm the star lies `d / au`
  centimetres from the Sun: 2.7 km for the nearest star, 21 000 km at 10 000 pc.

## Assumptions

- The Earth goes round a circle of radius 1 au at a steady rate. Its eccentricity (0.01671123 for the Earth-Moon
  barycentre, JPL "Approximate Positions of the Planets", Table 1, opened 2026-12-05) would change
  the distance of the Earth from the Sun, and with it the shift, by under 2 % (calculated) and is
  not drawn.
- The star does not move: no proper motion, no motion in a double star.
- The background stars are at no measurable parallax. They are an illustration.
- The Sun is the point from which the "true" direction is counted; the observer is at the centre
  of the Earth.

## The rule of the limits and the instruments

One rule for all four: the distance at which the typical published uncertainty of a parallax is
one tenth of the parallax. Where a source gives a range, the larger value is used; where it gives
several samples, the larger typical value.

| Instrument | sigma used | The sentence or table entry | Reference | Smallest p | Distance |
|---|---|---|---|---|---|
| optical telescopes on the ground | 1.14 mas | "The mean error on the parallax for the CTIOPI sample is 1.14 mas." (the next sentence: "The mean error on the parallax for the NOFS sample is 0.49 mas, or roughly a factor of two better than that for CTIOPI.") | 2 | 11.4 mas | 87.7 pc, 286 ly |
| Hipparcos | 0.97 mas | Table 2: "Median σπ 0.97 mas", with the footnote "for Hp ≤ 9 mag" | 3 | 9.70 mas | 103 pc, 336 ly |
| Hubble Space Telescope | 0.045 mas | "The distances are 1.7--3.6 kpc with a mean precision of 45 microarcseconds and a best of 29 microarcseconds (SNR = 14)." | 4 | 0.450 mas | 2 220 pc, 7 250 ly |
| Gaia | 0.03 mas | "The median uncertainty in parallax and annual proper motion is 0.02-0.03 mas at magnitude G = 9 to 14, and around 0.5 mas at G = 20." (Early Data Release 3) | 5 | 0.300 mas | 3 330 pc, 10 900 ly |

What the figures are: typical values of particular samples (white dwarfs for the ground, bright
stars for Hipparcos, seven long-period Cepheids measured by spatial scanning for Hubble, stars of
G = 9 to 14 for Gaia). A particular star can do worse: the Gaia DR3 error of delta Cephei is
0.15 mas, five times the typical value. Radio interferometry on the ground does far better,
"parallaxes for sources across the Milky Way are being measured with ~10 uas accuracy"
(reference 6); it measures radio sources and is not one of the four presets.

## The preset stars

| Star | Parallax (mas) | RA, Dec (degrees) | Catalogue entry | Reference |
|---|---|---|---|---|
| Proxima Centauri | 768.0665 +- 0.0499 | 217.39232147, -62.67607512 | Gaia DR3 5853498713190525696 | 7 |
| 61 Cygni A | 285.9949 +- 0.0599 | 316.74847929, 38.76386245 | Gaia DR3 1872046609345556480 | 7 |
| Vega | 128.93 +- 0.55 | 279.23410832, 38.78299311 | HIP 91262 | 8 |
| delta Cephei | 3.5551 +- 0.1475 | 337.29288465, 58.41520817 | Gaia DR3 2200153454733285248 | 7 |
| RS Puppis | 0.5693 +- 0.0172 | 123.26754647, -34.57851289 | Gaia DR3 5546476927338700416 | 7 |

The positions serve only for the ecliptic latitude, so their epoch does not matter at the shown
precision. A ground telescope and Hipparcos cannot measure delta Cephei or RS Puppis under the
rule; Hubble and Gaia can.

## Time and controls

A year takes 12 s of real time, one month a second, counted from the position of the Earth towards
the star as seen from the Sun; it is no calendar date. The page opens a quarter of the year in.
With reduced motion it steps through 0, 3, 6, 9 and 12 months. The distance is set evenly in its
logarithm from the nearest preset (1.302 pc) to 10 000 pc.

## Precision shown

Star values to three significant figures. The limits of the instruments, and the smallest
parallax, to two (88, 100, 2 200 and 3 300 pc): the precisions they rest on are published to one
to three figures. The table of instruments below gives the calculated values.

## Drawing

- View from above, from the north pole of the ecliptic: the Sun, the orbit, the Earth, the star
  straight above the Sun, the line of sight from the Earth through the star to a band of distant
  stars. The star is drawn at a height that grows with the logarithm of its distance, far nearer
  than it is, so the angles are far too large. The view does not show the ecliptic latitude. A
  second star stands on the same line from the Sun.
- Telescope view: the offset to one scale in both directions, north of the ecliptic up, east to
  the left. Without magnification the half width of the field is 2 arcsec; it is magnified in
  powers of ten, the largest that keeps the greatest parallax shown within 0.45 of the half
  width, and the factor is written in the view. The scale bar is half the half width: 1 arcsec,
  0.1, 0.01 or 0.001 arcsec. A second star is drawn below the first, at the same scale.
- Uncertainty: a disc of radius sigma around each star at the same scale, in the colour of the
  star at 50 per cent opacity with a thin outline, the star then drawn as a small point of 1.5 px
  radius. Where the disc would be under 3 px, it is left out, the
  star is drawn at its usual size and a sentence says that the uncertainty is smaller than the
  mark of the star.

## Validity range

The module takes any distance beyond 1 au and any latitude. The page offers 1.302 to 10 000 pc.

## Limitations

- A real star also moves across the sky (proper motion); a measurement has to separate that motion
  from the parallax.
- What a telescope measures is the offset against reference objects with their own small
  parallaxes, from many observations; the page shows the geometry only.
- One typical figure stands for each instrument; the real precision depends on the brightness and
  colour of the star and on the number of observations.

## References

1. IAU 2015 Resolution B2, <https://arxiv.org/abs/1510.06262>, note 4: "The parsec is defined as
   exactly (648 000/π) au".
2. J. P. Subasavage et al., 2017, Solar Neighborhood XXXIX: parallaxes of white dwarfs,
   <https://arxiv.org/abs/1706.00709>.
3. M. A. C. Perryman et al., 1997, The Hipparcos Catalogue, A&A 323, L49,
   <https://adsabs.harvard.edu/pdf/1997A%26A...323L..49P>.
4. A. G. Riess et al., 2018, New parallaxes of Galactic Cepheids from spatially scanning the
   Hubble Space Telescope, <https://arxiv.org/abs/1801.01120>.
5. L. Lindegren et al., Gaia Early Data Release 3: the astrometric solution,
   <https://arxiv.org/abs/2012.03380>.
6. M. J. Reid and M. Honma, Microarcsecond radio astrometry, <https://arxiv.org/abs/1312.2871>.
7. VizieR, catalogue I/355/gaiadr3, <https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/355/gaiadr3>.
8. VizieR, catalogue I/239/hip_main, <https://vizier.cfa.harvard.edu/viz-bin/VizieR?-source=I/239/hip_main>.
9. JPL Solar System Dynamics, Astrodynamic Parameters, <https://ssd.jpl.nasa.gov/astro_par.html>:
   "Julian year, 365.25 d", day 86400 s, speed of light 299792458 m/s.
10. JPL Solar System Dynamics, Approximate Positions of the Planets,
    <https://ssd.jpl.nasa.gov/planets/approx_pos.html>: obliquity at J2000.
11. M. J. Reid and K. M. Menten, 2020, The first stellar parallaxes revisited,
    <https://arxiv.org/abs/2009.11913>: "In 1838, Friedrich Wilhelm Bessel published two papers
    reporting what has generally been considered to be the first highly significant measurement of
    the distance to a star"; 61 Cygni, 0.314 +- 0.020 arcsec against 0.28615 arcsec from Gaia.

## Validation

Reference values are independent of the model code (`tests/unit/physics/parallax.test.js`,
`tests/unit/core/parallax-state.test.js`).

| Quantity | Reference | Measured | Tolerance | Reason |
|---|---|---|---|---|
| parallax at 1 pc | 1 arcsec (definition, 1) | 1 - 7.8e-12 arcsec | 1e-11 | the tangent of the exact relation |
| 1 pc in au | 648000 / pi = 206264.80624709636 (1) | equal | 1e-14 | rounding of double arithmetic |
| 1 pc in metres | 3.085677581e16 m (1) | 3.0856775814914e16 | 1e-9 | printed to ten figures |
| light year | 9 460 730 472 580 800 m (9, calculated) | equal | 0 | exact product |
| p against 1/d, 1.302 to 10 000 pc | 1 / d | within 4.6e-12 | 1e-10 | the tangent |
| offset a quarter year in | -p along the ecliptic | within 2.3e-16 | 1e-6 | first order of the projection, q = 1e-6 |
| offset against the two position vectors | computed in the test | within 1.7e-10 | 1e-9 | rounding |
| axis ratio of the path at 0, 12, 30, 61.7, -44.8, 90 degrees | sin of the latitude | 3.6e-13 at worst | 5e-6 | sampling of the path and the second order |
| angle between sight lines six months apart | 2 p | within 2.3e-16 | 1e-10 | the third order of the arctangent |
| parallax of each preset | the catalogue digits (7, 8) | 768.0665, 285.9949, 128.93, 3.5551, 0.5693 mas | 1e-9 mas | conversion to radians and back |
| nearest preset | about 4 ly (requirement) | 4.246 ly | 4.2 to 4.3 | the requirement gives it roughly |
| limits of the four instruments | 10 sigma of references 2 to 5 | 87.7193, 103.0928, 2222.222, 3333.333 pc | 1e-6 | rounding of the printed values here |
| comparison of scale, nearest star | 1.30197 pc = 268 549 au, so 2 685.5 m | 2 685.51 m | 1e-4 | five figures |
| latitude of the ecliptic pole and of the equator at 6 h | 90 degrees, minus eps | equal in double arithmetic | 1e-7, 1e-12 | rounding near the pole |

## Slovak terminology

| English | Slovak |
|---|---|
| parallax, stellar parallax | paralaxa, paralaxa hviezd |
| arcsecond, milliarcsecond | uhlová sekunda, uhlová milisekunda (mas) |
| parsec | parsek (pc) |
| light year | svetelný rok (sv. r.) |
| ecliptic latitude | ekliptikálna šírka |
| line of sight | zorná priamka |
| measurement uncertainty | neistota merania |
| magnification | zväčšenie |
| ellipse, circle, line segment | elipsa, kružnica, úsečka |
