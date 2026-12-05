# Epic E1.7: Cepheids and distance (SIM-007)

Status: Complete - 20cd4b2 (v0.0.16), 2026-12-05

Milestone: M1 · Priority 7

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-007-cepheids-and-distance.md`, under the batch rules.

## Scope

A page at `site/simulations/cepheids-and-distance/` that replaces the reserved page. Two
pulsating stars as seen on the sky, the same two with their distances, and both light
curves on one chart. The period gives the true luminosity; with the apparent brightness it
gives the distance. Kind of content: Scientific simulation with model stars.

NOT included (backlog): the Leavitt mode (plotting period against brightness); extinction;
other bands; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- Layout: several views. Left: the sky view and the view with distances side by side, and
  under them the chart of the two light curves. Right: the controls, the presets, the
  table of values.

## Decide and record

- The period-luminosity calibration: one published relation for classical Cepheids whose
  paper or institutional page you open; quote the band, the coefficients and the scatter.
  If you cannot open one, stop: the page cannot be built without it.
- The shape of the light curve: a published description (for example Fourier coefficients
  of a named Cepheid) you open; if none opens, a smooth asymmetric curve with a stated
  fast rise and slow decline, labelled on the page as a schematic shape.
- The check star of the validation table: left out if no published distance and mean
  magnitude can be opened.
- The mapping from flux to drawn brightness (SIM-007.10): one stated function.
- Units and precision of each row of the table.

## Model

New pure code under `site/lib/physics/`: absolute magnitude from period, flux and apparent
magnitude from distance, the distance modulus, the brightness as a function of phase.
Model page in `docs/models/`.

## Dependencies

The shared kit; Kepler's second law for playback and reduced motion.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [x] The page is served at `site/simulations/cepheids-and-distance/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [x] SIM-007.1 to .12 each demonstrated by a named test or capture.
- [x] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [x] The page states its kind of content, what is and is not to scale, and its
      assumptions, near the picture.
- [x] The label rule holds, proven by a test.
- [x] Standard browser tests for this page: no console errors, every control, playback
      where the page has it, nothing shifts layout, everything stays in frame, subpath,
      four viewports, label switch, reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; CI green on one
      squashed commit; completion audit by a fresh read-only agent.

## Amendments (decisions made under the batch rules, and anything approved later)

1. **Stop rule, as amended by the owner (2026-12-05).** When a command is refused because of its
   form (a chain, a loop, a check joined to a commit, an inline program), the same steps are
   repeated in the plain form, as separate commands, and the work goes on. If a plain, single
   command is refused, one simpler way to the same end is tried; if that is refused too, the
   work stops and is reported. A refusal is never worked around by other means.

2. **Calibration (2026-12-05).** Benedict et al., Astronomical Journal 133, 1810 (2007),
   arXiv:astro-ph/0612465, Table 12, band V: M = -4.05 (+-0.02) - 2.43 (+-0.12) (log10 P - 1),
   scatter of the residuals 0.10 mag, ten Galactic Cepheids with average [Fe/H] = 0.02, periods
   3.7 to 35.6 d, fundamental mode. The page covers 2 to 60 d and says when a period lies outside
   the sample. Reason: a geometric (parallax) calibration in the visual band whose paper opens in
   full and states band, coefficients, errors, scatter and metallicity.
3. **Shape of the light curve (2026-12-05).** Fourier parameters of U Aql (7.024 d) of Hocde et
   al., A&A 671, A157 (2023), arXiv:2301.00229, four harmonics, one shape and one range for every
   period, said on the page. The source prints its series with cosines; its phases belong to a
   SINE series, which the model uses (see amendment 12). Rise 31 % of the period and range
   0.77 mag, against 26 % and 0.80 mag in the General Catalogue of Variable Stars. The mean
   magnitude is the magnitude of the mean flux. Both stars are at maximum light at t = 0.
4. **Check star (2026-12-05).** RS Puppis: distance 1910 +- 80 pc from light echoes, <V> = 7.119,
   E(B-V) = 0.457, R_V = 3.1 (Kervella et al., A&A 572, A7, 2014, arXiv:1408.1697), period
   41.5117 d, a little beyond the sample. Tolerance 0.32 mag in the distance modulus (two combined
   uncertainties). The model gives 1782 pc, -0.15 mag.
5. **Drawn brightness (2026-12-05).** x / (1 + x), x = sqrt(F / F7), F7 the flux of a star of
   magnitude 7: the opacity of one fixed shape. Strictly monotonic and never full. A first mapping,
   (F / F2)^0.3, was dropped at self-review: the pulsation of the default stars could hardly be
   seen. White points on a plain dark stage, no star field.
6. **Units and precision (2026-12-05).** Distance kpc, 2 decimals; period d, 1; absolute and
   apparent magnitudes (mean and present) and distance modulus, 2; ratios B : A (power, mean and
   present flux, true distance, distance from brightness alone) to three figures. Sliders: period
   2 to 60 d in steps of 0.1; distance 500 pc to 20 kpc, logarithmic, to three figures (a preset
   keeps its exact distance). Decimal point, as the shared formatter writes.
7. **Presets and default (2026-12-05).** The five of SIM-007.8; "different periods, equal mean
   flux" (5 d at 1 kpc, 30 d at the computed 2.389 kpc) is the ready state, because it shows the
   learning goal at once. A changed slider shows "custom setting".
8. **Playback (2026-12-05).** A run of 120 d; 1, 2, 5 or 10 d per second, 2 by default. With
   reduced motion: steps of half a day at 1 d per second, a step button beside Reset and Play, the
   time-scale slider disabled, the scrub slider in half days.
