# The cosmic distance ladder

Modules: `site/lib/physics/ladder-data.js` (objects, rungs, further methods, rates, starting
uncertainties, with their sources), `site/lib/physics/ladder.js` (round trip, distance from a
modulus, accumulated uncertainty, ranges), `site/lib/physics/flat-cosmology.js` (comoving distance,
particle horizon, cosmic age, light travel time), `site/lib/core/ladder-axes.js` (the two axes),
`site/lib/core/ladder-state.js` (views, rung, sliders), `site/lib/render/ladder-rows.js` and
`ladder-scene.js` (labels at two heights, drawing). The worked examples call `parallax.js`,
`cepheid.js`, `flat-cosmology.js` and `cepheid-state.js`: no formula of another page is written
again. Used by SIM-022 (revision 2). All sources on this page were opened on 2026-12-07.

## Equations and rules

- Distances are in metres, uncertainties in per cent of a distance. A bar is
  `[d (1 - s), d (1 + s)]`, `s < 1`.
- Accumulated uncertainty of a rung: `sqrt(s_1^2 + ... + s_k^2)` over the rungs from the bottom up
  to and including it (independent errors). An error shared by a whole calibration is carried up in
  full and is not summed; the page says so.
- Radar: `t = 2 d / c`. Parallax: `d = 1 au / tan p`. Cepheids and supernovae:
  `m - M = 5 log10(d / 10 pc)`. A magnitude error as a share of a distance:
  `percent = 100 sigma ln(10) / 5`, so that 0.027 mag is 1.24 per cent.
- Far objects: the comoving distance of a flat universe with matter and radiation,
  `D = c integral_0^z dz' / E(z')`, `E^2 = Om (1+z)^3 + Or (1+z)^4 + OL`, `OL = 1 - Om - Or`.
  This is the distance today, not the distance the light travelled. The light travel time is
  `lookbackTime(z)` from the same model.
- The edge of the observable universe is the particle horizon, the same integral to `z = infinity`
  (substitution `a = u^4`, Simpson).
- Axis of view 2: a linear piece for the Sun (0 to 10 au), a break, ticks every decade from 1 ly to
  1 Mly at a tight scale, then decades 2.5 times wider up to 1.5 times the edge. Axis of the detail:
  logarithmic over the reach of the rung, with the nearer and the farther things squeezed into
  hatched ends of a tenth of the width each.
- Labels: each label takes the lowest of two heights (alternating first choice) where it lies on no
  other label, and no line of a label crosses a label nearer the line. Two places of one height
  keep 40 px apart, so that their pictures do not touch. The choice depends on places and the
  label width only, never on text or sliders.

## Assumptions and simplifications

- Cosmology of the page: flat, `H0 = 73.04 km/s/Mpc` (Riess et al. 2022), `Omega_m = 0.315`
  (Planck 2018), `Omega_r = 8.35e-5` (Gott et al. 2005; the Planck value was not found). With the
  early rate 67.4 the edge is 46.1 Gly, with 73.04 it is 42.6 Gly: the page shows 42.6 Gly and says
  it depends on H0. It does not reproduce the often quoted 46.5 Gly, which assumes other parameters.
- The bars on the reach show where a method is used in the cited source, not sharp limits.
- The published 0.027 mag already includes the errors of parallax and Cepheids: the starting
  values of the sliders are examples or single published values, not the published error budget.
  Radar and Cepheids and redshift start as examples; parallax (1 per cent, Riess et al. 2021) and
  supernovae (0.027 mag) are published.
- The distance of 3C 273, the Bullet Cluster and JADES-GS-z14-0 is computed from the published
  redshift by the model above. No opened source states these distances; the page says so.
