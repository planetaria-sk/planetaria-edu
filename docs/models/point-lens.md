# A point mass as a thin gravitational lens

Modules: `site/lib/physics/point-lens.js` (Einstein radius, images, magnification, images of a
round source) and `site/lib/physics/flat-cosmology.js` (distances of the far presets), on top of
`constants.js`; state in `site/lib/core/lens-state.js`; drawing in
`site/lib/render/lens-scene.js`. Used by SIM-008.

All sources on this page were opened on 2026-12-04.

## Equations

D_L, D_S and D_LS are angular diameter distances to the lens, to the source and from the lens to
the source; G M the gravitational parameter of the lens; beta the angle of a point of the source
from the lens, theta the angle of one of its images (references 1, eqs. 21 to 28).

- Einstein radius: `theta_E^2 = (4 G M / c^2) D_LS / (D_L D_S)`.
- Lens equation: `beta = theta - theta_E^2 / theta`.
- Two images, on the line through lens and source:
  `theta = (beta +- sqrt(beta^2 + 4 theta_E^2)) / 2`.
- Magnification of a point at `u = beta / theta_E`: the two images have
  `(u^2 + 2) / (2 u sqrt(u^2 + 4)) +- 1/2` in absolute value, together
  `(u^2 + 2) / (u sqrt(u^2 + 4))`.
- Deflection of light passing a mass at a distance b: `4 G M / (c^2 b)`.

### A source with a size

The source is a round disc of even surface brightness. Every point of its outline is mapped
through the lens equation, along its own direction from the lens, into one point of each image.
A lens keeps surface brightness, so the brightening shown is the area of the images over the area
of the source (reference 1, eq. 25). Beside the lens the outlines give two separate images; where
the disc covers the point behind the lens they are the outer and the inner edge of one ring, and
the area is their difference. Exactly behind the lens a disc of angular radius `r theta_E` is
brightened `sqrt(r^2 + 4) / r` times, which is finite, unlike the brightening of a point.

The outline starts with 360 points and is refined until neighbouring image points are no farther
apart than 0.04 theta_E. A disc edge nearer the lens than `1e-7 theta_E` is moved off it by that
much, because the point of the lens itself has no direction.

### Distances

The galaxy and cluster presets take their distances from redshifts in a flat universe with
`Omega_M = 0.3`, `Omega_Lambda = 0.7` and `H0 = 70 km/s/Mpc`, the cosmology both of their papers
use (references 4 and 5). Comoving distance `(c / H0) integral dz / E(z)` with
`E(z) = sqrt(Omega_M (1 + z)^3 + Omega_Lambda)` (reference 7, eqs. 14 and 15), by Simpson's rule
with 512 intervals; angular diameter distance between two redshifts, in a flat universe,
`(D_C2 - D_C1) / (1 + z2)` (reference 7, eqs. 18 and 19). The difference `D_S - D_L` is not
D_LS.

## Assumptions

- One point mass; the thin-lens approximation; small angles.
- A source of even surface brightness whose angular radius is 0.15 of the Einstein radius of the
  preset at its own mass. It does not change with the mass the learner sets.
- Nothing else along the line of sight.

## The presets

| Preset | Mass | Distances or redshifts | From | Published comparison |
|---|---|---|---|---|
| star | 0.3 solar masses | D_L = 4 kpc, D_S = 8 kpc | reference 3 | 550 microarcseconds, a typical event |
| galaxy | (1.86 +- 0.23)e12 solar masses, inside the ring | z = 0.581 and 1.165 | reference 4 | ring radius 2.16 +- 0.13 arcsec |
| cluster | (1.91 +- 0.27)e14 solar masses, inside 45 arcsec | z = 0.18 and 2 | references 5 and 6 | Einstein radius 47.0 +- 1.2 arcsec for z = 2 |

The mass of the galaxy was derived by its authors from the measured radius, so the agreement of
the radius checks the formula and the distances and is no prediction. The mass of the cluster
comes from a lensing model (reference 5) and the radius from another analysis (reference 6). The
learner's mass control multiplies the mass by 0.25 to 4, evenly in the logarithm.

## Time

The source crosses from 2 Einstein radii below the lens to 2 above in 20 s of real time, at a
steady rate, and the page starts it at 1 below. These are choices for viewing; the page says that
the time is not a real one. With reduced motion it steps through -2, -0.4, 0, 0.4 and 2.

## Drawing

- Side view: the source on the left, the lens in the middle, the observer on the right, and the
  two paths of light from the centre of the source. Angles are exaggerated by a factor that draws
  the Einstein radius of the preset as a slope of 0.16 (about 60 000 000, 15 000 and 720 times);
  distances along the view are not to scale.
- The path: straight lines far from the lens, joined by one smooth change of slope over 0.07 of
  the length of the view on each side of the lens. With H(t) = t^3 - t^4 / 2 integrating the
  smooth step of the slope, the straight parts have exactly the directions that the lens
  equation gives, at the exaggerated angles. The region of bending is drawn far wider than it is,
  and the page says so. A path
  that passes close to the lens turns over a narrower region, one sixth of the square of its
  angle in Einstein radii, as a share of the length, so that it stays clear of the mark of the
  lens; the mark shrinks where that is still needed. The lens is drawn halfway whatever the
  distances are, so the direction at the source end is that of the lens equation for the drawn,
  symmetric arrangement.
