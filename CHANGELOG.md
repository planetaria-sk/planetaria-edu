# Changelog

All notable changes to this project are documented here. Format: Keep a Changelog.
Versioning: Semantic Versioning.

## [Unreleased]

### Added

- SIM-022, round 6: the microwave background above the distance line among the objects, new ticks of the line
  (10, 20, 30, 50 Gly), two redshift examples (Abell 370, JADES-GS-z14-0) with the speed of recession today and a
  note that a speed above c is no contradiction, the distance modulus in the Cepheid example.
- SIM-022, round 5: ticks of every axis as data (a distance and a share of the width, the steps not equally wide),
  one published cosmology (Planck 2018) for every distance from a redshift, the edge shown as the quoted 46.5 Gly
  with the value the page computes and the value with the rate of the ladder, the cosmic microwave background as
  a landmark (z = 1089.92) in both views (under the line beside the edge in the second), kilometres on the radar
  axis, the radiation density worked out from T0 and N_eff, the Moon at its mean orbital radius (NSSDC) and the
  type Ia supernova SN 1997cj (Riess et al. 1998) with its picture.
- SIM-022, round 4: Venus, Vega, Polaris and Abell 370 as objects (Betelgeuse removed), 1E 0657-56 and
  "kopa galaxií Coma" as names, the published redshift after each distance beyond 1 Gly, a wide photograph of
  the Andromeda galaxy with M32 and M110, new pictures with registry records, and one drawn star for the
  Cepheids of the Galactic centre.
- SIM-022: real photographs (ESO, ESA/Hubble, ESA/Webb, Spitzer) in place of the nine drawings, each with a
  registry record, a credit and a few words on what it shows; the edge label has more room.
- SIM-022, the cosmic distance ladder (Rebrík kozmických vzdialeností), revision 2: two views.
  "Rebrík" is an upright ladder of five rungs (radar, parallax, Cepheids, type Ia supernovae,
  redshift), further methods (gravitational sirens, baryon acoustic oscillations, the cosmic
  microwave background) that a switch shows, and the detail of the chosen rung on a logarithmic
  axis with pictures, distances and sources. "Kde ten objekt naozaj je" is one distance line from
  the Sun to the edge of the observable universe with seven objects as bars, the reach of each
  method, and five sliders of uncertainty. Distances of far objects and the edge come from the
  flat model of the platform. Slovak only (draft wording).
- SIM-022 after the owner's look: the two views are tabs on top of one panel; the further methods
  are dashed rungs of the ladder; the pictures are larger (76 px at 1440 x 900) and stand without a
  ring, drawings marked "kresba"; each range of the second view has an enlarged strip; the Cepheids of
  the Galactic centre (Matsunaga et al. 2011) are on the Cepheid rung; Virgo confirmed in its table;
  the caption of SN 1994D says its distance rests on H0 = 65.
- The reserved page "Kríza v kozmológii" (`crisis-in-cosmology/`).
- `flat-cosmology.js`: radiation density, the particle horizon, the age of the universe and the
  light travel time.

## [0.9.0] - 2026-12-07

### Added

- The content-complete baseline of the platform, reviewed by the owner on the live site. It has
  sixteen simulations, in the order of the home page: Komunikácia Zem - Mars; Cesta na Mars a
  štartovacie okná; Druhý Keplerov zákon; Newtonova hora; Prechody planét; Supernova Refsdal;
  Cefeidy a vzdialenosť; Gravitačná šošovka; Geocentrický a heliocentrický model; Zdanlivý spätný
  pohyb Marsu; Jupiterove mesiace; Rotačné krivky galaxií; Uhly na oblohe; Paralaxa hviezd; Od
  snímky ku knižnici objektov; Od hviezdneho poľa k exoplanéte. No page is in preparation. It
  was first prepared as 1.0.0; the version 1.0.0 is reserved for the new site design.
- Later versions follow semantic versioning: from 0.9.0 on, a new simulation or a new capability
  of a page is a minor version (0.10.0 next), a fix or a round of the owner's tweaks a patch
  version, and 1.0.0 or any major version only when the owner asks.
- SIM-014, angles on the sky, stage one (the common frame and part 1): a round horizon seen
  from a little above with the observer in its middle, the dome over it, a grid of the horizon
  system (or of right ascension and declination), the steps of 360, 180 and 90 degrees, the Sun and
  the first-quarter Moon, four Moons at 45, 90, 135 and 180 degrees each lit on the side that faces
  the Sun, and a row of the phases with the age in days. Each angle in degrees, arcminutes,
  arcseconds and milliarcseconds. Slovak only (draft wording). Parts 2 and 3 follow.
