# Rotation curve of the galaxy NGC 3198

Code: `site/lib/physics/galaxy-rotation.js`, `site/lib/core/galaxy-state.js`. Used by SIM-012.

## Equations

The model has two parts: the visible matter as a thin exponential disc, and a spherical halo of
dark matter. There is no bulge, and the gas is not a part of its own.

- Disc of total mass `M` and scale length `h`, circular speed in its plane (Freeman 1970):
  `v_d(r)^2 = 4 pi G S0 h y^2 [I0(y) K0(y) - I1(y) K1(y)]`, `y = r / 2h`,
  `S0 = M / (2 pi h^2)`.
- Mass of the disc inside `r`: `M (1 - (1 + r/h) exp(-r/h))`.
- `I_n(x)` and `K_n(x)` are the modified Bessel functions, computed from their integrals
  (DLMF 10.32.E3 and 10.32.E9) by the trapezoidal rule.
- Density of the halo (equation 1 of the paper): `rho(r)` proportional to
  `[(a/R0)^g + (r/R0)^g]^-1`, so `rho(r) = rho(R0) (a^g + R0^g) / (a^g + r^g)`.
- Mass of the halo inside `r`: `4 pi` times the integral of `rho r^2`, by Simpson's rule, times
  the amount of dark matter chosen on the page.
- Speed of the halo alone: `v_h = sqrt(G M_h(<r) / r)`. Both parts: `v^2 = v_d^2 + v_h^2`.
- Orbit of a marker: period `2 pi r / v`, angle `v t / r`.
- Share of dark matter: `M_h / (M_h + M_d)` inside 30 kpc.
- Planets of the comparison: published mean distances and speeds; the curve is
  `v = sqrt(G M_sun / r)`.

## Parameters

From van Albada et al. (1985), the fit of its Figure 4: the heaviest disc with which the halo
keeps a plausible shape (a disc reaching 150 km/s, the strict limit, would need a halo with a
hollow centre; the authors took 140 km/s).

| Quantity | Value |
|---|---|
| Distance of the galaxy | 9.2 Mpc (Hubble constant 75 km/s per Mpc) |
| Mass of the disc | 3.1e10 solar masses |
| Scale length of the disc | 60 arcsec = 2.68 kpc |
| `a`, `g` of the halo | 8.5 kpc, 2.1 |
| Density of the halo at `R0` = 8 kpc | 0.0040 solar masses per cubic parsec |

The parsec is exactly 648000/pi au (IAU 2015 Resolution B2). `G M_sun` and the au are those of
`constants.js`.

## Assumptions

- Circular orbits in one plane; the disc is thin, the halo spherical.
- Orientation, distance and light profile of the galaxy are those the paper adopted.
- The slider multiplies the density of the halo everywhere by one number. The shape of the halo
  and the disc do not change.

## Validity

0 to 30 kpc. The measured curve covers 0.25 to 11 arcmin, 0.67 to 29.5 kpc; the published fit
is drawn over those distances only.

## Limitations

- The fit is one of the fits the observations allow. A lighter disc with a different halo
  matches them too (the paper gives core radii of 1.7 to 12.5 kpc), so the share of dark matter
  is not fixed by these data.
- All distances and masses depend on the adopted distance of the galaxy.
- Multiplying the halo is a device of the page for exploring; only the amount 1 is a fit.
- Spiral arms, a bulge and the pull of the gas as a part of its own are left out.
- The stars of the galaxy view are an illustration spread like the light of the disc.

## References

- T. S. van Albada, J. N. Bahcall, K. Begeman, R. Sancisi, "Distribution of dark matter in the
  spiral galaxy NGC 3198", Astrophysical Journal 295, 305 (1985),
  https://articles.adsabs.harvard.edu/pdf/1985ApJ...295..305V, opened 2026-12-04.
- K. C. Freeman, "On the disks of spiral and S0 galaxies", Astrophysical Journal 160, 811
  (1970), https://articles.adsabs.harvard.edu/pdf/1970ApJ...160..811F, opened 2026-12-04: the
  source of the disc formula (equations 10 and 12, a disc of no thickness), with the greatest
  speed at 2.151 `h`, there 0.623 `(G M / h)^0.5`. The formula as computed here, also by the
  power series of DLMF, gives 2.150 `h` and 0.6221, for this disc 138.8 km/s, which agrees with
  the 140 km/s and with Figure 4 of the paper above. That paper cites Freeman for the thin
  exponential disc, prints no formula and puts the peak at 2.2 `h`.
- NIST Digital Library of Mathematical Functions, https://dlmf.nist.gov/10.32,
  https://dlmf.nist.gov/10.25.E2, https://dlmf.nist.gov/10.31.E2,
  https://dlmf.nist.gov/10.28.E2, opened 2026-12-04.
- IAU 2015 Resolution B2, https://arxiv.org/abs/1510.06262, opened 2026-12-04.
- NASA NSSDC, Planetary Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/, opened
  2026-12-04.
- NASA, "Sun: Facts", https://science.nasa.gov/sun/facts/, opened 2026-12-04: the Sun accounts
  for 99.8 % of the mass of the Solar System.
- NASA, "Dark Matter", https://science.nasa.gov/dark-matter/, opened 2026-12-04.
- CERN, "Dark matter", https://home.cern/science/physics/dark-matter, opened 2026-12-04.

## Validation

| Reference | Expected | Computed | Tolerance and reason |
|---|---|---|---|
| Planet speeds from `sqrt(G M_sun / r)` | NASA fact sheet | all eight agree | 1.5 %: the orbits are not circles, the values are rounded |
| Peak of the disc alone | at 2.15 `h`; 140 km/s (the paper) | 5.76 kpc, 138.8 km/s | 1.5 km/s: the paper rounds |
| Peak of the disc alone, in units of `h` and `(G M / h)^0.5` | 2.151 and 0.623 (Freeman) | 2.150 and 0.6221 | 0.002 and 0.001: one or two units of the last printed figure |
| Disc far out (200 kpc) | speed around a point of its mass | agrees | 0.5 % |
| Halo far out | mass grows as `r^0.9`, speed falls slowly | agrees | limit of the density law |
| Halo / disc mass inside 11.3, 15.9, 30 kpc | 0.8, 1.5, 3.9 (the paper) | 0.82, 1.48, 3.94 | 0.05: printed to one decimal |
| Mass inside 30 kpc | 15e10 solar masses (the paper) | 15.3e10 | 0.5e10: printed to two figures |
| Total speed | root of the sum of squares | exact | |
| `v^2 r / G` of the halo | its own mass profile | exact | |
| Series and Wronskian of the Bessel functions | DLMF | agree | |

### Against the measured curve

The speeds of Table 2 of the paper (28 distances, 0.25 to 11 arcmin) were compared with the
model at the amount 1: largest difference 8.1 km/s (at 1.34 kpc, where the stated uncertainty is
8 km/s), root mean square of difference over uncertainty 0.88, 23 of 28 within one uncertainty,
26 within two, the largest 2.1. The tests keep seven of these values and ask for 2.5
uncertainties; without the halo the model falls short of the measurements beyond 5 arcmin by
more than ten uncertainties. These figures were accepted on 2026-12-04 as agreement within the
published uncertainties. The measured values are not shown on the page and are no part of
the site.

## Slovak terminology

| English | Slovak on the page |
|---|---|
| rotation curve | rotačná krivka |
| dark matter halo | halo tmavej hmoty |
| disc | disk |
| published fit | publikovaný model preložený cez merania |
