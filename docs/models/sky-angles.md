# Angles on the sky

Modules: `site/lib/physics/angles.js` (size, distance and angle, the four units, separations,
phases), `sky-position.js` (sidereal time, precession, altitude and azimuth, the place of the
Sun), `dome.js` (the picture of the dome), `sky-grid.js` (the grids), `moon-face.js` (the seas,
the age, the terminator), `directions.js`, `star-catalogue.js` (the shared catalogue of stars),
`sky-figures.js` and `sky-catalogue.js` (data), `night-sky.js` (places of stars at the night
hour, groups placed for the page), on top of `constants.js` and `planets.js`; the steps of part 1
in `site/lib/core/day-view.js`, the night picture in `night-view.js`, the four regions in
`region-view.js`, the chart of sizes in `size-chart.js`; drawing in `site/lib/render/dome-scene.js`,
`moon-scene.js`, `eyepiece-scene.js` and `size-chart-scene.js`; loading of the catalogue in
`site/lib/ui/load-catalogue.js`. Used by SIM-014.

All sources on this page were opened on 2026-12-05 or 2026-12-06.

## Equations

Angles are in radians inside the model.

- An object of size `s` at distance `d`, seen from the perpendicular through its middle, spans
  `theta = 2 atan(s / 2d)`; `d = s / (2 tan(theta / 2))`.
- Separation of two directions with right ascension `a` and declination `D`, `da = a2 - a1`:
  `atan2( hypot(cos D2 sin da, cos D1 sin D2 - sin D1 cos D2 cos da),
  sin D1 sin D2 + cos D1 cos D2 cos da )`.
- Greenwich mean sidereal time, hours: `6.697375 + 0.065709824279 D + 1.0027379 H +
  0.0000258 T^2` (`D` days from J2000 to the previous midnight, `H` hours UT, `T` centuries).
- Precession: a catalogue direction is turned along the ecliptic by `5028.796195 T +
  1.1054348 T^2` arcsec, with the obliquity `23.43928 deg - 46.8" T`.
- Altitude and azimuth of declination `D` at hour angle `H`, latitude `f`:
  `sin h = sin f sin D + cos f cos D cos H`, azimuth from north through east
  `atan2(-cos D sin H, sin D cos f - cos D cos H sin f)`.
- The Sun: ecliptic longitude opposite the Earth of `planets.js`, plus the precession.
- The Moon of part 1: on the ecliptic, at the stated angle east of the Sun. The lit share of its
  disc is `(1 - cos e) / 2` for the angle `e` from the Sun; the terminator is an ellipse as wide
  as `cos e` times the radius; the age is `e / 360 deg` of the synodic month.
- The dome: an orthographic view of the sphere of directions from behind the observer and the
  elevation `E` (10 degrees) above the horizon. With `phi` the azimuth from the direction faced:
  `x = cos h sin phi`, `y = sin h cos E + cos h cos phi sin E`. The horizon is an ellipse of half
  widths 1 and `sin E`; the sphere outlines as a circle of radius 1. The dome is drawn on the
  half of the sky in front, `cos phi >= 0`.
- The lit side of a drawn Moon points from its place on the picture to the place of the Sun on
  the picture. The face is fixed to the lit side by the position angle chi of the bright limb,
  measured from the Moon's north through east (Meeus, Astronomical Algorithms, chapter 48):
  `face = lit + 90 degrees + chi`, with chi computed from the directions of the Moon, the Sun
  and the pole. A test places each waxing Moon on the picture and in the row and finds the centre
  of Mare Crisium in the lit part and, at 45 and 90 degrees, Oceanus Procellarum in the unlit part.
- Sunset: the time at which the altitude of the Sun, from the model above, crosses zero, by
  bisection from noon to 20:00 UT, whole seconds.
- The way back from a point of the picture to a direction (`domeDirection`): bisection on the sine
  of the altitude, the inverse of the dome for the half in front. It places the pole point of the
  dome (Polaris of the chart of the Dippers) and nothing else is placed by hand.