- SIM-014, angles on the sky, stage two: part 1 on the evening of the autumn equinox in a green
  landscape; part 2, the night sky of the same date at 22:45 summer time, facing north with both Dippers, the pointer line, Lyra, the
  Pleiades at three times the scale and a planet, five regions each opened in an eyepiece with
  its own scale bar and a photograph of the Pleiades by Stephen Rahn (CC0); part 3, a chart of
  sizes (Venus in five states, the planets at largest and smallest, the pairs of epsilon Lyrae,
  the parallax of Proxima Centauri against Neptune, a coin); a control of three choices.
- Model and data: the picture of the dome, the grids, the face and phases of the Moon, places of
  stars and the Sun for an observer (`docs/models/sky-angles.md`); a shared catalogue of stars,
  an extract of the HYG database to magnitude 6.5 (CC BY-SA 4.0) with its registry record and the
  script that rebuilds it.
- SIM-014, angles on the sky, stage three: the seas of the Moon as the approved schematic
  drawing of the page (the same face wherever a Moon is drawn); fewer field stars by one stated
  rule; "Veľký voz"; the pole and Polaris stated; Mizar A and B and the pairs of epsilon Lyrae
  drawn as pairs in the first view; the Pleiades in a square picture, moved and turned, with the
  Moon's disc; the enlarged Neptune with its dark spot and two bars; labels left out where there
  is no room; the row of the phases on the first screen at 1440 x 900 and 1024 x 768.
- SIM-014, angles on the sky, stage four: the night picture rebuilt as the approved sketch, the
  figures flat in true shapes at one scale and placed on the dome (the Dippers turned to the
  lean of 17 degrees at 22:06 CEST on 23 September 2026), no planet, no catalogue field stars,
  four regions; the Pleiades in a round view; epsilon Lyrae in one view; the day picture keeps its proportions at 1024 to 1199 px,
  the scale and assumptions under it.
- SIM-014, angles on the sky, last round: epsilon Lyrae in one view, a beam from each star
  opening into a round enlarged view of its close pair, two touching dots on the left in the same
  direction; the Moon of the Pleiades inside the round eyepiece, to the scale of the photograph.

### Fixed

- The row of the phases of SIM-014 printed a doubled degree sign ("45°°").
- The flaky browser test "frames without labels are identical from run to run": the note under
  the picture was rebuilt at every paint, which made the browser rasterise the rounded corner of
  the neighbouring box differently from run to run; it is now rewritten only when it changes.

## [0.0.19] - 2026-12-06

### Changed

- Cepheids and distance: the stars on the sky are brighter and their pulsation is plain at every
  preset (one mapping for the mean of a star, one for its swing); the page says the swing is
  exaggerated. SIM-007.2, .6, .10 amended.
- Planetary transits: the time axis fits the chosen transit by default, a switch restores the
  common axis of the group, and the first and last contacts of the planet, the rings and the moon
  are marked and named in a legend. SIM-005.12 and .7 amended.
- Planetary transits: the common depth axis is the square root of the depth (0 to 2 %), not
  logarithmic, so that an ingress is no longer a vertical drop; small planets draw small. SIM-005.4
  amended.
- Planetary transits: an optional layer of simulated measurements (dots, seeded, with two
  illustrative telescopes). While it is on the depth axis is linear and fitted to the option and
  the telescope, and the mean of each hour is drawn as a bar. SIM-005.10 amended.
- Cepheids and distance: the distance view is a map of three places (Milky Way, Small Magellanic
  Cloud, Andromeda) with new presets, a place control for star B and a row of how many times
  fainter B is; SIM-007.2, .8 and .9 amended. The distances are quoted with their uncertainty.
  The chart of the light curves is broken into two bands, one for each star, when the means differ
  by more than 3 mag.
- Kepler's second law: the comparison draws an area only as the planet sweeps it.

## [0.0.18] - 2026-12-06

### Added

- SIM-013, stellar parallax: the view from above and the view through a telescope as the Earth
  goes round the Sun, a slider of distance from the nearest star to 10 000 pc, five real stars
  with their published parallaxes, a second star, the two positions six months apart, and the
  limits of telescopes on the ground, Hipparcos, Hubble and Gaia with the measurement uncertainty
  drawn to the scale of the shift. Slovak only (draft wording).