9. **Chart and views (2026-12-05).** One axis of apparent magnitude 4 to 12 holds every preset; it
   widens to whole magnitudes, and says so, only when sliders take a curve outside, and never
   during playback. A solid, B dashed. The view with distances has a logarithmic axis, the
   observer left of a break in it. The step button is hidden without reduced motion.
10. **Sources on the page (2026-12-05).** Leavitt 1912 by the 2025 re-analysis of Breuval, Huang
    and Riess (PASP 137, arXiv:2502.17438; the 1912 circular itself could not be fetched), Hubble
    1923 by a NASA article of 2011. No picture and no asset.
11. **Completion audit (2026-12-05).** Fixed test-first: the distance sliders stuck under the
    arrow keys; ratios of 1000 and more showed more than three figures; with reduced motion the
    time readout ran ahead of the picture. Copy: pulsation instead of blinking, the direction of
    magnitudes, [Fe/H], the formula in words, Andromeda as a galaxy. The clause that today's
    distance of Andromeda is about twice Hubble's was replaced by "farther still": the NASA page
    gives 2 million light years, and the auditor remembers a larger usual value that no source
    opened here confirms.
12. **After the owner's reading of the handoff (2026-12-05).** The convention is settled by
    Bhardwaj et al., MNRAS 447, 3342 (2015), arXiv:1412.4891, who state a sine series and find
    phi21 = 3.292, phi31 = 5.910 for U Aql from the same photometry; read literally as cosines in
    magnitudes the rise would take 46 % of the period. Curve and page strings are unchanged.
    Leavitt's circular of 1912 did not open (HTTP 202, empty body): the attribution to the 2025
    paper stays. Andromeda stays as reworded. Narrow-window chart and subtle pulsation are in the
    backlog. By the owner's word the complete gate now runs once for several finished pages
    together; these changes have had the quick checks and the browser tests of this page only.

## Validation (measured 2026-12-05; sources opened that day)

| Quantity | Expected | Source | Tolerance and reason | Measured |
|---|---|---|---|---|
| Flux ratio at double distance | 1/4 | inverse-square law | floating point | 0.25000 |
| Magnitude difference at tenfold distance | 5 mag | distance modulus | floating point | 5.00000 |
| Distance ratio from flux ratio, equal period | sqrt(FA/FB) | SIM-007.5 | floating point | equal within 1e-12 |
| M for a period | -4.05 at 10 d, -6.48 at 100 d | Benedict et al. 2007 | floating point | -4.05, -6.48 |
| M of delta Cephei (in the sample) | -3.47 +- 0.11 | Benedict et al. 2007, Table 11 | that star's uncertainty | -3.393 |
| Distance of RS Puppis | 1910 +- 80 pc, extinction 1.42 mag taken out | Kervella et al. 2014 | 0.32 mag, two combined uncertainties | 1782 pc |
| Phases of the shape against a stated sine series (U Aql) | phi21 3.292, phi31 5.910 | Bhardwaj et al. 2015 | 0.025 rad: two fits | 3.306, 5.891 |
| Rise of the shape (U Aql) | 26 % of period | GCVS 5.1 | 0.07: four harmonics, other data | 30.8 % |
| Range of the shape (U Aql) | 0.80 mag | GCVS 5.1 | 0.05 mag: the same | 0.765 mag |

## Requirements and what demonstrates them

| Requirement | Test or capture |
|---|---|
| SIM-007.1 | `sim007-controls`: play, pause, resume and reset |
| SIM-007.2 | `sim007-page`: lays out in several views; `sim007-controls`: playing changes the sky and the chart, not the distances; `cepheid-scene`: the sky, the view with distances |
| SIM-007.3 | `cepheid.test`: the shape of the light curve; `sim007-controls`: the sliders; `sim007.test`: one shape for every period |
| SIM-007.4 | `cepheid.test`: the calibration; `sim007.test`: quotes the calibration |
| SIM-007.5 | `cepheid.test`: brightness and distance; `sim007-panel`: ratios of the presets |
| SIM-007.6 | `cepheid-state.test`: distance changes the flux, never the period; `cepheid-scene`: only the brightness changes, markers of one size |
| SIM-007.7 | `sim007-panel`: values of both stars, mean and present, moves nothing |
| SIM-007.8 | `cepheid-state.test`: presets; `sim007-controls`: each preset; captures 04 to 07 |
| SIM-007.9 | `sim007-page`: statements; `sim007.test`: faintness, Leavitt, Hubble, sources |
| SIM-007.10 | `cepheid-state.test`: the drawn brightness; `sim007.test`: the screen cannot show the range |
| SIM-007.11 | `cepheid-scene`: the chart; captures 02 and 03 |
| SIM-007.12 | `sim007-controls`: time scale, reduced motion, label switch; `labels.spec` |

## Status

Kickoff received 2026-12-05 (implementer, branch `feature/cepheids-and-distance`).

Built, reviewed and audited 2026-12-05; complete gate green in CI on the squashed commit fa4715b.
No command was refused during the work.

Squashed onto `main` as 20cd4b2 in one batch with E1.6 and chore c8. The complete gate was green
in CI on the tip of the batch (run 47520671874 on commit b8605b5, tree c84ee6c), which holds this
commit; the commit was not run in CI by itself. Merged and tagged v0.0.16 on the owner's word,
2026-12-05. With this page no reserved page is left; the home page then shows no group of pages in
preparation.