- Night: the charts. `chartOffsets(centre, stars)` gives each star its separation `rho` and position
  angle `pa` from the centre (positions moved by proper motion since J2000, precessed) and from them
  `east = rho sin pa`, `north = rho cos pa`; a figure is drawn at `x = -east`, `y = north` (north up,
  east to the left), times the one scale of the page. The Dippers are centred on Dubhe and turned
  clockwise by `lean - atan2(x_polaris, y_polaris)`, with Polaris moved to the pole point; the lean
  is 17 degrees. The hour is the minute of 23 September 2026 (17:00 to 24:00 UT) at which the angle
  from Dubhe, between the zenith and Polaris, on the real sky is nearest 17 degrees: 20:06 UT.
- The lean of the pointer line from the vertical is the signed angle at Dubhe between the
  direction to the zenith and the direction to Polaris, from the sphere; on the flattened picture
  the same line leans more, and the page gives both.
- The ratio of the pointers: the separation Dubhe-Polaris divided by that of Merak-Dubhe, about
  5.3, written "about 5". The ticks lie on the great circle from Dubhe towards Polaris, each as far
  after the last as Merak is from Dubhe.
- The view of a region: an azimuthal map about the middle of the region, east to the left and
  north up; a star at separation `rho` and position angle `pa` lies at `(rho sin pa, rho cos pa)`
  and the scale is that of the field.
- Venus (part 3): for a Sun-Venus-Earth angle `i` the distance to the Earth follows from the
  triangle with the two orbit radii, `d = a cos i + sqrt(e^2 - a^2 sin^2 i)`, the lit share is
  `(1 + cos i) / 2` and the diameter is `2 atan(R / d)` for the radius of Venus. Five states at
  `i` = 0, 60, 90, 120, 155 degrees.
- The planets (part 3): published least and greatest apparent diameters (NASA); computed from
  radius and nearest and farthest distance they agree within 5 per cent (Mars farthest 12 per
  cent). Saturn's rings are flattened by the sine of the tilt (12 degrees, an illustration).
- The coin: the distance at which a diameter spans an angle, `d = s / (2 tan(theta / 2))`.
- The seas: the page's own schematic drawing, approved by the owner as a sketch and not a map.
  Ten ellipses `[x, y, rx, ry]` in units of the radius of the disc (y down, north up), listed in
  `moon-face.js` and drawn clipped to the lit part; the unlit part, in earthshine, shows them a
  little darker. Positions and sizes are not measured and are not taken from the gazetteer. A sea
  counts as lit for the tests when its centre or any of 24 points of its outline lies in the lit
  part (so Oceanus Procellarum is partly lit at 135 degrees).
- The background of the night picture: twelve faint dots at fixed places, proportional to the
  sketch's (x, y at 820 x 538 scaled with the width, radius 1.3 or 0.9 px). They are an illustration
  and the picture says so; no catalogue field star is drawn, so no thinning rule is needed.
- Polaris and the pole: the celestial pole stands due north at the altitude of the latitude
  (48.7 degrees); Polaris is 0.6 degrees from it at the hour shown (computed, not typed).
- The Pleiades in the eyepiece: a round picture. The photograph is moved up by a quarter of its
  short side (112.5 arcmin, so 28.1 arcmin) and turned clockwise by 17 degrees, and the names turn
  with it. North is found from the named stars by a least-squares fit of the angle between the
  catalogue direction and the picture; with the 17 degrees a turn of this size does not put north
  at the top, so the page says which way north lies (17 degrees to the right of the top). The
  Moon's disc, 31.6 arcmin, stands in the free dark area at the bottom right of the circle, under
  the dashed circle of the cluster, to the scale of the photograph, with the same face as
  everywhere; the bar of 60 arcmin stands under the circle.
- Epsilon Lyrae in the eyepiece: one view. The two stars, 208 arcsec apart, stand as far to the
  left as the view allows at the scale of the field, each as two dots just touching in the
  direction of the position angle of its pair (`pairDirection`, east to the left, north up). From
  each star, as the tip, a beam (the triangle to the two tangent points on the round view) opens
  to the right into a round view, a filled disc with no outline, in which the same pair is drawn at
  8 times the scale, in the same direction (dots touching where the true gap at that scale is
  smaller than the dots), with the short line between the two and its value. The enlargement is
  stated between the views.