- The address `angles-on-the-sky/` is reserved, with a page that says it is in preparation.
- Model: the parallax and the yearly path of a star, and the distance an instrument measures,
  documented and validated in `docs/models/stellar-parallax.md`.

### Changed

- Groundwork for a setting of the number format, decimal point or decimal comma, kept in the
  visitor's browser: the formatter, the interface kit and every page take it, and measured values
  reach the sentences through the formatter. There is no control for it yet, and with nothing
  stored every page reads as before. The scientific and localisation standards say so.

## [0.0.17] - 2026-12-05

### Changed

- SIM-004, Newton's cannon: the cannon stands at 2 km instead of 10 km, and the presets Mach 1 and
  Mach 5 became Mach 3 and Mach 10. The close-up has a scale of distances and a stretched one of
  heights, with the factor written in it and the height of the mountain marked; the ground curves
  away at these scales, and for Mach 10 the landing point over a flat Earth is marked beside the
  real one, with both distances. A sentence says that a ball dropped from that height falls as long
  as the shot at the speed of a car, and one why the real flight at Mach 10 is longer.

## [0.0.16] - 2026-12-05

### Added

- SIM-007, Cepheids and distance: two model Cepheids as points on the sky and with their
  distances, both light curves on one chart, sliders for period and distance, five presets and a
  table of values and ratios. It replaces the reserved page at the same address. Slovak only
  (draft wording).
- Model: the period-luminosity relation of classical Cepheids in the visual band, the distance
  modulus and the shape of the light curve, validated and documented in
  `docs/models/cepheid-distance.md`.

## [0.0.15] - 2026-12-05

### Added

- SIM-005, planetary transits: a star's disc with a planet crossing it and, in step with it, the
  light curve on one logarithmic depth axis, with an enlarged view for the marks of the Earth's
  Moon; planets of the Solar System, the Earth with the Moon, Saturn with its rings, three
  exoplanets and two illustrative models; radii, depths, brightness and duration. It replaces
  the reserved page at the same address. Slovak only (draft wording).
- Model: the light stopped by discs and rings in front of a uniform stellar disc, validated and
  documented in `docs/models/planetary-transits.md`.

## [0.0.14] - 2026-12-05

### Added

- SIM-016, from a star field to an exoplanet: an enlarged part of the first science image of TESS
  (NASA/MIT/TESS, recorded in the registry) on which seven stars dim over 400 illustrative days,
  from many times to once, one of them with the transits of a planet with a large moon, whose step
  changes with the moon's place, one a variable star, one with the transits of a planet with
  rings, and one dimming only once, early, with an illustrated eruption later; the curves carry a
  small seeded scatter. The dimming, the periods and the light curves are an illustration,
  strongly exaggerated, and the page says so; the stars are chosen by a seeded generator from the
  objects the shared detection finds on the image. A catalogue, in which a chosen star's row opens
  in place with a taller curve and a few words on its case, with a cut-out, a light curve and a
  state (one dip, candidate, repetition confirmed) for each star, shown by a colour and a symbol
  beside its circle on the picture, playback with a time slider, label switch, stepped mode for
  reduced motion. It replaces the reserved page at the same address. Slovak only (draft wording).

## [0.0.13] - 2026-12-05

### Added

- SIM-008, the gravitational lens: one point mass as a thin lens, in a side view with the two
  paths of light and in the observer's view with the computed images, arcs and Einstein ring.
  The source is moved by slider, by dragging or by a sweep; the mass is the learner's; presets
  after a star, a galaxy and a galaxy cluster. It replaces the reserved page at the same address.
  Slovak only (draft wording).
- Model: the Einstein radius, the two images, the brightening of a round source, and angular
  diameter distances in a flat universe, validated and documented in `docs/models/point-lens.md`.
  Constant: the parsec.

## [0.0.12] - 2026-12-05

### Added

- SIM-004, Newton's cannon: shots fired horizontally from a mountain at eight preset speeds, from a
  car to 13 km/s, above the escape speed, with their two-body paths, several shots on the stage
  together, and a true-scale close-up of the short falls. It replaces the reserved page at the same address.
  Slovak only (draft wording).
- Model: the conic of a horizontal launch, its impact on the sphere and the motion along it,
  validated and documented in `docs/models/newton-cannon.md`.
- Constants: the gravitational parameter and mean radius of the Earth, and the speed of sound at
  sea level of the U.S. Standard Atmosphere, 1976.

