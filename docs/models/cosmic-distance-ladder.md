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
- Axis of view 2: a linear piece for the Sun (0 to 2 au), a break, then ticks placed by the owner as
  data (`LINE_TICKS`: a distance and a share of the line, the steps not equally wide, see round 6) up to 1.5 times
  the edge. Axis of the detail:
  logarithmic over the reach of the rung, with the nearer and the farther things squeezed into
  hatched ends of a tenth of the width each.
- Labels: each label takes the lowest of two heights (alternating first choice) where it lies on no
  other label, and no line of a label crosses a label nearer the line. Two places of one height
  keep 40 px apart, so that their pictures do not touch. The choice depends on places and the
  label width only, never on text or sliders.

## Assumptions and simplifications

- Cosmology of the page: flat, `H0 = 67.4 km/s/Mpc`, `Omega_m = 0.315` (Planck 2018), `Omega_r = 9.21e-5`
  worked out from T0 and N_eff (see the last section). The page shows the quoted 46.5 Gly for the edge,
  says its own cosmology gives 46.1 Gly, and 42.6 Gly with the rate of the ladder (73.04).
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
| Moon | NSSDC Moon Fact Sheet; Murphy 2013, arXiv:1309.6294 (laser ranging) | semimajor axis 0.3844 million km; round trip 2.56 s |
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
| Radiation density | Fixsen 2009; Mangano et al. 2005; Planck 2018 VI; CODATA 2022 | T0 = 2.7255 K; N_eff = 3.046; Omega_r = 9.21e-5 |
| Gravitational sirens | Abbott et al. 2017, arXiv:1710.05835 | |
| Baryon acoustic oscillations | Eisenstein et al. 2005, astro-ph/0501171; DESI 2024, arXiv:2404.03002 | |

## Validation

| Check | Reference | Tolerance and why |
|---|---|---|
| Round trip to the Moon from 384 400 km: 2.564 s | Murphy 2013: 2.56 s | 0.01 s: the paper rounds |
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
universe), gravitačné vlny (gravitational waves), baryónové akustické oscilácie (the rung is labelled "BAO" on the page).

## Redshift beside the distance (round 4)

An object farther than 1 Gly shows its published redshift after the distance, "31.2 Gly (z = 14.32)", with as
many decimals as the source prints: 3C 273 0.158339, 1E 0657-56 0.296, Abell 370 0.375, JADES-GS-z14-0 14.32 and
SN 1997ff 1.7 (Riess et al. 2001, abstract: "z=1.7+/-0.1" from the photometry; its host has a "very tentative
spectroscopic redshift of 1.755", which the page does not use). Venus is at its least distance (the object does
not move on the page). SN 1994D keeps the Jha et al. distance (owner, round 4); the tip of the red giant branch
distance of Hatt et al. 2018 is another method and stays only in this note.

## One cosmology, the edge and the microwave background (round 5)

Every distance computed from a redshift uses the flat cosmology of Planck 2018 results VI
(arXiv:1807.06209): H0 = 67.4 km/s/Mpc and Omega_m = 0.315 (abstract; Table 2, column
TT,TE,EE+lowE+lensing gives H0 = 67.36 +/- 0.54 and Omega_m = 0.3153 +/- 0.0073). The comoving distance is
integrated in ln(1+z).

**Radiation density.** Table 2 does not list it, so it is worked out for H0 = 67.4 from the temperature of the
microwave background and the number of neutrino species of the base model: T0 = 2.7255 K (Fixsen 2009,
arXiv:0911.1955, "2.72548 +/- 0.00057 K"; Planck 2018 VI, Sect. 3.1, footnote 14: "We take T0 = 2.7255 K (Fixsen
2009)") and N_eff = 3.046 (Mangano et al. 2005, arXiv:hep-ph/0506164: "N_eff=3.046"; Planck 2018 VI, abstract:
"the Standard Model prediction N_eff = 3.046"). The photons have the energy density 4 sigma T0^4 / c, so
Omega_gamma = 8 pi G / (3 H0^2) x 4 sigma T0^4 / c^3 = 5.444e-5 (omega_gamma = Omega_gamma h^2 = 2.473e-5), with
sigma = 5.670 374 419e-8 W m^-2 K^-4 (exact) and G = 6.674 30e-11 m^3 kg^-1 s^-2 (CODATA 2022, NIST). Each
neutrino species adds 7/8 (4/11)^(4/3) = 0.2271 of that, so Omega_r = Omega_gamma (1 + 0.2271 x 3.046) =
9.21e-5. All neutrinos are counted as radiation (the usual approximation for the early universe); their small
masses make them matter today, a share the matter density already contains. The factor 0.2271 is the standard
result for neutrinos that decoupled before the annihilation of electrons and positrons; it is not read from a
source on this page. This replaces 8.35e-5 of Gott et al. 2005, which belongs to other parameters. Effect: the
particle horizon changes from 46.17 Gly to 46.13 Gly, and the microwave background from 45.24 Gly to 45.22 Gly;
distances at z = 14.32 change in the fourth digit.

