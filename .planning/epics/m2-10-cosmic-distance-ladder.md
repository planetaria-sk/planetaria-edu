# Epic E2.10: The cosmic distance ladder (SIM-022)

Milestone: M2

Contract status: APPROVED 2026-12-07 by the owner, amended the same day for revision 2 of
the requirement (see Amendments), with the requirement file
`docs/requirements/simulations/sim-022-cosmic-distance-ladder.md`, the title "Rebrík
kozmických vzdialeností" and the address `cosmic-distance-ladder/`.

## Scope

A new page at `site/simulations/cosmic-distance-ladder/`. One logarithmic axis of distance
from the Moon to the far galaxies, with familiar objects on it and five methods of
measuring distance drawn above it as rungs. Where rungs share distances, the lower
calibrates the upper. The learner chooses an object and sees which rungs reach it and the
chain beneath; chooses a rung and sees how it works with a computed example; and sets an
uncertainty for each rung to see how errors climb, ending with the two published values of
the rate of expansion that do not agree. Kind of content: explainer with computed examples.

The owner approved a sketch. A rendering of it is the reference for the look of the
picture and the right-hand panels; the building session is told where it is.

NOT included (backlog): further rungs; a page on the disagreement about the rate of
expansion; any animation that runs by itself; video files; an English locale.

## Rules

Built under `.planning/epics/batch-2026-12-rules.md`, with these points:

- This page is built by the integrating session, which also runs the gate, but only on the
  owner's word after he has looked at the page.
- One stop before the gate: a screenshot checkpoint for the owner.
- Stop rule: a command refused because of its form is repeated in the plain form, as
  separate commands; a plain single command refused twice means stop and report; a refusal
  is never worked around by other means.
- Web sources are read in a plain form: one simple request per source saved to a file in
  the scratch directory and read with the Read tool, or the read-only web-fetch agent.
- Chore c9 applies: every measured value in a text goes through the formatter by a
  placeholder; the page is added to the number format tests.

## Decisions already made (owner and architect, 2026-12-07)

- Five rungs, in this order from the bottom: radar and laser ranging; parallax; Cepheids;
  supernovae of type Ia; the redshift with Hubble's law.
- The link from radar to parallax is drawn as a dotted arrow named "základňa paralaxy:
  1 au", not as a shared band.
- The interactive part is the sliders of uncertainty, one per rung (SIM-022.6, .7).
- The default object is the Andromeda galaxy, the default rung the Cepheids: the example
  then agrees with the Cepheid page's preset for Andromeda.
- Colours of the rungs are data colours of this page; none is the interface's accent. The
  accent marks the chosen object, the chain and the calibration bands.

## Decide and record

- The distance of each object on the axis, the reach of each method, the peak brightness of
  a type Ia supernova, and the two rates of expansion with their uncertainties: each from a
  source you open, with the sentence or table entry quoted. The Small Magellanic Cloud,
  the Andromeda galaxy and the Galactic centre are already sourced on the Cepheid page:
  use the same values and sources. A value you cannot source is left out, and the page is
  built without it; if a whole rung cannot be sourced, stop and report.
- The starting value of each slider: a published typical uncertainty where you can open
  one; otherwise a round value labelled on the page as an example. The range of each
  slider.
- The enlarged linear view of SIM-022.7: where it sits and what range it shows.
- How the chain reads for objects that only the lower rungs reach, and for the two rungs
  at the top.
- The wording of the one sentence on shared errors (SIM-022.6) and of the closing
  statement (SIM-022.8), kept to what the sources say.
- Units and precision of every number. Slovak terms from a source for terminology or the
  forms the i18n standard prescribes.

## Model

New pure code under `site/lib/physics/`: the reach of a set of methods at a distance; the
chain under a rung; the accumulated uncertainty; the scaling of the expansion rate. The
worked examples call the existing models (`parallax.js`, `cepheid.js`, the cosmology
code): no formula of another page is written a second time. Model page in `docs/models/`.

## Acceptance criteria

- [ ] The page is served at `site/simulations/cosmic-distance-ladder/`; the home page lists
      it under "Simulácie"; the directory policy test lists the address.
- [ ] SIM-022.1 to .11 each demonstrated by a named test or capture.
- [ ] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [ ] Every range, distance and published uncertainty on the page traces to a quoted
      sentence or table entry of a source that was opened.
- [ ] The examples are proven to come from the other pages' models: a test fails if a
      value of an example differs from what that model returns.
- [ ] The page states its kind of content and what is not to scale, near the picture.
- [ ] The label rule (PL-4.7) holds, proven by a test; no two labels lie on each other for
      any choice of object, at 1440, 1024 and 390.
- [ ] The module fits 1440 x 900 and 1024 x 768 without scrolling, also with a wider font,
      and every state is also read with a wider font, as on the CI machine.