## [0.0.11] - 2026-12-05

### Added

- SIM-012, galaxy rotation curves: the rotation curve of the galaxy NGC 3198 from a published
  model of a disc and a dark halo, with a slider for the amount of dark matter, the published fit
  to the observations for comparison, the galaxy seen from above with markers that orbit at those
  speeds, the planets of the Solar System as a comparison, and the values at a chosen distance.
  It replaces the reserved page at the same address. Slovak only (draft wording).
- Model: circular speed, enclosed mass and orbital period for a thin exponential disc and a
  spherical halo, validated and documented in `docs/models/galaxy-rotation.md`.

## [0.0.10] - 2026-12-04

### Added

- SIM-011, Jupiter's moons: Jupiter and its four large moons on real dates, as seen from the
  Earth and from above, with a notebook of one row per night; the nights of Galileo's record of
  January 1610 beside what he wrote, and dates from 2000 to 2050. It replaces the reserved page
  at the same address. Slovak only (draft wording).
- Model: the four large moons on circles with the IAU rotation rates and poles, validated
  against JPL Horizons, and the long-range elements of the Earth and Jupiter for 1610
  (`docs/models/jupiter-moons.md`).

## [0.0.9] - 2026-12-04

### Changed

- SIM-015, image cut-outs: the page marks and saves the first 35 objects instead of 24. At
  1024 px and wider the controls and the status stand at the top of the right column, above the
  library, whose slots shrink with the column, seven to a row. A number at the edge of the picture
  reaches past it into the page margin instead of being cut off.

## [0.0.8] - 2026-12-04

### Added

- SIM-009, geocentric and heliocentric models: idealised circular orbits, in two scenes. Mars:
  the model with the Sun in the middle beside the one with the Earth in the middle, each with the
  path of Mars on the sky as that model gives it, and the backward motion marked. Venus: the
  model with the Sun beside the arrangement of Ptolemy, each with the disc of Venus and a row of
  its phases over one cycle, and what Galileo observed, with sources. It replaces the reserved
  page at the same address. Slovak only (draft wording).
- Model: circular coplanar orbits seen from the Sun and from the Earth, the stationary points and
  backward motion of an outer planet, and the phase, distance and greatest elongation of Venus in
  both arrangements, validated and documented in `docs/models/circular-models.md`.
- Constants: the orbit radius of Venus and the sidereal periods of Venus, the Earth and Mars.

## [0.0.7] - 2026-12-04

### Changed

- Stage labels keep one fixed position; on the transfer to Mars the ship's label no longer
  changes sides, and the label of Mars stands above right.

### Removed

- The shared code that chose between label positions.

## [0.0.6] - 2026-12-04

### Added

- SIM-015, from an image to a library of objects: the Hubble Ultra Deep Field as published by
  ESA/Hubble (CC BY 4.0, recorded in the registry); a button that marks the first 24 of the
  objects a documented brightness threshold finds on it, and one that sends a cut-out of each to
  a library; choosing by pointer and keyboard. No machine learning. It replaces the reserved
  page at the same address. Slovak only (draft wording).

## [0.0.5] - 2026-12-04

### Added

- SIM-010, the apparent retrograde motion of Mars: the orbits of the Earth and Mars seen from
  above beside the path of Mars on the sky, in step, on real dates, for any of the 118
  oppositions from 1800 to 2050. The backward motion is marked in both views from the same
  samples. Jupiter and Saturn appear where they lie in the sky view. Controls for date, time
  scale, opposition, kept lines of sight and labels; stepped mode for reduced motion. Slovak
  only (draft wording). It replaces the page in preparation at its address.
- Model: the direction of a planet seen from the Earth, the oppositions of Mars, its stationary
  points and the length and arc of the backward motion, validated against JPL Horizons and
  documented in `docs/models/geocentric-directions.md`.
- Orbital elements of Mercury, Venus, Jupiter and Saturn (JPL, Table 1).
- A reserved page for the coming simulation "Od hviezdneho poľa k exoplanéte" (SIM-016), at its
  permanent address `site/simulations/star-field-transits/`, listed on the home page among those
  in preparation. Slovak only.

## [0.0.4] - 2026-12-04

### Added

- SIM-003, Kepler's second law, in place of its reserved page: a planet on an ellipse with the
  Sun at a focus, two areas swept in equal times around perihelion and aphelion, and on request a
  comparison: a copy of each area turns, with its area held at every step, into a rectangle of
  one common width, and an equals sign joins the two. Eccentricity 0 to 0.80, interval 15 to 90
  days, play, pause, scrub and a stepped mode for reduced motion. Slovak only (draft wording).
