# Epic E2.4: Galaxy rotation curves (SIM-012)

Status: Complete - e0251e7 (v0.0.11), 2026-12-05

Milestone: M2 · Item 4

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-012-galaxy-rotation-curves.md`, under the batch rules.

## Scope

A page at `site/simulations/galaxy-rotation-curves/` that replaces the reserved page. A
chart of orbital speed against distance from the centre of a galaxy, with a slider for the
amount of dark matter, beside a galaxy seen from above whose markers orbit at those
speeds. The observed rotation curve of a real galaxy stays on the chart for comparison.
Kind of content: Scientific simulation of a documented mass model; observed points, if
shown, are an authentic observation.

NOT included (backlog): other galaxies; alternative theories of gravity; the distribution
of gas as a separate part unless the cited model has it; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- The amount of dark matter is a slider from none upwards, with its share of the mass
  inside a stated radius shown in percent; the documented amount is marked and is the
  default (SIM-012.3).
- The observed curve stays visible at every setting (SIM-012.5).
- Layout: several views. Left: the chart and the galaxy view side by side, and under them
  the comparison with the Solar System. Right: the controls and the values.

## Decide and record

- The galaxy, its published mass model (the parts and their parameters) and the data set
  of its measured rotation curve. Look first at published collections of rotation curves
  offered for reuse; read the terms on the collection's own page and quote them.
- **The observed curve.** If the terms plainly permit showing the measured points: show
  them with their uncertainties and the citation, with a registry record for the data.
  If they do not, or cannot be read: show the curve of the published fitted model instead,
  labelled on the chart as "published fit to the observations" with its source, never as
  measurements. If neither a data set nor a published model can be opened, stop.
- The halo profile: the simplest one the cited source uses.
- The radius inside which the dark-matter share is stated; the range of the slider.
- The fixed axes of the chart; the time scale of the motion in the galaxy view.
- Units and precision of the values.

## Model

New pure code under `site/lib/physics/`: the circular speed of each part of the mass
model, the total, the enclosed mass, the orbital period, the share of dark matter. Model
page in `docs/models/`.

## Dependencies

The shared kit; the planetary data for the Solar System comparison.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [x] The page is served at `site/simulations/galaxy-rotation-curves/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [x] SIM-012.1 to .11 each demonstrated by a named test or capture.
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

Decided by the implementer under the batch rules, 2026-12-04. Sources were opened that day.

1. **Galaxy and model.** NGC 3198, the model of T. S. van Albada, J. N. Bahcall, K. Begeman and
   R. Sancisi, Astrophysical Journal 295, 305 (1985),
   https://articles.adsabs.harvard.edu/pdf/1985ApJ...295..305V, fit of its Figure 4: a thin exponential disc of the largest mass the authors keep (a heavier one would need a halo of implausible shape) (3.1e10 solar masses, scale length
   2.68 kpc) and a spherical halo, density proportional to `[(a/R0)^g + (r/R0)^g]^-1`, `a` =
   8.5 kpc, `g` = 2.1, 0.0040 solar masses per cubic parsec at 8 kpc, distance 9.2 Mpc. No bulge
   and no separate gas, as in that model. Why: one paper gives the parts, the parameters, the
   measurements and its own masses to check against, and it can be opened.
2. **Observed curve: the published fit, no measured points.** The terms found do not plainly
   permit showing data:
   - the page of the SPARC collection, https://astroweb.cwru.edu/SPARC/, states no licence and
     asks only that it be cited in scientific publications;
   - a record on Zenodo, https://zenodo.org/records/16284118, is labelled CC-BY 4.0 and names the
     authors of the collection, but it could not be established that they or somebody they
     permitted uploaded it; it was not relied on;
   - the catalogue at CDS (DOI 10.26093/cds/vizier.51520157) gives as rights "Refer to CDS usage"
     with a link that answers "not found";
   - the paper of 1985: "(c) 1985. The American Astronomical Society. All rights reserved."
   So the page draws the model of 1985 and calls it a published model fitted to the observations.
   No data point is shown, no data are in the site and there is no registry record.
3. **A few measured values are quoted in the tests** (seven of the 28 speeds of Table 2, with
   their uncertainties) as reference values for validation, with the citation. The comparison
   with all 28 is reported in the model page as numbers about the differences. The owner may
   want them removed; the tests would then keep only the masses the paper states.
4. **Slider:** the halo as 0 to 200 % of the published one in steps of 5 %, default 100 %,
   marked under the slider. It multiplies the density; the shape stays. Share of dark matter:
   inside 30 kpc, the outermost measured distance (0 %, 80 %, 89 %).
5. **Axes:** galaxy 0 to 30 kpc and 0 to 220 km/s; Solar System 0 to 32 au and 0 to 55 km/s;
   both fixed. Planets: mean distance and speed of the NASA planetary fact sheet.
6. **Chosen marker:** a slider from 1 to 30 kpc in steps of 0.5, default 20. Why a slider: it
   works by keyboard and touch alike. Values: distance 0.1 kpc, speed 1 km/s, period 1 million
   years, mass 0.01e10 solar masses.
7. **Time:** 0 to 2000 million years (Julian years), 10, 25, 50 or 100 million years a second,
   default 25. Reduced motion: steps of 25 million years, one a second, also on the time slider; the time scale slider is then off. All markers start on one line.
8. **Galaxy view:** schematic from above, markers every 3 kpc and the chosen one, circles at 10,
   20 and 30 kpc, 420 seeded points spread like the light of the disc and cut at 30 kpc, moving at the speeds of the total curve. No spiral arms are drawn. The chosen marker carries no name that would move with it: near the edge of the view there is no room for one at a fixed offset (PL-4.7); a ring marks it, and the note under the view says so and gives the radii of the circles.