- [ ] Standard browser tests: no console errors, every control, nothing shifts layout,
      subpath, four viewports, label switch, reduced motion, keyboard.
- [ ] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; completion audit by a
      fresh read-only agent; CI green on the commit that is merged.

## Amendments (decisions made while building, and anything approved later)

Decisions made by the implementer, 2026-12-07, for the owner's review at the checkpoint:

- A1, the objects: eleven, nearest first: Mesiac, Slnko, Saturn, Proxima Centauri, Plejády, stred
  Galaxie, Malý Magellanov mrak, Andromeda, kopa v Panne, kopa vo Vlasoch Bereniky, vzdialená
  galaxia. Saturn replaces Neptune: the source of radar says only "at least as far as the orbit of
  Saturn". The farthest galaxy is placed by its spectroscopic redshift z = 14.32 and is not named.
- A2, the bars: radar from the Moon to the orbit of Saturn; parallax from Proxima to the limit of
  Gaia (`1 au / tan(10 sigma)`, 3.3 kpc); Cepheids from delta Cephei to z = 0.01; supernovae from
  z = 0.001 to 2.26; redshift from z = 0.0233 to 14.32. Bands: parallax with Cepheids, Cepheids
  with supernovae, supernovae with redshift. Radar and parallax share none: a dotted arrow, "základňa
  paralaxy: 1 au".
- A3, the sliders: 0.001 to 20 per cent, logarithmic. Starting values: radar 0.001 and Cepheids 1.0
  and redshift 0.5 are examples; parallax 1.0 (Riess et al. 2021) and supernovae 1.24 (0.027 mag)
  are published. They are not the published error budget, which the page says.
- A4, the accumulated uncertainty is the quadrature sum from the bottom rung up to the rung that is
  the top of the chosen object; the rate range uses the sum of all five rungs.
- A5, the marker is a slider on the axis (arrow keys 0.1 decade, Page keys 1 decade, Home and End),
  drag on the picture, snap within 0.06 decade of an object, a glide of 0.12 s unless motion is
  reduced. Nothing moves by itself.
- A6, the enlarged view is linear from half to one and a half times the chosen distance, under the
  picture.
- A7, the cosmology of the page: flat, H0 = 73.04 km/s/Mpc, Omega_m = 0.315; with the early rate the
  far distances would be about 8 per cent greater, which the page says.
- A8, the worked examples: Moon (radar), Proxima (parallax), star V1 of Andromeda (Cepheids), Coma
  (supernovae, 98.4 Mpc against the published 98.5 ± 2.2) and z = 0.0233 (redshift).

Instruction of the owner after the first checkpoint, 2026-12-07 (the page was correct and too much at
once, three lessons on one screen; the fault was in the requirement). The requirement is amended
by the owner's instruction: SIM-022.4, .6, .7 and .11 and a new SIM-022.12. A1 to A8 stand.

- A9, three steps, "Rebrík", "Priečky" and "Chyby", chosen above the picture by a control of three
  choices; the picture is the same in all three; the chosen object and rung, the marker and the
  sliders are kept across steps; reset goes back to the first step.
- A10, step one: the line through the chosen object and the rungs that reach it lit; beside it the
  panel (parsecs, kilometres and light time; the row of the range is gone) and the chain, which
  lists only the rungs that apply, from the one that reaches the object down to radar. An object is
  chosen by tapping its dot or its name on the axis, by the marker, and by one select for the
  keyboard and the screen reader; the grid of eleven buttons is gone.
- A11, step two: the chosen rung lit, each rung chosen by clicking it or by its button; beside it
  the two sentences, the worked example and the link to the page of the method. No line for the
  object: the page says which object is kept. The sentence on the instrument marks and the marks
  themselves show only with the parallax rung chosen in this step.
- A12, step three: at the end of each rung one number, the uncertainty accumulated up to and
  including that rung (the thin underlines are gone); beside it the sliders, the rule, the two
  published rates and the learner's range, and the closing statement; the enlarged view under the
  picture. The notes on shared errors and on the enlarged scale moved to the explanation; one line
  stays near the sliders on which starting values are published and which are examples.
- A13, built as: the number of a rung stands at its left end where the picture has no room at its
  right (supernovae and redshift on narrow pictures); in this step the link of radar to parallax
  starts beyond the number of radar. The height of the picture follows the step (480 px or more in
  steps one and two, 470 px or more in step three) so that each step fits 1024 x 768, also with
  the wider font.

(Revision 1 amendments above, kept for the record; revision 2 below replaces them where it differs.)

### Revision 2 of the requirement, 2026-12-07 (owner)

