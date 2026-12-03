# Light time and the Sun's effect on the Earth-Mars link

Modules: `site/lib/physics/light-time.js`, `geometry.js`, `extrema.js`; state in
`site/lib/core/earth-mars-state.js`. Used by SIM-001. Planet positions: `kepler-orbits.md`.

All sources on this page were opened on 2026-12-02.

## Equations

- Light time of a signal sent at t0: solve `|r_receiver(t1) - r_sender(t0)| = c (t1 - t0)` by
  fixed-point iteration. Each step gains about four digits (planet speed over c). The residual
  is required to be below 1 m. Upper bound measured: below 0.03 m for departures every
  7 minutes from 2000-01-01 to 2050-01-01, both directions (7 513 922 cases, largest
  0.025 m). Coarser samplings find smaller maxima (daily at 00:00: 0.011 m; daily at 12:00
  and hourly: 0.017 m), so the figure is a bound on the sample, not a proof for every instant.
- Round trip: the outbound light time plus the light time of a reply sent from Mars at the
  moment of arrival.
- Distance shown: the Earth-Mars distance at one instant (the date shown, or the moment of
  sending while a signal travels). Delay shown: the light time, which also moves the signal.
- Signal position: linear in time from the sender's position at departure to the receiver's
  position at arrival.
- Sun-Earth-Mars angle (elongation): the angle at the Earth between the directions to the Sun
  and to Mars at one instant.
- Blocked: the segment of a leg passes closer to the Sun's centre than one nominal solar
  radius (695 700 km), in three dimensions.
- Disrupted: the Sun-Earth-Mars angle is below 2 deg. It is judged from the Earth: at
  departure for the outbound leg, and **when the reply reaches the Earth** for the reply.
- With the Sun's effects on, sending is refused if either leg is blocked or disrupted. With
  them off, both are ignored; distance and delays do not change.
- Time scales: orbital, 1 s = 10 days by default; the learner can choose 10, 20, 50 or
  100 days per second, and no computed value depends on the choice. Signal: the longest one-way
  light time of the window plays in 2.0 s, which gives 667.48 simulated seconds per second
  (shown as about 11 minutes); it is the same at every orbital speed. While the orbits run,
  "reply received" stays for 2 s of playing time at every orbital speed, also when the date
  window ends during it; the end of the date range is then shown.
- Nearest, farthest and longest light time: found by a one-day scan of the window and
  golden-section refinement.

## The disruption threshold is a planning assumption

The 2 deg threshold is not a physical limit. It depends on the radio band, the solar activity
and the equipment. Source: K. T. McBrayer, P. R. Chai and E. L. Judd (NASA Langley),
"Communication Delays, Disruptions, and Blackouts for Crewed Mars Missions", NTRS 20220013418,
p. 2: S-band unreliable below 4 deg, X-band below 2.3 deg, Ka-band below 1 deg; the Mars
Reconnaissance Orbiter held commands below 3 deg with restrictions below 5 deg; their analysis
assumes 2 deg. **The works the paper cites for those figures were not opened.** A NASA white
paper of 2023, "Mars Communications Disruption and Delay", also assumes 2 deg.

## Assumptions

- Signals travel in a straight line at c = 299 792 458 m/s.
- No relativistic delay and no plasma delay are modelled; refraction is ignored.
- Planets are points: no surface, rotation, antenna visibility or relay satellites.
- Mars replies instantly.
- The Sun is a sphere of the nominal radius; its corona appears only through the threshold.

## Validity range

2000-01-01 to 2050-01-01, as for the positions. In the window: the distance runs from
55.80 million km (2003-08-27) to 400.21 million km (2019-08-28); the longest one-way light
time is 1 334.96 s, the shortest trip plays in 0.28 s. There are 24 periods in which sending is
refused with the Sun's effects on (about 10 to 17 days each), and three in which the path is
blocked (2023-11, 2038-10/11, 2045-05; about 1 to 2 days each).

## Limitations

- Displayed precision: distance 0.1 million km, delays 0.1 minute. The distance error of the
  positions (up to 75 222 km) is about 0.25 s of light time.
- The start and end of a blocked period are less certain than its existence: the angle error
  of the positions is of the order of tens of arcseconds, close to a limit crossed slowly.
- While the orbits run, the page shows one date per frame. The blocked periods last about
  1.08 days (2038), 1.67 days (2023) and 1.97 days (2045), under 0.2 s of playing time even at
  10 days per second. At 100 days per second one frame at 60 per second covers 1.67 days, so
  the blocking of 2038 can fall between two frames; at a lower frame rate the others can too.
  The shortest blocking, that of 2038, can also be skipped at 50 days per second on a device
  running below about 46 frames per second.
  The disrupted periods around them last at least 10 days and are shown, with sending refused.
  Every date reached by scrubbing shows its own state.
