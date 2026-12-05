# Classical Cepheids and distance

Model: `site/lib/physics/cepheid.js`. Used by SIM-007 (`site/simulations/cepheids-and-distance/`).
Visual magnitudes (band V). SI units inside: periods in seconds, distances in metres.

## Equations

Mean absolute magnitude of a classical Cepheid of period P:

    M = -4.05 - 2.43 (log10 P - 1),   P in days

Brightness and distance:

    F = L / (4 pi d^2)
    m - M = 5 log10(d / 10 pc)
    F_a / F_b = 10^(-0.4 (m_a - m_b))

For two stars of one luminosity (equal periods) only:

    d_b / d_a = sqrt(F_a / F_b) = 10^((m_b - m_a) / 5)

Light curve. With the phase u in [0, 1), 0 at maximum light:

    m(u) = <m> + s(x0 + 2 pi u) + c
    s(x) = sum over k = 1..4 of A1 R_k1 sin(k x + phi_k1)

x0 is the angle at which s is smallest (brightest), found numerically. The constant c makes the
mean of the flux 10^(-0.4 (s + c)) over a period equal to 1, so that `<m>` is the magnitude of the
mean flux (intensity mean), which the calibration gives. c is about 0.027 mag.

| Term | R_k1 = A_k / A1 | phi_k1 = phi_k - k phi_1, rad |
|---|---|---|
| k = 1 | 1 | 0 |
| k = 2 | 0.345 | 3.306 |
| k = 3 | 0.146 | 5.891 |
| k = 4 | 0.028 | 5.656 |

A1 = 0.322 mag (the star U Aquilae, period 7.024 d).

## The shape series is summed with sines

The source writes its series (equation 2) with cosines. Its tabulated phases do not give the
shape of a Cepheid when read so: the curve of U Aquilae would be nearly symmetric (it would rise
from minimum to maximum light in 46 % of the period, with a range of 0.745 mag). Read as a sine
series it rises in 30.8 % of the period with a range of 0.765 mag. The General Catalogue of
Variable Stars 5.1, an independent source, gives for U Aquilae a rise of 26 % of the period and a
range from V 6.03 to 6.83 (0.80 mag). The model uses the sine series. This is a reading of the
source made here, not a statement of its authors; an erratum or a statement of the convention
would settle it.

## Assumptions

- Both stars are model stars. Their mean magnitudes follow the relation exactly: the scatter of
  real stars about it is stated on the page and not drawn.
- Fundamental-mode classical Cepheids. Overtone pulsators lie about 0.4 mag above the relation at
  a given period and are not modelled.
- No interstellar extinction.
- One shape and one range of light curve for every period. Real Cepheids differ in both.
- Both stars are at maximum light at the start of a run.
- The mean magnitude is the magnitude of the mean flux.

## Validity

- The calibration was found from ten Galactic Cepheids with an average [Fe/H] of 0.02 and periods
  from 3.72819 to 35.551341 days. The page allows 2 to 60 days and says when a period lies outside
  the sample: there the relation is extrapolated.
- Distances from 500 pc to 20 kpc, a range of the page and not of the relation.

## Limitations

- Coefficient errors: zero point 0.02, slope 0.12; scatter of the residuals 0.10 mag. The page
  shows values to 0.01 mag, finer than the relation is known, so that the arithmetic of the
  distance modulus can be followed.
- Other bands, extinction, metallicity effects and the colour of the stars are left out.
- Relativistic and cosmological effects play no part at these distances.

## The page: drawn brightness, scales and units

- Drawn brightness of a point of the sky: x / (1 + x) with x = sqrt(F / F7), F7 the flux of a
  star of magnitude 7. It is the opacity of one fixed shape, strictly monotonic in the flux and
  never full. A screen cannot show the true range: between the faintest and the brightest setting
  of the page the flux differs by a factor of about 90 000.
- Chart: apparent magnitude 4 to 12, which holds every preset; widened to whole magnitudes, and
  said so, only when a slider takes a curve outside. The axis follows the settings, never the
  time.
- The view with distances: logarithmic axis from 0.5 to 20 kpc; the observer stands left of a
  break in it. Markers have one size.
- Table: distance in kpc to 2 decimals, period in days to 1, magnitudes and the distance modulus
  to 2, ratios of B to A to three figures.

## Slovak terminology

| English | Slovak used on the page |
|---|---|
| classical Cepheid | klasická cefeida |
| period-luminosity relation | vzťah periódy a žiarivého výkonu |
| luminosity | žiarivý výkon |
| flux | tok žiarenia |
| apparent / absolute magnitude | zdanlivá / absolútna hviezdna veľkosť |
| distance modulus | modul vzdialenosti |
| light curve | svetelná krivka |
| metallicity | kovovosť |
| interstellar dust | medzihviezdny prach |
| light echo | svetelná ozvena |
| overtone pulsator | cefeida pulzujúca vo vyššom tóne |