The owner reviewed the built page (one picture, then three steps) and asked for a new
design, approved from a second sketch. Requirement revision 2 replaces revision 1 in full,
and this amendment replaces the Scope, the Decisions and the acceptance line "SIM-022.1 to
.11" above. Everything else in this contract stands.

- Scope: the page has two views, "Rebrík" (an upright ladder with the detail of a chosen
  rung) and "Kde ten objekt naozaj je" (one distance line with seven objects as bars and
  five live sliders). In addition a reserved page at `site/simulations/crisis-in-cosmology/`
  with the title "Kríza v kozmológii", made the way the platform's reserved pages are made,
  listed on the home page under "Pripravujeme".
- The work continues on the existing branch. Model code, sources and tests that still
  apply are kept; the three steps, the horizontal ladder and their tests are removed. No
  history is rewritten.
- Decided: rungs run from top to bottom; the further methods are beside the ladder and
  hidden by default; the default rung is the Cepheids; errors add in quadrature; units are
  au, then ly, kly, Mly, Gly; far objects by their distance today; the Hubble constant is a
  link and not a rung; the Small Magellanic Cloud is not in view 2 (it would lie on the
  Large one).
- Decide and record, in addition: for every object, the source that shows by which method
  its distance was measured (SIM-022.5); which place inside the Galaxy stands on the
  Cepheid rung and with what caption; the parameters of the cosmology used for the
  distances today and for the edge; for every picture the photograph, its licence as
  verified on the source's own page, and its registry record, or the decision to draw it
  (SIM-022.6); the size of each picture file, kept small.
- Acceptance: SIM-022.1 to .17 each demonstrated by a named test or capture; a test proves
  that no labels of view 2 lie on each other at 1440, 1024 and 390, also with a wider font;
  a test proves that the bars, the ranges and the edge follow the sliders; the link to
  `crisis-in-cosmology/` opens the reserved page; every photograph has a registry record
  and a credit.
- Version on merge: `v0.10.0`.

### Decisions made while building revision 2 (implementer, 2026-12-07), for the owner's review

- B1, objects: seventeen, five rungs. Radar: Mesiac, Slnko, Saturn. Parallax: Proxima Centauri,
  Betelgeuse, delta Cephei, 47 Tucanae. Cepheids: Veľký Magellanov mrak, Andromeda, M101, kopa vo
  Panne. Supernovae: SN 1994D, kopa vo Vlasoch Bereniky, SN 1997ff. Redshift: 3C 273, Bullet
  Cluster, JADES-GS-z14-0. View 2 shows seven of them: Slnko, Proxima, Veľký Magellanov mrak,
  Andromeda, SN 1994D, 3C 273, JADES-GS-z14-0.
- B2, no place inside our Galaxy stands on the Cepheid rung: no opened source gives a distance of a
  Galactic place derived from Cepheids. The place was dropped. Delta Cephei is a parallax and
  cluster-membership distance and stands on the parallax rung, with the caption saying so. The
  parallax rung reaches 47 Tucanae (4.45 kpc, Chen et al. 2018).
- B3, Saturn is located by Cassini radio ranging; radar is only stated to reach at least as far.
  The caption says so.
- B4, the edge of the observable universe is the particle horizon of the page's cosmology (flat,
  H0 73.04, Omega_m 0.315, Omega_r 8.35e-5 from Gott et al. 2005): 42.6 Gly. The usual 46.5 Gly is
  not reproduced (46.1 Gly with H0 67.4). The page shows 42.6 Gly and says it depends on H0.
  (Superseded in round 5, see C9: one Planck cosmology, the quoted 46.5 Gly shown.)
- B5, labels take two heights by turns (the sketch), widths fixed by the stage width, rows taller
  for narrower labels; two places of one height keep 40 px apart so that pictures do not touch.
- B6, pictures: photographs only where the agency's terms page shows free use (Moon, Sun, Saturn,
  Proxima, M101, SN 1994D, 3C 273, Betelgeuse, JADES-GS-z14-0); drawings (own, CC0) for the rest.
  The Betelgeuse picture is an ALMA radio image, the Moon picture a Clementine mosaic, the 3C 273
  picture a coronagraph image; the captions say what each is.
- B7, unsourced: that the distance of 3C 273, the Bullet Cluster and JADES-GS-z14-0 follows from the
  redshift (the page says "computed by the model of the page"); the meaning of h65 for SN 1994D
  (read at h65 = 1); the row of Virgo in Freedman et al. 2001 Table 8 (not checked against the
  tables); no published distance of JADES-GS-z14-0; Omega_r from Gott, not Planck.
- B8, the view keeps its labels at any width; narrow screens use more rows, never overlap. The
  switch of labels hides all text of both views.

### Round after the owner's look at the checkpoint (implementer, 2026-12-07)