- The drawing is a top view. The tilt of Mars's orbit is in the numbers but not visible, so a
  path can look as if it crosses the Sun when it passes above or below it.

## Drawing and scale

Orbits, planet positions, signal position and the small bright point that stands for the Sun's
disc are to scale. The glow around the Sun and the planets are enlarged for visibility: as fractions of half the
stage, glow 0.045, Earth 0.020, Mars 0.017 (planets at least 4 px). Half the stage is 1.8 au.
A note appears while a drawn signal path crosses the glow.

## References

- NIST CODATA, speed of light, https://physics.nist.gov/cgi-bin/cuu/Value?c
- IAU 2015 Resolution B3 (nominal solar radius),
  https://www.iau.org/common/Uploaded%20files/IAUGA2015-Resolution-B3-recommended-nominal-conversion.pdf
- McBrayer, Chai, Judd,
  https://ntrs.nasa.gov/api/citations/20220013418/downloads/ASCEND-Communication%20Delays,%20Disruptions,%20and%20Blackouts%20for%20Crewed%20Mars%20Missions.pdf
- NASA white paper,
  https://www.lpi.usra.edu/lunar/strategies/resources/M2M-ACR2023_MarsCommunicationDisruptionDelay.pdf
- JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api

## Validation

### Earth-Mars distance against JPL Horizons

Query: `COMMAND='499' CENTER='500@399' EPHEM_TYPE=VECTORS VEC_TABLE=3 VEC_CORR='NONE'
REF_PLANE=ECLIPTIC REF_SYSTEM=ICRF OUT_UNITS='KM-S' TIME_TYPE=TDB`, at 00:00.

| Date | Horizons, km | Model, km | Difference, km |
|---|---|---|---|
| 2000-01-01 | 276 291 231 | 276 285 954 | -5 277 |
| 2003-08-27 | 55 759 814 | 55 802 193 | +42 378 |
| 2010-05-01 | 192 469 180 | 192 487 112 | +17 932 |
| 2019-09-02 | 400 134 565 | 400 122 498 | -12 067 |
| 2027-02-20 | 101 415 246 | 101 403 316 | -11 930 |
| 2031-08-15 | 147 013 798 | 147 063 240 | +49 442 |
| 2045-05-02 | 368 218 486 | 368 214 289 | -4 197 |
| 2049-12-31 | 302 262 989 | 302 289 356 | +26 366 |

Tolerance 100 000 km (`geometry.test.js`). JPL's nominal errors give a budget of about
67 600 km, and the barycentre offset adds up to 4 942 km. **The tolerance was fixed after the
prototype errors had been seen**; the evidence is the worst case over 3 653 Horizons samples,
75 222 km.

### Sun-Earth-Mars angle against JPL Horizons

`EPHEM_TYPE=OBSERVER QUANTITIES='23'`, same target and centre, 00:00.

| Date | Horizons, deg | Model, deg |
|---|---|---|
| 2010-05-01 | 91.9765 | 91.9712 |
| 2019-09-02 | 1.0939 | 1.0942 |
| 2023-11-18 | 0.1338 | 0.1335 |
| 2045-05-02 | 0.1803 | 0.1822 |

Tolerance 0.03 deg: element errors, and Horizons gives the apparent angle.

### Other checks

| Quantity | Reference | Model | Tolerance | Test |
|---|---|---|---|---|
| Light time for 1 au | 499.004 784 s (exact definitions) | 499.004 784 s | 1e-6 s | `light-time.test.js` |
| Delay at 55 / 400 million km | 183.5 / 1334.3 s | 183.46 / 1334.26 s | 0.1 s | `light-time.test.js` |
| Light-time residual | zero | below 0.03 m (departures every 7 minutes, 2000 to 2050) | below 1 m | `light-time.test.js` |
| Disc blocking | hand-worked cases | agree | exact | `geometry.test.js` |
| Extremes | independent brute-force scan | agree | 1 h, 1 km | `extrema.test.js` |

## Slovak terminology

| English | Slovak |
|---|---|
| one-way delay | oneskorenie jedným smerom |
| round trip | tam a späť |
| link disrupted | spojenie rušené |
| the path is blocked by the Sun | cestu signálu zakrýva Slnko |
| idealised case | idealizovaný prípad |

Draft, subject to the owner's copy pass.
