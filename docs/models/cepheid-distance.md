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

## The convention of the phases: a sine series

The source of the parameters (reference 2) prints its series (equation 2) with cosines. Its
tabulated phase differences belong to a SINE series, and the model sums sines. Checked 2026-12-05:

- **The printed formula, taken literally.** m(t) = A0 + sum A_k cos(k w t + phi_k) is in
  magnitudes, where larger means fainter. With the tabulated values of U Aquilae the rise from
  minimum light (largest m) to maximum light (smallest m) then takes 46 % of the period, with a
  range of 0.745 mag: not the short rise of a Cepheid. The direction of magnitudes does not
  explain the difference.
- **A second source that states its convention.** Reference 7 fits
  m(t) = m0 + sum A_i sin(i w (t - t0) + phi_i), "a sine Fourier series", to the V light curves of
  Galactic Cepheids from the photometry of Berdnikov (2008), which reference 2 also names for
  U Aql. Both define phi_k1 = phi_k - k phi_1.

| U Aql, band V | A1, mag | R21 | R31 | phi21, rad | phi31, rad |
|---|---|---|---|---|---|
| Reference 2 (printed with cosines) | 0.322 | 0.345 | 0.146 | 3.306 | 5.891 |
| Reference 7 (stated sine series) | 0.32196 | 0.33818 | 0.13589 | 3.292 | 5.910 |
| The same curve as a cosine series | | | | 4.863 | 2.768 |

- **The offset between the conventions.** Since sin(x) = cos(x - pi / 2), a phase difference of a
  cosine series is that of the sine series plus (k - 1) pi / 2: pi / 2 for phi21, pi for phi31,
  3 pi / 2 for phi41. The table of reference 2 agrees with the sine series to 0.014 and 0.019 rad
  and is far from the cosine values. It follows the sine convention. Reference 7 tabulates no
  phi41; the model takes that of reference 2 in the same convention (R41 = 0.028).

Read so, U Aquilae rises in 30.8 % of its period with a range of 0.765 mag (its first three terms
alone: 30.0 %; those of reference 7: 30.4 %). The General Catalogue of Variable Stars 5.1
(reference 3) gives 26 % and a range from V 6.03 to 6.83 (0.80 mag). No erratum of reference 2
was seen.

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

## The places of the distance map (2026-12-06)

Distances of the three places of the map of SIM-007, with their uncertainty as published. The
abstract pages of arXiv were read as text on 2026-12-06; the words are exactly as printed:

- Small Magellanic Cloud, the place of Leavitt's stars, Graczyk et al. 2020, ApJ, arXiv:2010.08754:
  "We derive a distance to the SMC center of D_SMC=62.44 +/- 0.47 (stat.) +/- 0.81 (syst.) kpc".
- Andromeda galaxy, Riess, Fliri and Valls-Gabaud 2012, ApJ 745, 156, arXiv:1110.3769: "we measure
  a distance to M31 of mu_0=24.42 +/- 0.05 (statistical) +/- 0.03 (systematic), 765 +/- 28 kpc";
  the abstract does not say what the 28 kpc is, and it is kept as published.
- Galactic centre from the Sun, GRAVITY Collaboration 2019, A&A 625, L10, arXiv:1904.05721: "R0 =
  8178 +- 13(stat.) +- 22(sys.) pc".

The Large Magellanic Cloud (Pietrzynski et al. 2019, arXiv:1903.08096: 49.59 +/- 0.09 (statistical)
+/- 0.54 (systematic) kiloparsecs) is not drawn and not used: Leavitt's 25 stars of 1912 were in the
Small Cloud (reference 5), and the middle place of the map is that one. The Milky Way's disc is a
drawing limit (25 kpc), not a measured size.

The chart of the two light curves is broken into two bands, one for each star, when the mean
apparent magnitudes differ by more than 3 mag: each band spans 2 mag, so that the scale in
magnitudes per px is the same in both, and the difference of the means is written in the gap. The
bands start at the whole magnitude below the brightest the star gets, and never change with time.

The validation row for Hubble's star V1 is left out: no opened source states a mean apparent
magnitude of V1 (one paper, Templeton et al. 2011, arXiv:1111.0262, has "V~19.4" without saying
it is a mean, and Hubble's maximum of 18.2 is photographic), so the page's relation is not
compared with the distance of Andromeda through V1.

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
7. A. Bhardwaj, S. M. Kanbur, H. P. Singh, L. M. Macri, C.-C. Ngeow, "On the variation of Fourier
   parameters for Galactic and LMC Cepheids at optical, near-infrared and mid-infrared
   wavelengths", Monthly Notices of the Royal Astronomical Society 447, 3342 (2015),
   arXiv:1412.4891, opened 2026-12-05 as <https://ar5iv.labs.arxiv.org/html/1412.4891>; its
   catalogue VizieR J/MNRAS/447/3342, table2a, entry U Aql, opened 2026-12-05 at
   <https://vizier.cfa.harvard.edu/viz-bin/asu-tsv?-source=J/MNRAS/447/3342&-out.all&-out.max=2000>.
   Used: equation 1 and the V-band parameters, for the convention of the phases.

H. S. Leavitt and E. C. Pickering, Harvard College Observatory Circular 173 (1912), ADS bibcode
1912HarCi.173....1L, was asked for again on 2026-12-05
(<https://ui.adsabs.harvard.edu/abs/1912HarCi.173....1L/abstract>): HTTP 202 with an empty body.
Nothing of it was read, so the page quotes nothing from it and the history of 1912 rests on
reference 5.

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
| The shape of U Aql against a stated sine series | A1 0.32196, R21 0.33818, R31 0.13589, phi21 3.29238, phi31 5.90958 | reference 7 | two fits of different order: 0.001 mag, 0.012, 0.025 rad | 0.322, 0.345, 0.146, 3.306, 5.891 |
| Amplitude ratios and phase differences of the shape | the table above | reference 2 | floating point | the same numbers |
| Mean flux over a period relative to the flux of the mean magnitude | 1 | definition | 1e-9 | 1 within 1e-9 |

The period of RS Puppis (41.5 d) lies a little beyond the sample of the calibration. Without its
extinction of 1.42 mag the same arithmetic would put it at about 3420 pc.