- The close pair of the first view of Mizar A and B: drawn
  as two dots that touch where the true gap at the scale of the view is smaller than the dots;
  the text says the true gap is much smaller than drawn and is shown in the enlarged view.
- The chart: the diameter of Neptune on the chart is the largest apparent one, 2.4 arcsec (the
  mean, 2.3, is not used); a bar of that length stands above the enlarged disc and the bar of the
  parallax of Proxima Centauri (768 mas) under it.
- Labels with no room: every label has one fixed offset from its anchor (PL-4.7) and none is moved
  to make room. On a small picture a label that would stand on one placed before it, or outside
  the picture, is left out; the most important are placed first (directions, the observer, the
  measures, the names of the figures, then the grids). The browser tests check every state at
  four widths: no two labels shown stand on one another.
- Venus half lit at greatest elongation, from mean distances: distance to the Earth
  `sqrt(au^2 - orbit^2)`.
- The distance of a star in parsecs is 1 000 divided by its parallax in milliarcseconds.

## Assumptions

- Observer at 48.7 degrees north (requirement) and 19.5 degrees east (a choice). Part 1 shows the
  evening of the autumn equinox, 23 September 2026, at the moment of sunset, which the page
  computes by bisection on the altitude of the Sun (16:33 UT, 18:33 Central European Summer Time,
  Sun at azimuth 269.6 degrees, on the western horizon). The Moons at 45, 90, 135 and 180
  degrees from the Sun then stand at altitude 12.5, 17.9, 12.5 and 0.0 degrees and azimuth
  226.0, 179.6, 133.2 and 89.6 degrees (the architect's figures: 12.5, 17.9, 12.5 and 226, 180,
  134). The full Moon rises on the eastern horizon, at V. The Moons are low, which the owner
  accepts; a test keeps their enlarged discs clear of the hills and the conifers of the far rim
  at three sizes of the picture. The dates tried before this one: 15 March 2027 in the first
  build, 21 December 2026 in the first instruction of stage two; the equinox was chosen for the
  sun to set due west.