Requirement amended by the owner (tabs, further methods inside the ladder, larger pictures, enlarged
strips). Decisions made:

- C1, tabs: one panel, a tab list with automatic activation (arrow keys, Home, End, roving tab stop),
  the two panels labelled by their tabs. The reset and the label switch stand at the right end of the
  tab row.
- C2, the further methods are rungs of the ladder after the redshift, dashed, no calibration link,
  each marked "nezávislé od predchádzajúcich". All eight fit 1440 x 900 and 1024 x 768, also in a wider font.
- C3, pictures: 76 px at 1440 x 900 in both views; 56 px at 1024 x 768 (two rows of labels at 76 px do
  not fit the height of the window with the sliders); 48 px at 390. No ring, no disc, no backing square
  (the drawings were regenerated without it; their hashes in the registry are updated). A drawing carries the
  word "kresba" on it and in the credits. The photographs are 192 px, sharp at 76 px on a 2x screen.
- C4, enlarged strips: +/-25 per cent of the distance each side, linear, the same for all seven objects
  and the edge; each stands inside its label, between the text and the picture; the edge's stands at the
  left of its label. A note under the strips names them as enlarged.
- C5, sources: the Galactic place is back, "cefeidy pri strede Galaxie", 7.9 kpc, Matsunaga et al. 2011
  (opened text: Cepheid period-luminosity distance to Cepheids within 40 pc of the Galactic centre).
  Virgo confirmed in Table 8 of Freedman et al. 2001 (14.6 +/- 0.3 Mpc, five galaxies). SN 1994D: h65 is
  H0 / 65 in Jha et al. 2007, so the distance rests on an assumed rate; the caption says so and the value stays.
- C6, a stage keeps 30 px free at both ends of the distance line on a narrow stage, so that a picture is
  never cut.

## Status
- C7, photographs: the nine objects that were drawings now show real photographs (ESO, ESA/Hubble, ESA/Webb,
  Spitzer), each with its own registry record, a credit and, in the credit line, a few words on what it shows
  (infrared, the host or a part, a field and not the object). No drawing is left; the six drawings and their
  records were removed. The last line under the edge label has room (EDGE_ROOM 48). SN 1994D: no distance by
  supernova light without an assumed rate was found; the caveat stays (see the model document).
- C8, objects and pictures, round 4: Venus on the radar rung (least distance, 38.2 million km); Polaris (Hubble
  parallax of Polaris B) and Vega on the parallax rung in place of Betelgeuse; Abell 370 on the redshift rung;
  Coma renamed "kopa galaxií Coma"; the Bullet Cluster named 1E 0657-56 with "(Bullet Cluster)" on a second line;
  the redshift beside every distance beyond 1 Gly. Pictures: Coma (Niittee, CC BY 4.0), Andromeda with M32 and
  M110 (Astrobond, CC BY-SA 4.0), Abell 370 (ESA/Hubble, CC BY 4.0), Venus (Magellan radar, NASA/JPL), Polaris
  (Hubble, near-ultraviolet), Vega (Ayoub, CC0); the Cepheids of the Galactic centre are one drawn star.
- C9, round 5: the detail axes and the distance line of the second view take their ticks from data
  (`DETAIL_TICKS`, `LINE_TICKS`); an object stands between its two neighbouring ticks by the logarithm of its
  distance; the radar axis has "1.5 mil. km" for 0.01 au and the Sun piece reaches 2 au. One cosmology, Planck 2018
  (H0 67.4, Omega_m 0.315, Omega_r 9.21e-5 from T0 = 2.7255 K and N_eff = 3.046), for every distance from a
  redshift; the edge is the quoted 46.5 Gly, the page computes 46.1 Gly, the rate of the ladder gives 42.6 Gly. The
  microwave background is a landmark at z = 1089.92, 45.22 Gly; in the second view its label and picture stand under
  the line beside the label of the edge, its mark on the line apart from the edge. The Moon is 384 400 km, its mean
  orbital radius (NSSDC). The type Ia between 1 and 10 Gly is SN 1997cj (Riess et al. 1998, Table 5, z 0.50,
  mu_0 42.40: 6.57 Gly), picture ESA/Hubble opo9802a; iPTF16geu was removed.
- C10, round 6: the microwave background stands above the line among the objects (a landmark: no bar, no enlarged
  strip), the ticks of the distance line give the far end room (10, 20, 30, 50 Gly), no vertical line crosses a
  label or a picture, the note on the strips ends before the edge. The redshift rung has two examples, Abell 370 and
  JADES-GS-z14-0, with the speed of recession today H0 D (0.340 c and 2.33 c); the Cepheid example names the distance
  modulus and links the module. The picture of SN 1997cj is accepted under the ESA/Hubble terms (CC BY 4.0).