## References

All opened 2026-12-05.

1. G. F. Benedict, B. E. McArthur, M. W. Feast et al., "Hubble Space Telescope Fine Guidance
   Sensor Parallaxes of Galactic Cepheid Variable Stars: Period-Luminosity Relations",
   Astronomical Journal 133, 1810 (2007), arXiv:astro-ph/0612465, opened 2026-12-05 as
   <https://ar5iv.labs.arxiv.org/html/astro-ph/0612465>. Used: Table 12 (column B07, band V),
   Table 2 (periods), Table 11 (delta Cephei), section 6 (scatter, overtones, metallicity). Its
   erratum (DOI 10.1086/518437) corrects only the list of references.
2. V. Hocde, R. Smolec, P. Moskalik, O. Ziolkowska, R. Singh Rathour, "Metallicity estimation of
   MW, SMC and LMC classical Cepheids from the shape of the V- and I-band light curves",
   Astronomy & Astrophysics 671, A157 (2023), arXiv:2301.00229, opened 2026-12-05 as
   <https://arxiv.org/html/2301.00229>. Used: equation 2, the Fourier parameters of U Aql.
3. General Catalogue of Variable Stars 5.1, VizieR B/gcvs, entry U Aql,
   opened 2026-12-05 at
   <https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=B/gcvs/gcvs_cat&GCVS=U%20Aql&-out.all>.
4. P. Kervella, H. E. Bond, M. Cracraft et al., "The long-period Galactic Cepheid RS Puppis.
   III. A geometric distance from HST polarimetric imaging of its light echoes", Astronomy &
   Astrophysics 572, A7 (2014), arXiv:1408.1697, opened 2026-12-05.
5. L. Breuval, C. D. Huang, A. G. Riess, "The Legacy of Henrietta Leavitt: A Re-analysis of the
   First Cepheid Period-Luminosity Relation", Publications of the Astronomical Society of the
   Pacific 137 (2025), arXiv:2502.17438, opened 2026-12-05. Used for the history of 1912: 25
   variables of the Small Magellanic Cloud; it also records that studies have taken all Cepheids of
   that cloud to be at one distance, the premise of the sentence on the page.
6. NASA, "Hubble Views the Star That Changed the Universe" (2011),
   <https://science.nasa.gov/missions/hubble/hubble-views-the-star-that-changed-the-universe>,
   opened 2026-12-05. Used for the history of 1923: the star V1 in Andromeda, period 31.4 days.

## Validation

Tests: `tests/unit/physics/cepheid.test.js`, `tests/unit/core/cepheid-state.test.js`.

| Quantity | Expected | Source | Tolerance and its reason | Model |
|---|---|---|---|---|
| Flux ratio at double distance, equal period | 1/4 | inverse-square law | floating point | 0.25000 |
| Magnitude difference at tenfold distance | 5 mag | distance modulus | floating point | 5.00000 |
| Distance ratio from the flux ratio, equal period | sqrt(F_A / F_B) | SIM-007.5 | floating point | sqrt(F_A / F_B) within 1e-12 |
| M at 10 d and at 100 d | -4.05, -6.48 | reference 1, relation evaluated by hand | floating point | -4.05, -6.48 |
| M of delta Cephei, 5.36627 d | -3.47 +- 0.11 | reference 1, Table 11 (a star of the sample: a consistency check) | the uncertainty of that star | -3.393 |
| Distance of RS Puppis from period and mean magnitude | 1910 +- 80 pc, light echoes | reference 4; <V> = 7.119, E(B-V) = 0.457, R_V = 3.1 | 0.32 mag in the distance modulus, two combined uncertainties: scatter 0.10, slope 0.12 over 0.62 decades, measured distance 0.09, zero point and reddening 0.04 | 1782 pc, -0.15 mag (-6.7 %) |
| Rise from minimum to maximum light of the shape, U Aql | 26 % of the period | reference 3 | 0.07 of the period: four harmonics against all observations of a catalogue; measured difference 0.048 | 30.8 % |
| Range of the shape, U Aql | 0.80 mag | reference 3 | 0.05 mag: the same reasons; measured difference 0.035 mag | 0.765 mag |
| Amplitude ratios and phase differences of the shape | the table above | reference 2 | floating point | the same numbers |
| Mean flux over a period relative to the flux of the mean magnitude | 1 | definition | 1e-9 | 1 within 1e-9 |

The period of RS Puppis (41.5 d) lies a little beyond the sample of the calibration. Without its
extinction of 1.42 mag the same arithmetic would put it at about 3420 pc.