9. **Names of the curves** stand at fixed distances (fit 8 above, disc 19 below, halo 26 below, total 26 above, in kpc); they cover neither each other nor the axes at any step of 5 %; the name of the halo is left out at 0 %. The total curve passes behind the name of the published fit above about 125 %: it sweeps the whole height of the chart, so the name has a ground of its own instead. The disc is drawn over the wider total, so that both are seen at 0 %.
10. **Layout:** from 1024 px, chart and galaxy side by side with the Solar System under them,
    controls and values on the right, explanation below; narrower windows stack everything in
    that order. The values are set in the small type there, so that the module fits 1024x768
    also in a wide font.
11. **Wording:** the explanation names Freeman (1970), Rubin (1970s), Bosma (1981), Begeman and
    van Albada and co-authors (1985), and mentions that some study changed laws of gravity
    (Milgrom 1983) without showing them. Slovak draft wording for the owner's copy pass.

12. **For the owner: agreement with the measured points.** The requirement asks for the model
    "within the published uncertainties over the stated range". Of the 28 speeds of Table 2, 23
    lie within one stated uncertainty, 26 within two, and the largest difference is 2.1
    uncertainties. That is about what uncertainties of one standard deviation lead one to expect
    (some 19 of 28 within one, 27 within two), and so it is read here as met; read as "every
    point within one uncertainty", it is not met by this published fit. The test allows 2.5
    uncertainties, so that it fails if the model is built wrongly while it does not fail on the
    scatter of the measurements.
13. **One citation is unverified:** Freeman (1970), the source of the formula of the disc, could
    not be opened. The formula reproduces the speed and the masses the paper of 1985 states.

### Validation

| Reference of the requirement | Source, opened 2026-12-04 | Tolerance and reason | Measured |
|---|---|---|---|
| Point mass, Earth's orbital speed | NASA planetary fact sheet | 1.5 %: orbits not circles, rounded values | all eight planets within it |
| Planet speeds of the comparison | the same sheet | exact as printed | taken as printed |
| Disc alone: peak | the paper (140 km/s); Freeman's formula, peak at 2.15 scale lengths | 1.5 km/s: rounded in the paper | 138.8 km/s at 5.76 kpc |
| Halo alone: far out | limit of the density law | 0.01 in the exponent | mass of shells grows as r^0.9 |
| Total speed | quadrature sum | exact | exact |
| `M = v^2 r / G` | the model's own mass profile, for the halo | 1e-9 | agrees |
| Masses of the paper | the paper: halo / disc 0.8 at 11.3, 1.5 at 15.9, 3.9 at 30 kpc; total 15e10 at 30 kpc | 0.05 and 0.5e10: printed precision | 0.82, 1.48, 3.94; 15.3e10 |
| Model against the measured points | Table 2 of the paper | 2.5 stated uncertainties, 0.67 to 29.5 kpc | largest difference 8.1 km/s; 23 of 28 within 1, 26 within 2, largest 2.1 uncertainties |
| Without halo (SIM-012.7) | the same table | more than 10 uncertainties beyond 5 arcmin | holds; the speed falls from 15 to 30 kpc |

### Owner, 2026-12-04, on the handoff

Handoff APPROVED, with one fix and these answers. The architect verified the CI run, read the
handoff and viewed the captures.

- [x] A1. "Rýchlosť času" stands directly under the row of buttons above it with no gap: add the
      normal spacing between the button row and the slider below it, as between the other control
      groups. Test first, at 1440 and 1024; nothing else in the layout changes and the module
      must still fit both windows.
- Accepted: no measured points, the published fit labelled as such.
- Accepted: the agreement with the 28 measurements as measured, as "within the published
  uncertainties"; the measured figures are stated in the model page.
- Kept: the seven measured values quoted in the tests, with their citation.
- [x] A4. Freeman (1970): try once more to open it. If it does not open, it is removed from the
      sources of the page and from the documents as a source that was read, and the disc formula
      is credited to the paper of 1985 that uses it. No source is listed as opened that was not.
- Accepted: the fixes after the audit were not audited again; CI covers the final tree.

The approval of the merge holds only if the CI run is green and the merged tree is the tested
one.

Done, 2026-12-04:

- A1: the gap was 4 px at both widths and is 8 px.
- A4: the paper opened on this attempt
  (https://articles.adsabs.harvard.edu/pdf/1970ApJ...160..811F) and was read, so it stays a
  source; this replaces amendment 13. It gives the formula (equations 10 and 12) and the peak at
  2.151 scale lengths with 0.623 `(G M / h)^0.5`; the formula as computed here, and by the power
  series of DLMF, gives 2.150 and 0.6221. A test holds it to 0.002 and 0.001. Its Appendix A
  says that, if the radio rotation curve of NGC 300 is correct, matter beyond the visible galaxy
  is undetected; the sentence of the page about it is unchanged.

## Status

Kickoff received 2026-12-04 (implementer, branch `feature/galaxy-rotation-curves`).

### Handoff and merge, 2026-12-05

Handoff APPROVED by the owner, 2026-12-04, with the fix A1 and the answer A4. CI run
47485180378 passed on the squashed commit `8984fd2` of branch `ci/galaxy-rotation-curves-3`, on
the published `main` at `b4c04e8`: 74 unit test files, 1533 browser tests, 46 skipped. Its tree
is `3e7bc7cc1d3450416ce7a53bc596c49c882cbf7b`.

Merged into `main` as `e0251e7`, whose tree is the one CI tested, and tagged v0.0.11.
