# SIM-022 Rebrík kozmických vzdialeností (The cosmic distance ladder)

Status: Accepted 2026-12-07 - approved by the owner from a sketch.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `cosmic-distance-ladder` (address approved by the owner 2026-12-07) · Baseline mode: none

Kind of content: Explainer with computed examples. The ranges of the methods and the
distances of the objects are published values, each with its source. The worked examples
are computed by the models of the pages that teach each method. The uncertainties the
learner sets are the learner's own, and the page says so.

This page closes the series on distances: angles on the sky (SIM-014), stellar parallax
(SIM-013), Cepheids and distance (SIM-007).

## Learning goal

No single method measures every distance in the universe. Each reaches only so far, and
each is calibrated by the one below it: from radar in the Solar System, through parallax
and Cepheids, to exploding stars and the expansion of the universe. So an error at the
bottom is carried all the way to the top.

## Requirements

- SIM-022.1 One picture. A single logarithmic axis of distance from the Moon to the most
  distant galaxies, on which every division is ten times farther, marked in round values
  (1 au, 1 pc, 1 kpc, 1 Mpc, 1 Gpc). Familiar objects stand on it at their published
  distances: at least the Moon, the Sun, an outer planet, the nearest star, a nearby star
  cluster, the centre of the Galaxy, the Small Magellanic Cloud, the Andromeda galaxy, two
  clusters of galaxies, and a distant galaxy.
- SIM-022.2 The methods are drawn above the axis as rungs that climb to the right, each a
  bar over the range of distances in which it works, from a source: radar and laser
  ranging; parallax; Cepheids; supernovae of type Ia; the redshift with Hubble's law.
  Inside the parallax rung the reach of the instruments of the parallax page is marked,
  from that page's own data.
- SIM-022.3 Where two neighbouring rungs reach the same distances, the band they share is
  marked and named as the calibration of the upper rung by the lower. Between radar and
  parallax there is no shared band: the link is drawn differently and named, because
  parallax rests on the size of the Earth's orbit, which radar measures.
- SIM-022.4 The learner chooses an object, by clicking or tapping it on the axis, by moving
  a marker along the axis, and by one select for the keyboard and the screen reader. A line
  runs up through the rungs; the rungs that reach that distance are highlighted; a panel
  gives the distance in parsecs, light years and kilometres with the light travel time, and
  spells out the chain of rungs under it, down to the astronomical unit. The chain lists
  only the rungs that apply to the chosen object, from the one that reaches it down to
  radar.
- SIM-022.5 The learner chooses a rung. A panel says in two sentences how the method works,
  gives one worked example, and links to the page that teaches it where one exists. The
  example is computed by that page's model, called from this page, never copied as
  numbers: parallax from `parallax.js`, Cepheids from `cepheid.js`, the redshift from the
  platform's cosmology code. Radar and laser ranging use the light time; supernovae use
  the distance modulus with a published peak brightness.
- SIM-022.6 The interactive part of the third step: how errors climb. Each rung has a slider for the
  uncertainty of that method, in percent of the distance, starting from a published
  typical value where one can be sourced and otherwise from a value labelled as an
  example. The page shows, for every rung, its own uncertainty and the uncertainty
  accumulated from all rungs under it, under one stated rule (independent errors add in
  quadrature), and says in one sentence that an error shared by a whole calibration is
  carried up in full.
- SIM-022.7 In the third step the accumulated uncertainty is made visible in three places
  at once: at the right end of each rung as one number, the uncertainty accumulated up to
  and including that rung; on the chosen object as a range, drawn in an enlarged linear
  view under the picture because a few percent cannot be seen on the logarithmic axis; and
  in the panel, as the distance with its range.
- SIM-022.8 The page ends with what this means: the rate of expansion found by this ladder
  and the rate inferred from the early universe do not agree within their stated
  uncertainties. Both published values are given with their sources and uncertainties,
  and the page shows what the learner's own setting of the sliders does to the ladder's
  value, since that value scales inversely with the distances. The page states that the
  cause is not known and claims nothing more.
- SIM-022.9 Scale honesty near the picture: the axis is logarithmic; the bars show where a
  method is used, not sharp limits; the objects on the axis are marks, not drawings to
  scale.
- SIM-022.10 The label switch (PL-4.6), fixed label positions (PL-4.7), reset, keyboard
  operation of every control. Nothing on the page moves by itself; a change animates
  briefly and, with reduced motion, takes effect at once.
- SIM-022.11 Layout: one picture on the left, as large as the module allows; on the right
  what belongs to the step on view (SIM-022.12). The explanation and the sources are below.
  Each step fits 1440 x 900 and 1024 x 768 without scrolling, also with a wider font.
- SIM-022.12 The page has three steps, chosen by a control of three choices above the
  picture: "Rebrík", "Priečky" and "Chyby". The picture (axis, objects, rungs, calibration
  bands, the link of radar to parallax) is the same in all three; what is drawn on it and
  what stands beside it changes with the step. The chosen object and the chosen rung are
  kept when the step changes.
  1. "Rebrík" (what the ladder is): the line through the chosen object and the rungs that
     reach it lit, no uncertainty on the rungs; beside it the panel of the distance and the
     chain (SIM-022.4).
  2. "Priečky" (how each rung works): the chosen rung lit, each rung chosen by clicking it;
     beside it the choice of rung and what SIM-022.5 lists.
  3. "Chyby" (how errors climb): one number at the right end of each rung and the line
     through the chosen object; beside it the sliders, the rule, and the result of
     SIM-022.8; the enlarged linear view of SIM-022.7 under the picture.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| 1 pc in au | 648 000 / pi | exact by definition |
| Light time to the Moon and to the Sun | published mean distances over the speed of light | constants module |
| Distance of each object on the axis | published value | source for each in the contract |
| Range of each method | published statement of its reach | source for each; the page says these are not sharp limits |
| Parallax example | the value `parallax.js` gives | same code as SIM-013 |
| Cepheid example for the Andromeda galaxy | the value `cepheid.js` gives | same code as SIM-007 |
| Supernova example | distance from the modulus for a published peak absolute magnitude | source in the contract |
| Redshift example | distance from the recession speed and a published expansion rate, for a small redshift | source in the contract |
| Accumulated uncertainty | square root of the sum of the squares of the rungs up to and including it | exact under the stated rule |
| Expansion rate against the sliders | inversely proportional to the ladder's distances | exact |
| The two published expansion rates | values with uncertainties | one source each, quoted |

## Later version (not part of this requirement)

Further rungs (the brightest red giants, main-sequence fitting of clusters), and a page of
its own on the disagreement about the rate of expansion.
