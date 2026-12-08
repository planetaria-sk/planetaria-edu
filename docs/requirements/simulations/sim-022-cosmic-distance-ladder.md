# SIM-022 Rebrík kozmických vzdialeností (The cosmic distance ladder)

Status: Accepted 2026-12-07, revision 2 - approved by the owner from a second sketch after
he reviewed the first build. Revision 2 replaces revision 1 in full. Amended the same day
after the owner's look at the build (tabs, further methods inside the ladder, larger
pictures, an enlarged view of each range).

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `cosmic-distance-ladder` (address approved by the owner 2026-12-07) · Baseline mode: none

Kind of content: Explainer with computed examples. The ranges of the methods and the
distances of the objects are published values, each with its source. The worked examples
are computed by the models of the pages that teach each method. The uncertainties the
learner sets are the learner's own, and the page says so.

This page closes the series on distances: angles on the sky (SIM-014), stellar parallax
(SIM-013), Cepheids and distance (SIM-007). It opens the way to a page on the crisis in
cosmology, which is reserved by this requirement and built later.

## Learning goal

No single method measures every distance in the universe. Each reaches only so far, and
each is calibrated by the one before it: from radar in the Solar System, through parallax
and Cepheids, to exploding stars and the expansion of the universe. So an error in a near
method is carried all the way to the edge of the observable universe.

## Requirements

Two views in one panel with tabs along its top: "Rebrík" and "Kde ten objekt naozaj je".
The picture of each view has the whole width of the module.

### View 1: Rebrík

- SIM-022.1 An upright ladder. Five rungs, distance growing from top to bottom: radar and
  laser ranging; parallax; Cepheids; supernovae of type Ia; the redshift. Each rung carries
  its name and its reach in words. The links between rungs are named: from radar to
  parallax "základňa: 1 au"; into the Cepheids and into the supernovae "kalibruje"; into
  the redshift "meria konštantu H₀". Under the last rung the ladder ends at the edge of the
  observable universe, with its distance and the note that its size depends on H₀.
- SIM-022.2 A switch "Ukázať ďalšie metódy" adds three further methods into the ladder
  itself, as rungs in the order of their reach: standard sirens (gravitational waves),
  baryon acoustic oscillations, and the cosmic microwave background. They are drawn
  differently from the five rungs (a dashed edge), carry no calibration link, and are
  marked as independent of the rungs before them. Choosing one opens its detail like any
  rung, with two sentences on what it measures. They are hidden by default.
- SIM-022.3 Choosing a rung opens its detail beside the ladder: the name; two sentences on
  how the method works; what calibrates it and what it calibrates; a link to the page that
  teaches it where one exists; and one worked example. The example is computed by that
  page's model, called from this page, never copied as numbers: parallax from
  `parallax.js`, Cepheids from `cepheid.js`, the redshift from the platform's cosmology
  code. Radar and laser ranging use the light time; supernovae use the distance modulus
  with a published peak brightness. The default rung is the Cepheids.
- SIM-022.4 The detail has a distance axis that gives the chosen rung's reach the full
  width, with ticks at round distances. The steps between ticks need not be equally wide:
  the owner sets where each tick stands so that the pictures are spread evenly, and an
  object stands between its two neighbouring ticks by the logarithm of its distance. A note
  on the axis says that the steps are not equally wide. Everything nearer and everything
  farther is squeezed into a short hatched strip at each end, named as squeezed, with the
  other rungs' objects as dots. The far end of the axis is the edge of the observable
  universe.
- SIM-022.5 Typical objects of the chosen rung stand on that axis at their published
  distances, each with a picture, its name and its distance, joined to its place on the
  axis by a vertical line. At least: for radar and laser the Moon, Venus, the Sun and Saturn; for
  parallax Proxima Centauri, Vega, Polaris and one globular cluster; for the Cepheids one
  place inside the Galaxy where a source supports it, a Magellanic Cloud, the
  Andromeda galaxy, one galaxy with a supernova of type Ia, and the Virgo cluster; for the
  supernovae SN 1994D in NGC 4526 and two farther hosts; for the redshift the quasar 3C 273,
  two clusters of galaxies and JADES-GS-z14-0. Every object farther than 1 Gly also carries
  its published redshift beside its distance, for example "31.2 Gly (z = 14.32)". An object stands on a rung only if a source
  shows that its distance has been measured by that method; where the method is a variant
  (for example Cepheids of type II), the caption says so.
- SIM-022.6 The pictures are large enough to recognise the object, at least 72 px across at
  1440 x 900, and stand without a ring or a disc behind them. Pictures of the objects are real photographs where one exists with a verified
  licence that allows free use, each with a registry record and a credit on the page.
  Otherwise the picture is a drawing, labelled as a drawing. No asset that costs a fee.

### View 2: Kde ten objekt naozaj je

- SIM-022.7 One distance line from the Sun to the edge of the observable universe. It has
  three parts, and the page says so on the line: a short piece for the Sun; a break; tight
  tenfold steps from 1 ly to 1 Mly; wider tenfold steps from 1 Mly to the edge. Within each
  part everything is drawn true to that part's scale.