- SN 1994D: Jha et al. 2007, Table 4, give `mu0 + 5 log h65 = 31.187 +/- 0.067`, with "the standard
  notation h65 = H0 / (65 km/s/Mpc)" (opened 2026-12-07). The value is a modulus on the scale
  H0 = 65, so the distance, 17.3 Mpc, rests on an assumed rate of expansion; the caption says so.
  Looked for once more (2026-12-07): Hatt et al. 2018, arXiv:1806.02900, Table 3, give NGC 4526 by the tip of
  the red giant branch, mu = 30.98 +/- 0.03 +/- 0.06, 15.7 +/- 0.2 +/- 0.4 Mpc, anchored on the LMC eclipsing
  binary, with no rate of expansion. It is not a distance by supernova light, so the page keeps the Jha value
  and its caveat; the owner may decide to use the red giant value for this object.
- Enlarged strips of view 2: a linear track of +/-25 per cent of the distance each side (the slider
  reaches 20), the same for every object and for the edge; the filled part is the accumulated
  share of that object. The line itself stays to scale.
- Pictures: 76 px where the module is 1200 px wide or more, 56 px from 700 px, 48 px below. The
  size that two rows of labels allow in a 1024 x 768 window is 56 px.

## Sources (opened entries)

| Value | Source | Entry |
|---|---|---|
| Moon | Murphy 2013, arXiv:1309.6294 | the page uses the owner's round 384 000 km (the paper's mean distance is 385 000.6 km); round trip 2.56 s |
| Venus | NSSDC Venus Fact Sheet; method: NASA, "March 1961 - Antennas Conducted Radar Experiments" (JPL radar experiments "to determine Venus' distance from the Earth") | minimum distance from the Earth, 38.2 million km |
| Sun, astronomical unit | IAU 2012 Resolution B2 | exactly 149 597 870 700 m |
| Saturn | Di Ruscio et al. 2020 (Cassini radio ranging) | semimajor axis 9.53707032 au |
| Proxima Centauri | Gaia DR3 | parallax 768.0665 mas |
| Vega | Hipparcos, HIP 91262 (VizieR I/239), as on the page on parallax | parallax 128.93 +/- 0.55 mas |
| Polaris | Bond et al. 2018, arXiv:1712.08139, abstract | Hubble parallax of Polaris B, the companion of the Cepheid, 6.26 +/- 0.24 mas (Hipparcos 7.54 +/- 0.11 mas); Polaris is a classical Cepheid (Evans et al. 2008, arXiv:0806.4904) |
| Delta Cephei | Gaia DR3, Benedict et al. 2002 | parallax 3.5551 mas |
| 47 Tucanae | Chen et al. 2018 | 4.45 kpc |
| Cepheids of the Galactic centre | Matsunaga et al. 2011, Nature 477, 188, arXiv:1111.6359 | "The mean distance is 7.9 kiloparsecs (kpc), with standard error of the mean +-0.2 kpc", Cepheids within 40 pc of the central black hole |
| Large Magellanic Cloud | Inno et al. 2016 | mu = 18.48 (Cepheids) |
| Andromeda | Riess et al. 2012 | 765 kpc |
| M101 | Shappee and Stanek 2011, arXiv:1012.3747 | 6.4 Mpc |
| Virgo cluster | Freedman et al. 2001, Table 8 | Table 8, "Virgo Cluster 30.81 0.04 14.6 0.3" (mu0, D in Mpc), from Cepheids in NGC 4321, 4496A, 4535, 4536, 4548 |
| SN 1994D | Jha et al. 2007, Table 4 | mu0 + 5 log h65 = 31.187 +/- 0.067; see above |
| Coma cluster ("kopa galaxií Coma") | Scolnic et al. 2025, arXiv:2409.14546 | 98.5 +/- 2.2 Mpc |
| 3C 273, 1E 0657-56 (Bullet Cluster), Abell 370, JADES-GS-z14-0 | redshifts 0.158339 (NED), 0.296 (Clowe et al. 2006), 0.375 (Strait et al. 2018, arXiv:1805.08789; Lagattuta et al. 2017, arXiv:1611.01513), 14.32 (Carniani et al. 2024) | distance computed |
| Ladder rate, peak magnitude | Riess et al. 2022, arXiv:2112.04510 | 73.04 +/- 1.04; M = -19.253 +/- 0.027 |
| Early rate, matter density | Planck 2018 VI, arXiv:1807.06209 | 67.4 +/- 0.5; Omega_m = 0.315 |
| Radiation density | Gott et al. 2005 | 8.35e-5 |
| Gravitational sirens | Abbott et al. 2017, arXiv:1710.05835 | |
| Baryon acoustic oscillations | Eisenstein et al. 2005, astro-ph/0501171; DESI 2024, arXiv:2404.03002 | |