- Part 2 shows the same date later that night: 23 September 2026 at 20:45 UT (22:45 Central
  European Summer Time), Sun at -36.2 degrees, in the dark of astronomical night, with the Big
  Dipper to the lower left of the pole, its bowl on the right and its handle on the left, Dubhe at
  20.8 degrees (20.7 in the owner's sketch). The hour is the minute, among those from 17:00 UT to
  midnight with the Sun below -18 degrees, in which the pointer line drawn from Merak to Polaris
  leans closest to the 17 degrees of the sketch on the flattened picture (16.9 degrees there, 10.2
  on the sky). A test tries every minute. About ten in the evening (the owner's estimate) gives a
  Dipper standing higher and the line leaning 30 degrees, so the page keeps the hour of the
  sketch. Found by
  scanning the evening for the lean and place of the sketch.
- The small tilt of the Moon's orbit to the ecliptic is neglected: the Moon stands on the
  ecliptic at the stated angle from the Sun. The real Moon of 15 March 2027 stands about 4
  degrees off the ecliptic. Libration is neglected.
- The four Moons of step 4 are those of four days, each placed as at sunset of its day, on the
  sky of one evening; the page says that the picture is composed.
- No atmosphere: no refraction, no twilight, no brightness of the sky.
- Positions of stars: the shared catalogue holds the positions of the HYG database, for epoch
  and equinox 2000.0; proper motion is applied along a straight line, precession by the formula
  above; nutation, aberration and the motion of the ecliptic are neglected. Universal time stands
  in for the time scale of the planetary elements.

## Drawing

- The Sun and the Moons are drawn much larger than they are, and the page says by how much (the
  Moon about ten times). The seas are schematic ellipses of the page's own approved
  drawing. The landscape, the observer and the colours of the sky are illustrations.
- The unlit part of the Moon is drawn faintly; the 45 degree crescent shows earthshine.
- The landscape is green: grass, hills and conifers by day, the same dimmed by night. By day every
  label stands on a dark pill so that it reads on ground and sky. By night the names stand in the
  type of the approved sketch with no pill (constellation names 12 px pale blue, star names 10 to
  11 px near white, angles and region numbers bold in the accent); sizes scale with the width of
  the picture, 10 px at least. A browser test measures the labels of the night picture against what
  is behind them (WCAG 2 contrast at least 4.5).
- The night picture is composed as the approved sketch. Each figure is a flat chart: an azimuthal
  equidistant chart about a catalogue position (`chartOffsets`), north up and east to the left as
  the sky is seen from inside, so that its shape is true. All figures share one scale, the
  sketch's 6.27 px per degree at an 820 px wide picture, scaled with the width; the Pleiades alone
  are drawn 3 times larger. Their places on the dome, relative to each other, are an illustration
  and the picture says so.
- The two Dippers are one rigid chart centred on Dubhe, so that distances from Dubhe are true (the
  pointers 28 degrees, Megrez to Dubhe within 3 per cent), translated so that Polaris stands at the
  pole point of the dome (on the line rising from S, at an altitude equal to the latitude) and
  turned so that the line from Dubhe to Polaris leans 17 degrees to the right of the vertical. The
  hour for that lean is found on the real sky by a search over each minute of 17:00 to 24:00 UT on
  23 September 2026: 20:06 UT, 22:06 CEST, lean 17.03 degrees; the picture states date and hour.
- Alcor is moved outward from Mizar along its true direction to 0.9 degrees, so that it can be
  seen; the region view of Mizar and Alcor shows the true gap (about 12 arcminutes). Lyra has Vega
  at the sketch's place and Epsilon as two dots side by side; the Pleiades have Alcyone at the
  sketch's place and eight named stars at their true relative positions.
- There is no planet and there are no catalogue field stars: twelve faint dots at fixed places
  proportional to the sketch's stand in for the sky, and the picture says they are an illustration.
  Every star of a figure comes from the catalogue.
- Polaris stands 0.6 degrees from the pole. The explanation below the module says the pole stands
  due north at the altitude of the latitude, 48.7 degrees, that Polaris lies within a degree of it
  and how the lean on the sky and on the picture compare.
- The eyepiece view of the Pleiades is round, the photograph turned 17 degrees clockwise with
  north stated; the Moon's disc stands inside it, at the bottom right, to the scale of the
  photograph, and the bar of 60 arcminutes under it. Epsilon Lyrae is one view: the two stars at the
  left, each as two touching dots, with a beam from each opening into a round view of its close
  pair at 8 times the scale, with its separation.
- The features on the planets (belts, spots, caps, rings), Saturn's tilt and Neptune's dark spot
  are illustrations. The chart is a comparison and not the sky.

## The photograph of the Pleiades

The photograph (Stephen Rahn, CC0; registry record `rahn-pleiades-m45`) comes with no scale. The
platform measured it on 2026-12-06: seven catalogue stars (HYG, J2000: Atlas, Maia, Merope,
Taygeta, Pleione, Celaeno, HIP 17776) were found in the file by their centroids and fitted by a
rotation and a scale, with the sky orientation (east to the left) assumed. Result: 2.392 arcsec per
pixel of the original (4144 x 2822), a field of 165.2 x 112.5 arcmin, north to the left and east
down in the file, the middle of the file 71 arcsec east and 113 arcsec north of the centre of the
cluster; root-mean-square residual 19 arcsec, about two pixels of the original. The instrument
named on the Commons page (a Celestron Rowe-Ackermann 8-inch, 400 mm; a camera with 4.63 micrometre
pixels, both by their makers) gives 2.387 arcsec per pixel, 0.2 per cent less. The page rotates
the picture by a quarter turn, north up, and a test places six of the stars on the photograph
within 40 arcsec.

## Validity range and limitations

- The places of the stars and the Sun hold for dates near the one shown.
- The close pairs of epsilon Lyrae are drawn as they stood in 1991 (2.54 and 2.34 arcsec); the
  Washington catalogue gives 2.10 and 2.40 arcsec for 2025.
- The published extent of the Pleiades, 110 arcmin, comes without a statement of what it
  measures; the brightest named stars span about 1 degree.
- The limit of the eye, 1 arcminute, is a round figure; measures of the hand are approximate.
- Venus is computed on circular orbits, so its largest drawn diameter, 56.3 arcsec at phase angle
  155 degrees, is below the published 66.1; the page says so.
- The distance of the Pleiades, 444 light years, is that of the description of the photograph on
  Wikimedia Commons; a better source is in the backlog.
- The scale of the photograph of the Pleiades is measured by the platform (see below), not
  stated by its author.

## References

1. HYG database v4.2, <https://www.astronexus.com/projects/hyg>, CC BY-SA 4.0; extract to
   magnitude 6.5 in `site/assets/data/catalogues/hyg-v42-bright.json`, registry record
   `hyg-bright-extract`, rebuilt by `scripts/build-star-catalogue.js`. Compared with the
   Hipparcos Catalogue, ESA 1997, VizieR I/239 (terms CC BY-NC 3.0 IGO, "Credit: ESA").
2. Cross index HD-DM-GC-HR-HIP-Bayer-Flamsteed, VizieR IV/27A.
3. U.S. Naval Observatory: approximate sidereal time, <https://aa.usno.navy.mil/faq/GAST>;
   celestial navigation data, <https://aa.usno.navy.mil/api/celnav> (reference altitudes and
   azimuths).
4. <https://en.wikipedia.org/wiki/Axial_precession>, <https://en.wikipedia.org/wiki/Axial_tilt>.
5. NASA fact sheets, <https://nssdc.gsfc.nasa.gov/planetary/factsheet/>: Moon, Sun, Venus, Mars,
   Jupiter, Saturn, Uranus, Neptune.
6. Pleiades, <https://astropixels.com/openclusters/M45-01.html>.
7. EarthSky, Venus at greatest elongation,
   <https://earthsky.org/astronomy-essentials/venus-before-sunrise-greatest-elongation/>.
8. Gaia DR3, VizieR I/355 (parallax of Proxima Centauri, 768.0665 mas).
9. Washington Double Star Catalog, VizieR B/wds.
10. E. E. Mamajek et al. 2010, <https://arxiv.org/abs/0911.5028> (Mizar and Alcor).
11. A. Tokovinin 2021, <https://arxiv.org/abs/2109.09118> (epsilon Lyrae).
12. European Central Bank, euro coins, common sides: 1 euro, 23.25 mm.
13. Plus Magazine, What can we see?; EarthSky, Sky measurements; NASA Night Sky Network, Measure
    the Night Sky (the eye and the hand).
14. Slovak Wikipedia, <https://sk.wikipedia.org/wiki/Zoznam_s%C3%BAhvezd%C3%AD> (names of
    constellations).