**The edge** is shown as the quoted 46.5 Gly (Wikipedia, "Observable universe"). The particle horizon of the
page's cosmology is 46.1 Gly (Davis and Lineweaver 2004, arXiv:astro-ph/0310808, define it); with the rate of
the ladder (73.04) it would be 42.6 Gly.

**The microwave background** stands at z_* = 1089.92 +/- 0.25. Checked on the paper (the arXiv PDF, Table 2): the
columns are TT+lowE, TE+lowE, EE+lowE, TT,TE,EE+lowE, TT,TE,EE+lowE+lensing and TT,TE,EE+lowE+lensing+BAO; the row
z_* reads 1090.30, 1089.57, 1087.8, 1089.95, 1089.92 and 1089.80, and the fifth column (H0 = 67.36, Omega_m = 0.3153)
is the one the abstract quotes as 67.4 and 0.315. The distance today is 45.22 Gly (13864 Mpc), not the 45.5 Gly the
owner expected: the page's own cosmology gives it and it is shown as computed.

**The Moon** stands at its mean orbital radius, the semimajor axis of its orbit, 384 400 km: NSSDC Moon Fact Sheet
(last updated 11 January 2024), "Semimajor axis (10^6 km) 0.3844". The caption gives the value as 0.3844 mil. km through the
formatter. Murphy 2013 stays as the source for laser ranging as the method. The light round trip, 2.564 s, is
computed from the stored value.

**SN 1997cj** (the type Ia between 1 and 10 Gly). Riess et al. 1998, arXiv:astro-ph/9805201, Table 5 (MLCS fits
of the high-z SNe Ia), row "1997cj 0.50 23.19(0.11) 23.29(0.12) -0.04(0.11) 0.00 42.40(0.17)": z = 0.50, distance
modulus mu_0 = 42.40 +/- 0.17 (Table 6, the template fits, gives 42.70 +/- 0.16; the page uses Table 5). The
luminosity distance is 10^((42.40 + 5) / 5) pc = 3020 Mpc and the distance today of a flat universe is that
divided by 1 + z: 2013 Mpc, 6.57 Gly. No cosmology enters. The paper puts its moduli on the Cepheid distance scale
(Madore and Freedman 1991, a Large Magellanic Cloud modulus of 18.50 mag) and gives H0 = 65.2 km/s/Mpc for the
MLCS fits; the modulus therefore rests on an assumed scale, like SN 1994D, and the caption says so. The picture
is the lower left panel of ESA/Hubble opo9802a, "Distant Supernovae" (Garnavich and the High-z Supernova Search
Team, NASA/ESA; the page links ESA/Hubble's terms, Creative Commons Attribution 4.0, and carries no licence line
of its own). iPTF16geu was removed: no source opened gave its distance by supernova light, and it is strongly
lensed.

## Round 6: the examples of the redshift rung, the ticks of the line

**Speed of recession today.** The redshift rung gives two examples of objects of the page: Abell 370 (z = 0.375)
and JADES-GS-z14-0 (z = 14.32). The speed is not c z. It is the rate of change of the proper distance today,
v = H0 D, where D is the comoving distance (equal to the proper distance today) of the page's cosmology and
H0 = 67.4 km/s/Mpc, the H0 of that cosmology. The model gives D = 1514.5 Mpc and v = 102 079 km/s = 0.340 c for
Abell 370, and D = 10 357.0 Mpc (33.8 Gly) and v = 698 060 km/s = 2.33 c for JADES-GS-z14-0. The test compares both
with an independent trapezoid sum of c / H(z) over z (flat, matter, radiation and a cosmological constant,
Omega_m = 0.315, Omega_r = 9.2096e-5), to a relative 1e-4 (4 decimals).

A speed above c contradicts nothing: Davis and Lineweaver (2004, "Expanding Confusion", PASA, DOI
10.1071/AS03040, arXiv:astro-ph/0310808), section 2: "In the LambdaCDM concordance model all objects with
redshift greater than z~1.46 are receding faster than the speed of light. This does not contradict SR because the
motion is not in any observer's inertial frame." and section 3.1: "the velocity is due to the rate of expansion of
space, not movement through space". The old example at z = 0.0233 is gone; the rung's text keeps the fact that
the rung starts where the law of Hubble holds (z = 0.0233, Riess et al. 2022).

**Ticks of the distance line.** The empty stretches (Proxima Centauri to the Large Magellanic Cloud, Andromeda to
SN 1994D and on to 3C 273) are shorter and the far end has ticks at 10, 20, 30 and 50 Gly, so that JADES-GS-z14-0
and the microwave background stand far enough apart for labels and pictures at two heights above the line. The
microwave background is a landmark in the rows of the objects: no bar, no enlarged strip, the sliders do not move it.