## Validation

| Check | Reference | Tolerance and why |
|---|---|---|
| Round trip to the Moon from 384 000 km: 2.562 s | Murphy 2013: 2.56 s | 0.01 s: the paper rounds |
| Coma from `m = 15.712`, `M = -19.253`: 98.4 Mpc | published 98.5 +/- 2.2 Mpc | the published uncertainty |
| Particle horizon, Gott 2005 parameters | 14.0 Gpc (Gott et al. 2005) | 1 per cent: their rounding |
| Particle horizon, Davis and Lineweaver parameters | about 46 Gly | 1 Gly |
| Age of the universe, Planck parameters | 13.8 Gyr (Planck 2018) | 0.1 Gyr |
| Look-back time to z = 1100 | about 290 Myr after the Big Bang (ESA Planck) | 10 Myr |
| 0.027 mag as a share of a distance | 1.2434 per cent | 3 digits: exact conversion |
| Which rung reaches each object | the reach of each rung, by hand | exact |
| No two labels, picture or text, lie on each other | browser test at 1440, 1024, 390, also in a wide font | exact |

## Slovak terminology

rebrík kozmických vzdialeností (distance ladder), priečka (rung), kalibrácia (calibration), radar,
paralaxa, cefeidy, supernovy typu Ia, červený posun (redshift), Hubblova konštanta, neistota
(uncertainty), kopa galaxií (galaxy cluster), okraj pozorovateľného vesmíru (edge of the observable
universe), gravitačné vlny (gravitational waves), baryónové akustické oscilácie.

## Redshift beside the distance (round 4)

An object farther than 1 Gly shows its published redshift after the distance, "31.2 Gly (z = 14.32)", with as
many decimals as the source prints: 3C 273 0.158339, 1E 0657-56 0.296, Abell 370 0.375, JADES-GS-z14-0 14.32 and
SN 1997ff 1.7 (Riess et al. 2001, abstract: "z=1.7+/-0.1" from the photometry; its host has a "very tentative
spectroscopic redshift of 1.755", which the page does not use). Venus is at its least distance (the object does
not move on the page). SN 1994D keeps the Jha et al. distance (owner, round 4); the tip of the red giant branch
distance of Hatt et al. 2018 is another method and stays only in this note.

## One cosmology, the edge and the microwave background (round 5)

Every distance computed from a redshift uses the flat cosmology of Planck 2018 results VI (arXiv:1807.06209):
H0 = 67.4 km/s/Mpc, Omega_m = 0.315 (abstract), with a radiation density of 8.35e-5 from Gott et al. 2005
(arXiv:astro-ph/0310571), which is not a Planck value and matters only near the edge. The comoving distance is
integrated in ln(1+z). The edge is shown as the quoted 46.5 Gly (Wikipedia, "Observable universe"); the page's
own cosmology gives the particle horizon 46.2 Gly (Davis and Lineweaver 2004, arXiv:astro-ph/0310808) and the
rate of the ladder (73.04) would give 42.6 Gly. The microwave background stands at z_* = 1089.92 (Planck 2018 VI,
Table 2; the column TT,TE,EE+lowE+lensing was inferred from the order of the table, not checked on the printed
page) at 45.2 Gly. The page's own result, 45.2 Gly, differs from the 45.5 Gly the owner expected.
iPTF16geu (z = 0.409, Goobar et al. 2017, arXiv:1611.00014) has no distance by supernova light in the sources
opened; its distance comes from the redshift and the page's cosmology.