- SIM-022.8 Seven objects lie on one row above the line, each as a bar and a mark at its
  published distance: the Sun, Proxima Centauri, the Large Magellanic Cloud, the Andromeda
  galaxy, SN 1994D, the quasar 3C 273 and JADES-GS-z14-0. The bar covers the distances that
  are possible with the uncertainties set below. Each object's picture, name, distance,
  uncertainty in percent and range stand above it, joined to its place by a vertical line;
  the labels stand at two heights so that none lies on another. The edge of the observable
  universe is a bar as well. Because a few percent is only a few pixels on a line that
  spans many powers of ten, each object also has a small enlarged view of its range on a
  linear scale, the same fixed span in percent for every object, named as enlarged.
- SIM-022.9 Under the line, five strips show how far each method reaches, on the same
  scale, in the colours of the rungs.
- SIM-022.10 The interactive part. Five sliders under the picture, one per method, the last
  named "Červený posun a H₀", each for the uncertainty of that method in percent of the
  distance. Each shows its own value and the value accumulated with all methods before it,
  under one stated rule (independent errors add in quadrature). Moving a slider changes at
  once the bars, the ranges and the edge of the observable universe. A control returns the
  sliders to their starting values. A starting value is a published typical uncertainty
  where one can be sourced, otherwise a value labelled as an example. The page says in one
  sentence that an error shared by a whole calibration is carried on in full, and in one
  sentence that real objects of one method differ in how well they are measured.

### Both views

- SIM-022.11 Units. Kilometres near the Earth (the Moon, and ticks below a tenth of an
  astronomical unit), astronomical units up to a light year, then light years: ly, kly, Mly,
  Gly. Every abbreviation of a unit on an axis is an `abbr` element with its full meaning
  (for example "1 000 svetelných rokov"). The Sun is also given in light minutes.
- SIM-022.12 The farthest objects are placed by their distance today, the same kind of
  distance as the edge of the observable universe, computed from the published redshift by
  the platform's cosmology code. The page says so in one sentence and gives the light
  travel time beside it.
- SIM-022.13 The Hubble constant is not a rung. It is what the supernova rung measures and
  what turns a redshift into a distance. The page uses one published, self-consistent
  cosmology (Planck 2018) for every distance it computes from a redshift. The edge of the
  observable universe is shown as the commonly quoted 46.5 Gly, with its source (owner's
  decision); the page states in one sentence the value its own cosmology gives and that
  the figure depends on the parameters, and in one sentence what the edge would be with
  the rate of expansion measured by the ladder.
- SIM-022.13a The cosmic microwave background is a landmark, like the edge and not an
  object of a rung: the surface from which that light comes, at its published redshift
  (about 1090), at the distance today that the page's cosmology gives. It is shown in both
  views just inside the edge, with its redshift, and the sliders do not move it, because
  its distance does not rest on the ladder.
- SIM-022.14 The page ends with what this means: the rate of expansion found by this ladder
  and the rate inferred from the early universe do not agree within their stated
  uncertainties. Both published values are given with their sources and uncertainties. The
  page names this the crisis in cosmology, states that the cause is not known, claims
  nothing more, and links to the page `crisis-in-cosmology/`. That address is reserved by
  this requirement as a "Pripravujeme" page with the title "Kríza v kozmológii", so that
  the link works.
- SIM-022.15 Scale honesty near the picture: which axes are logarithmic and where the scale
  changes; the reach of a method is where it is used, not a sharp limit; the pictures of
  the objects are not to scale.
- SIM-022.16 The label switch (PL-4.6), fixed label positions (PL-4.7), keyboard operation
  of every control. Nothing on the page moves by itself; a change animates briefly and,
  with reduced motion, takes effect at once.
- SIM-022.17 Layout: the tabs of the views on top, the picture as large as the module
  allows; the explanation and the sources below. Each view fits 1440 x 900 and
  1024 x 768 without scrolling, also with a wider font. On a narrow screen the labels of
  view 2 may stand in more rows, but never on each other.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| 1 ly in au | from the constants module | defined values |
| Light time to the Moon and to the Sun | published mean distances over the speed of light | constants module |
| Distance of each object | published value | source for each in the contract |
| Method by which each object's distance was measured | published statement | source for each; decides the rung it stands on |
| Range of each method | published statement of its reach | source for each; the page says these are not sharp limits |
| Parallax example | the value `parallax.js` gives | same code as SIM-013 |
| Cepheid example for the Andromeda galaxy | the value `cepheid.js` gives | same code as SIM-007 |
| Supernova example | distance from the modulus for a published peak absolute magnitude | source in the contract |
| Distance today of 3C 273 and JADES-GS-z14-0 | from the published redshift by the cosmology code | checked against an independent published value |
| Edge of the observable universe | from the cosmology code for the stated parameters | checked against a published value |
| Accumulated uncertainty | square root of the sum of the squares of the methods up to and including it | exact under the stated rule |
| The two published expansion rates | values with uncertainties | one source each, quoted |

## Later version (not part of this requirement)

Further rungs (the brightest red giants, main-sequence fitting of clusters); the page on
the crisis in cosmology; pages on the microwave background and on baryon acoustic
oscillations.