15. NASA Moon Fact Sheet, <https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html>
    (synodic period 29.53 days, updated 11 January 2024).
16. IAU Gazetteer of Planetary Nomenclature (USGS), <https://planetarynames.wr.usgs.gov/>: centre
    and diameter of the ten seas, read 2026-12-06 (feature numbers in `moon-face.js`); the values
    equal the table "List of plains on the Moon" of the English Wikipedia. The page no longer draws
    the seas from these values (the owner's approved sketch replaced them) and no longer cites
    them.
17. U.S. Naval Observatory, phases of the Moon in 2027,
    <https://aa.usno.navy.mil/api/moon/phases/year?year=2027> (first quarter 15 March, 16:25 UT).
18. Stephen Rahn, The Pleiades Star Cluster, Wikimedia Commons (CC0),
    <https://commons.wikimedia.org/wiki/File:The_Pleiades_Star_Cluster_(48824393137).jpg>, read
    2026-12-06 (licence, author, instrument, distance of 444 light years in the description).
19. NASA NSSDCA, Saturnian Rings Fact Sheet,
    <https://nssdc.gsfc.nasa.gov/planetary/factsheet/satringfact.html> (radii of the rings in
    Saturn radii: C inner 1.239, B 1.526 to 1.950, Cassini division to 2.030, A to 2.270).

## Validation

