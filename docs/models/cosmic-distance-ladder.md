# The cosmic distance ladder

Modules: `site/lib/physics/ladder-data.js` (objects, rungs, rates, starting uncertainties, with
their sources) and `site/lib/physics/ladder.js` (reach, chain, shared bands, accumulated
uncertainty, scaling of the rate); state in `site/lib/core/ladder-state.js`; drawing in
`site/lib/render/ladder-scene.js`. The worked examples call `parallax.js`, `cepheid.js`,
`flat-cosmology.js` and `cepheid-state.js`: no formula of another page is written again. Used by
SIM-022. All sources on this page were opened on 2026-12-07.

## Equations and rules

- Position on the axis: `log10(d / 1 m)`, from 8.4 to 26.7. Distances are in metres, uncertainties
  in per cent of a distance.
- A rung reaches a distance when it lies in the bar of the rung, edges included. The top rung of
  a distance is the highest rung that reaches it; its chain is that rung and every rung below.
- Shared band of neighbouring rungs: from the start of the upper bar to the end of the lower one,
  where they overlap. Radar and parallax share none; the link is the astronomical unit.
- Accumulated uncertainty of a rung: `sqrt(s_1^2 + ... + s_k^2)` over the rungs from the bottom up
  to and including it (independent errors). An error shared by the whole calibration is carried
  up in full and is not summed; the page says so.
- Range of a distance `d` with share `s`: `[d (1 - s), d (1 + s)]`, `s < 1`.
- Rate scaled by distances: `H0' = H0 / k`; the ladder would meet the early rate if all
  distances were `73.04 / 67.4 = 1.0837` times greater. The range of the rate for share `s` is
  `[H0 / (1 + s), H0 / (1 - s)]`.
- Radar: `t = 2 d / c`. Parallax: `d = 1 au / tan p`. Cepheids and supernovae: `m - M = 5 log10(d / 10 pc)`.
  Redshift: `v = c z`, `d = v / H0` for small z; the comoving distance of a flat universe
  (`flat-cosmology.js`) for the bars and the far objects.
- A magnitude error as a share of a distance: `percent = 100 sigma ln(10) / 5`, so that 0.027 mag is
  1.24 per cent.

## Assumptions and simplifications

- The bars show where a method is used in the cited source, not sharp limits.
- Cosmology of the page: flat, `H0 = 73.04 km/s/Mpc` (the ladder), `Omega_m = 0.315` (Planck 2018).
  With the early rate the far distances would be about 8 per cent greater. The distance of the
  farthest galaxy depends on the model of the universe.
- The published 0.027 mag already includes the errors of parallax and Cepheids: the starting
  values of the sliders are examples or single published values, not the published error budget.

## Sources (quoted entries)

| Value | Source | Entry |
|---|---|---|
| Moon | NASA Moon Fact Sheet, updated 11 Jan 2024 | "Semimajor axis (10^6 km) 0.3844" |
| Saturn | NASA Saturn Fact Sheet, updated 18 Mar 2025 | "Semimajor axis (AU) 9.53707032" |
| Astronomical unit | IAU 2012 Resolution B2 | exactly 149 597 870 700 m |
| Proxima Centauri | Gaia DR3 | parallax 768.0665 mas |
| Pleiades | Melis et al. 2014, arXiv:1408.6544 | "This distance of 136.2+/-1.2 pc" |
| Galactic centre, SMC, Andromeda | arXiv:1904.05721, 2010.08754, 1110.3769 | as in `places.js` |
| Virgo cluster | Mei et al. 2007, arXiv:astro-ph/0702510 | "adopted mean distance of 16.5+/-0.1 (random mean error) +/-1.1 Mpc (systematic)" |
| Coma cluster | Scolnic et al. 2025, arXiv:2409.14546 | "D_Coma=98.5±2.2 Mpc"; "mean standardized brightness of m_B^0=15.712±0.041 mag" |
| Farthest galaxy | Carniani et al. 2024, arXiv:2405.18485 | "redshifts of z=14.32 (+0.08/−0.20) and z=13.90±0.17" |
| Ladder rate and peak magnitude | Riess et al. 2022, arXiv:2112.04510 | "H0=73.04±1.04 km/s/Mpc"; "M_B^0 = −19.253 ± 0.027 mag"; Hubble flow "0.0233 < z < 0.15"; Cepheids in hosts of 42 SNe Ia at "z<0.01" |
| Early-universe rate and matter density | Planck 2018 VI, arXiv:1807.06209 | "H0 = (67.4±0.5) km/s/Mpc"; Omega_m = 0.315 ± 0.007 |
| Range of SNe Ia | Brout et al. 2022, arXiv:2202.04077 | "1550 distinct Type Ia supernovae (SNe Ia) ranging in redshift from z=0.001 to 2.26" |
| Parallax calibration | Riess et al. 2021, arXiv:2012.08534 | "geometric calibration of Cepheid luminosities has 1.0% precision" |
| Reach of radar | Planetary Bistatic Radar, arXiv:1810.08712 | "at least as far as the orbit of Saturn" |
| Laser ranging | Murphy 2013, arXiv:1309.6294 | "now entering the millimeter regime" |
| Gaia limit | Lindegren et al., arXiv:2012.03380 | through `parallax-data.js`: `1 au / tan(10 sigma)`, sigma = 0.03 mas |

## Validation

| Check | Reference | Tolerance and why |
|---|---|---|
| Round trip to the Moon: 2.5645 s | `2 x 384 400 km / c`; textbook "about 2.5 s" | 0.1 s: the textbook value is rounded |
| Distance of Coma from `m = 15.712`, `M = -19.253`: 98.4 Mpc | published 98.5 ± 2.2 Mpc | the published uncertainty |
| `v = c z`, `d = v / H0` at z = 0.0233: 95.6 Mpc | comoving distance 95.1 Mpc | 1 per cent: the linear law at small z |
| 0.027 mag as a share of a distance | 1.2434 per cent | 3 digits: exact conversion |
| Cepheid V1 of Andromeda | the preset of the page on Cepheids | the same function, exact |
| Which rungs reach each object | the bars, by hand | exact |

## Slovak terminology

rebrík kozmických vzdialeností (distance ladder), priečka (rung), kalibrácia (calibration), radar,
paralaxa, cefeidy, supernovy typu Ia, červený posun (redshift), Hubblov zákon, Hubblova konštanta,
neistota (uncertainty), kopa galaxií (galaxy cluster).