- Observer's view: the computed images and ring on a square patch of sky of 3.8 Einstein radii of
  the preset to each side of the lens, with a scale bar in arcseconds. It is a schematic, not
  what a telescope records. The stars are an illustration.

## Validity range

The module takes any positive mass, distances and source radius. The page offers three presets
and masses from a quarter to four times each. The source stays within 2 Einstein radii of the
preset at its own mass, which is up to 4 Einstein radii of the lightest lens and 1 of the
heaviest.

## Limitations

- A real galaxy or cluster is an extended, uneven mass: its images differ in number, shape and
  brightness from those of a point. The page states this at every preset.
- The mass of a preset is the mass inside the ring; the model puts it at a point.
- A real star as a source is far smaller than the disc drawn (reference 3), and the images of a
  star lens are typically not resolved; then only the brightening is observed.
- Light crosses the two paths in different times; no delay is computed.

## References

1. R. Narayan and M. Bartelmann, Lectures on Gravitational Lensing,
   <https://arxiv.org/abs/astro-ph/9606001>: eqs. 21 to 29; "gravitational light deflection
   preserves surface brightness".
2. C. M. Will, The Confrontation between General Relativity and Experiment,
   <https://arxiv.org/abs/1403.7377>: eq. 60, 1.7505 arcsec grazing the Sun.
3. B. S. Gaudi, Exoplanetary Microlensing, <https://arxiv.org/abs/1002.0332>: eq. 2.
4. M. Bettinelli et al., The Canarias Einstein Ring, <https://arxiv.org/abs/1605.03938>.
5. M. Limousin et al., Combining Strong and Weak Gravitational Lensing in Abell 1689,
   <https://arxiv.org/abs/astro-ph/0612165>.
6. D. Coe et al., The highest resolution mass map of galaxy cluster substructure to date without
   assuming light traces mass: LensPerfect analysis of Abell 1689,
   <https://arxiv.org/abs/1005.0398>.
7. D. W. Hogg, Distance measures in cosmology, <https://arxiv.org/abs/astro-ph/9905116>.
8. IAU 2015 Resolution B2, <https://arxiv.org/abs/1510.06262>, note 4: the parsec.

## Validation

Reference values are independent of the model code (`tests/unit/physics/point-lens.test.js`,
`flat-cosmology.test.js`, `tests/unit/core/lens-state.test.js`).

| Quantity | Reference | Measured | Tolerance | Reason |
|---|---|---|---|---|
| deflection grazing the Sun | 1.7505 arcsec (2) | 1.751190 arcsec | 0.1 % | the review's solar radius and mass differ slightly from ours |
| Einstein radius, 1 solar mass, D = 10 kpc | 0.902 mas, printed "0.9" (1) | within | 1 % | printed to one figure |
| the same, 1e11 solar masses, D = 1 Gpc | 0.902 arcsec, printed "0.9" (1) | within | 1 % | printed to one figure |
| images at u = 1 | the golden ratio and minus its inverse (1, eq. 24) | equal | 1e-14 | rounding of double arithmetic |
| source centred behind a lens, very small | a ring of radius theta_E | within | 1e-5 theta_E | the source has a radius of 1e-6 |
| magnification of a point at u = 1 | 3 / sqrt 5 = 1.3416, printed 1.34 (1, eqs. 28, 29) | equal | 1e-15 | rounding of double arithmetic |
| magnification far from the lens (u = 100) | tends to 1 | within 1e-7 | 1e-7 | the excess falls as 2 / u^4 |
| small source (radius 0.01) at u = 0.5, 1, 2 | the point formula | within | 0.1 % | size of the source and the polygon |
| disc centred behind the lens | `sqrt(r^2 + 4) / r` | within | 0.05 % | area of a polygon for a curve |
| outline points mapped back | the outline of the source | within | 1e-10 | rounding of double arithmetic |
| comoving distance, matter alone | closed form | within | 1e-9 | Simpson's rule |
| 1 arcsec at z = 0.18 | 3.035 kpc (5) | within | 0.1 % | printed to four figures |
| D_L, D_S, D_LS for z = 0.581, 1.165 | 951, 1192, 498 Mpc/h (4) | 1358.28, 1702.87, 710.98 Mpc | 0.2 % | printed in whole Mpc/h |
| star preset | 550 microarcseconds (3) | 552.6 | 1 % | printed to two figures |
| galaxy preset | 2.16 arcsec (4) | 2.1578 arcsec | 0.5 % | the mass was derived from this radius: rounding only |
| cluster preset | 47.0 +- 1.2 arcsec (6) | 46.16 arcsec | 3 % | the uncertainty of the radius (2.6 %); the mass is uncertain by 14 % |

Brightening of the disc of the page (radius 0.15) at u = 0, 0.15, 1 and 2: 13.37, 8.55, 1.345 and
1.061.

## Slovak terminology

| English | Slovak |
|---|---|
| gravitational lens | gravitačná šošovka |
| Einstein radius, Einstein ring | Einsteinov polomer, Einsteinov prstenec |
| image | obraz |
| arc | oblúk |
| brightening | zjasnenie |
| microlensing | mikrošošovkovanie |
| redshift | červený posuv |
| galaxy cluster | kopa galaxií |