- Swept sectors of an ellipse, the speed along an orbit and the area-preserving transformation
  of a sector into a rectangle in `site/lib/physics/`, documented in `docs/models/`.
- Shared kit: label placement gained an option to keep a label clear of drawn lines; no page
  used it.
- A reserved page for the coming simulation "Od snímky ku knižnici objektov" (SIM-015), at its
  permanent address `site/simulations/image-cutouts/`, listed on the home page among those in
  preparation. Slovak only.

## [0.0.3] - 2026-12-04

### Added

- SIM-006, Supernova Refsdal, a labelled illustration: a side view of five lights on drawn
  paths past a galaxy cluster beside a schematic telescope view in which four images appear
  close together and a fifth later. The lens is not calculated and no number comes from the
  animation. The real event is told in cited facts, with one Hubble image (CC BY 4.0), the
  first third-party asset, recorded in the registry. Slovak only (draft wording).
- A rule for illustrations in the scientific standard (section 1, rule 5).
- The browser tests derive their two ports from the name of the checkout directory, so that two
  checkouts can run them at the same time; two environment variables override them.
- Reserved pages for the planned simulations (ten when added, nine since SIM-006 is
  published), at their permanent addresses under `site/simulations/`: title, description, a
  star field, disabled playback buttons, a notice that the simulation is still being worked on,
  and links to the home page, SIM-001 and SIM-002. Slovak only (draft wording). A test fixes
  the list of all twelve addresses.
- The git hooks refuse a link to an AI session in a commit message or in an added line of a
  push; `CLAUDE.md` states the rule.
- Shared kit: the playback buttons can be built on their own.

### Changed

- The landing page lists all twelve simulations, the published ones apart from those in
  preparation.
- A slider of the shared kit writes its readout only when the text changes.
- The language standard's form of address (informal singular) is confirmed by the owner.

## [0.0.2] - 2026-12-03

### Added

- SIM-002, transfer to Mars and launch windows: a launch inside a window, or a visible wait for
  the next one; the ship coasts along its transfer orbit and meets Mars; phase angle, distance
  and light delay on the way; the idealised textbook case beside the flight; the limit of a
  launch window stated on the page. Slovak only (draft wording).
- Lambert solver, two-body propagation and the launch-window search with a generated table of
  the windows from 2000 to 2050, documented in `docs/models/`.
- A switch that shows or hides the stage labels, in the shared kit and on both simulations;
  on by default, restored by reset, and a parameter of frame rendering. Added to the platform
  requirements (PL-4.6) and the visual standard.
- Placement of a stage label clear of the other labels, used for the ship of SIM-002.

### Changed

- The landing page links to both simulations.

## [0.0.1] - 2026-12-03

### Added

- Repository conventions, engineering rules, standards (scientific, visual, localisation,
  assets), planning structure, licences and the commit guard.
- Development tooling (Vitest, Playwright, ESLint, Prettier, TypeScript check-only), the
  full gate (`bash scripts/test-all.sh`) and a CI workflow that runs it on push and pull request.
- Shared core: simulation clock, seeded generator (mulberry32), single number and unit
  formatter (decimal point, U+202F thousands separator, U+2212 minus).
- Localisation loader and the first Slovak locale file (draft wording).
- Shared interface kit: playback controls, numeric panel, labelled slider, base stylesheet
  with design tokens, animation-frame driver with a stated dt cap.
- Seeded star field generator and a device-pixel-ratio canvas fit.
- Interface kit showcase page under `tests/showcase/` (a test fixture, not published).
- SIM-001, Earth-Mars communication: Earth and Mars on elliptical orbits from JPL mean
  elements, a radio signal and its reply with real light times, nearest and farthest dates,
  blocking and disruption near the Sun with a switch to ignore them, a stepped mode for
  reduced motion, and frame-by-frame reproducibility. The orbital time scale can be set to
  10, 20, 50 or 100 days per second and is always stated. Slovak only (draft wording).
- First scientific models (`site/lib/physics/`) with their documentation in `docs/models/`.
- Shared kit: clock start time and movable end, text rows in the numeric panel, scrub label,
  step, formatter and seek handler in the playback controls, slider readout formatter, and a
  Slovak date composed from the locale file.

### Changed

- The placeholder front page is now a Slovak landing page that links to the first simulation.