Reference values are independent of the model code (`tests/unit/physics/sky-position.test.js`,
`dome.test.js`, `sky-grid.test.js`, `moon-face.test.js`, `star-catalogue.test.js`,
`angles.test.js`, `sky-catalogue.test.js`, `tests/unit/core/day-view.test.js`,
`tests/unit/render/dome-scene.test.js`).

| Quantity | Reference | Tolerance | Reason |
|---|---|---|---|
| sidereal time | Aries hour angle of the observatory (3) | 0.01 degrees | approximate formula |
| altitude and azimuth of named stars, the Sun | observatory (3) | 0.05 degrees | neglected motions |
| separations of named stars | published values (10, 9) | as in the tests | two epochs |
| apparent diameters of planets | fact sheets (5) | 5 per cent | printed to 0.1; Saturn's flattening, about 3.5 per cent |
| Venus half lit | 24.76 arcsec on 3 January 2027 (7), 24.17 computed | 1 arcsec | mean distances against those of the day |
| the dome | an independent construction of the same view, point by point | 1e-12 | rounding |
| the stars of the extract | Hipparcos Catalogue (1), 12 bright stars, proper motion undone | 1 arcsec | the epochs differ; see below |
| the bright limb of the Moon | Meeus (chapter 48) position angle of the bright limb | 1e-9 | rounding |
| equinox evening, 23 September: Moons at 45, 90, 135, 180 degrees | architect's figures, altitude 12.5, 17.9, 12.5, 0, azimuth 226, 180, 134, 90 | 0.6 and 2 degrees | architect's computation |
| Dubhe-Megrez, Dubhe-Merak (part 2) | 10.23 and 5.37 degrees from Hipparcos (1) | 0.03 degrees | two epochs |
| Mizar-Alcor, Mizar A-B | 708.55 arcsec (10), 14.4 arcsec (9) | 2 and 0.1 arcsec | two epochs |
| the pairs of epsilon Lyrae | 206.8 to 209.9 arcsec (9); 2.1 and 2.4 arcsec in 2025 (9) | 0.5 arcsec | the pairs move |
| Venus far side of the Sun | 9.7 arcsec, published least (5) | 1 per cent | circular orbit |
| planets, largest and smallest | published (5), computed from radius and distance | 5 per cent (Mars farthest 12) | the printed digits |
| the photograph on the catalogue | six stars found in it (see above) | 40 arcsec | 2 pixels of the original |
| the coin | diameter times 206 265 (12) | 1e-6 | exact |

The positions of the HYG database agree with the Hipparcos Catalogue (epoch J1991.25) to within
0.6 arcsec once the proper motion of 8.75 years is applied. The declinations agree to 0.001
arcsec. The right ascensions differ by up to 0.6 arcsec (Dubhe): the database appears to add the
proper motion in right ascension, a motion on the sky, to the angle of right ascension without
dividing by the cosine of the declination. The page applies the proper motion itself, with the
division.

## Slovak terminology

| English | Slovak |
|---|---|
| angle on the sky | uhol na oblohe |
| degree | stupeň |
| arcminute | uhlová minúta, also oblúková minúta; symbol ′ |
| arcsecond | uhlová sekunda; symbol ″ |
| milliarcsecond | uhlová milisekunda; symbol mas |
| horizon, zenith | obzor, zenit |
| equinox, solstice | rovnodennosť, slnovrat |
| the Big Dipper | Veľký voz |
| phases of the Moon | fázy Mesiaca: nov, dorastajúci kosáčik, prvá štvrť, dorastajúci Mesiac, spln, ubúdajúci Mesiac, posledná štvrť, ubúdajúci kosáčik |
| parallax | paralaxa |
| names of constellations | as in the list of reference 14 |

The Slovak Wikipedia pages "Uhlová minúta" and "Uhlová sekunda" (<https://sk.wikipedia.org>) give
both uhlová and oblúková and the symbols. The milliarcsecond was not found there; "uhlová
milisekunda" is a choice. The page "Fáza Mesiaca" names nov, prvá štvrť, spln and posledná
štvrť; the names of the other four phases are the choice of the architect and the owner
(2026-12-05). No source opened gives all four as the page writes them.
