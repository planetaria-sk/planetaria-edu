# Directions seen from the Earth, and the backward motion of Mars

Code: `site/lib/physics/geocentric.js`, `site/lib/physics/retrograde.js`. Used by SIM-010. The
heliocentric positions come from `site/lib/physics/planets.js` (see `kepler-orbits.md`).

## Equations

With the heliocentric positions of the Earth `E` and of a planet `P` at one instant, in the mean
ecliptic and equinox of J2000, and `d = P - E`:

- ecliptic longitude `lambda = atan2(d_y, d_x)`, taken in [0, 360 deg);
- ecliptic latitude `beta = atan2(d_z, sqrt(d_x^2 + d_y^2))`;
- distance `|d|`.

The Sun is seen in the direction `-E`.

- **Opposition of Mars**: the instant at which `lambda_Mars - lambda_Sun` is 180 deg. Found by a
  scan in steps of 10 days and a bisection to 1 s.
- **Stationary points**: the largest and the smallest longitude, carried continuously past 0 deg,
  within 100 days before and after the opposition. Found by a scan in steps of 1 day and a golden
  section refinement, to better than a minute.
- On the whole calendar day (TDB) of a stationary point the page calls the motion a standstill
  (`zastávka`); the instant itself is as computed above.
- **Backward motion**: from the first stationary point to the second. Its length is the time
  between them; its arc is the difference of the two longitudes.

## Assumptions

- The Earth-Moon barycentre stands for the centre of the Earth.
- The direction is that of the straight line between the two positions at the same instant: light
  time, aberration, precession and nutation are not applied. Light time shifts the direction of
  Mars by at most 15.1 arc seconds between October 2026 and June 2027.
- Time is TDB, in seconds from J2000.0.
- Longitudes are counted from the equinox of J2000. Almanacs usually count from the equinox of
  date; in 2027 the longitude of date is larger by 0.38 deg. The page says so.

## Validity

The years 1800 to 2050, the validity of the orbital elements. The page offers the 118 oppositions
whose window of 100 days either side lies inside it, from November 1800 to August 2050.

## Limitations

- The accuracy is that of the approximate Keplerian elements: no perturbations between planets
  beyond what the fitted rates hold.
- Stationary points are defined in ecliptic longitude. Published dates differ by definition: some
  sources give the instant in ecliptic longitude, others in right ascension, which in the cases
  checked falls up to a day and a half apart.
- An instant close to midnight can give a calendar date one day from that of a more exact model:
  for the first stationary point of 2033 the page shows 27 May, JPL Horizons 26 May 23:38.

## References

- JPL Solar System Dynamics, "Approximate Positions of the Planets", Table 1,
  https://ssd.jpl.nasa.gov/planets/approx_pos.html, opened 2026-12-04.
- JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api (DE441, mar099), opened
  2026-12-04. Settings: `COMMAND` of the body, `CENTER='500@399'`, `EPHEM_TYPE=VECTORS`,
  `VEC_TABLE=1`, `VEC_CORR='NONE'`, `REF_PLANE=ECLIPTIC`, `REF_SYSTEM=ICRF`,
  `OUT_UNITS='KM-S'`, `TIME_TYPE=TDB`. Steps of 1 day for the events, found by 6-point
  interpolation of the longitudes; steps of 10 days for the accuracy of directions from
  1800-01-02 to 2050-12-31 (9168 samples).
- IMCCE, table of oppositions of Mars, https://promenade.imcce.fr/en/pages6/887.html, opened
  2026-12-04. The page does not state its time scale.
- SEDS, dates of the stationary points, https://spider.seds.org/spider/Mars/mars2018.html,
  mars2020.html and mars2027.html, opened 2026-12-04.

## Validation

### Accuracy of the direction of Mars, 1800 to 2050, against JPL Horizons

| Quantity | Largest difference | Root mean square |
|---|---|---|
| Ecliptic longitude | 0.062 deg | 0.0095 deg |
| Ecliptic latitude | 0.008 deg | |
| Distance | 82750 km | |

### Further planets

The elements of Mercury, Venus, Jupiter and Saturn come from the same Table 1 (opened
2026-12-04). SIM-010 draws Jupiter and Saturn; Mercury and Venus are never inside the field of
the sky view, and their rows are kept for later pages. Same comparison, 1800 to 2050:

| Planet | Largest difference in longitude | Root mean square | Largest difference in latitude |
|---|---|---|---|
| Mercury | 0.014 deg | 0.003 deg | 0.004 deg |
| Venus | 0.031 deg | 0.004 deg | 0.007 deg |
| Jupiter | 0.176 deg | 0.059 deg | 0.004 deg |
| Saturn | 0.230 deg | 0.100 deg | 0.010 deg |

Reference directions of the tests: Horizons targets 199, 299, 599 (jup365_merged) and 699
(sat441l), 00:00 TDB on 1850-03-01, 2003-02-27, 2027-03-03 and 2047-02-26; tolerances in
longitude 0.03, 0.05, 0.25 and 0.35 deg, in latitude 0.01, 0.01, 0.02 and 0.02 deg. Their reason:
the nominal errors that Table 1 states for 1800 to 2050, in longitude, latitude and distance, are
15, 1 arcsec and 1000 km for Mercury; 20, 1 arcsec and 4000 km for Venus; 400, 10 arcsec and
600 000 km for Jupiter; 600, 25 arcsec and 1 500 000 km for Saturn. Seen from the Earth, each
tolerance lies above the largest difference measured above.

### How the figures of accuracy were obtained

The figures above and in the table of the further planets, which the accuracy sentence of the
page rounds up, come from one comparison run on 2026-12-04 outside the repository: neither its
data nor its script is tracked, and no test reproduces it (see the backlog). For each of the
bodies 499, 199, 299, 599 and 699 the geometric vectors from the geocentre were taken from JPL
Horizons with the settings under References, every 10 days from 1800-01-02 to 2050-12-31 (9168
instants). At each instant the longitude and latitude of the Horizons vector and of the model's
direction from the Earth were formed, and the largest difference and the root mean square of the
differences were taken; for Mars also the largest difference in distance.

### Oppositions (TDB)

| Horizons | Model minus Horizons (d) | IMCCE |
|---|---|---|
| 2003-08-28 17:52 | +0.001 | |
| 2018-07-27 05:06 | +0.006 | 05:12 |
| 2022-12-08 05:35 | -0.002 | 05:41 |
| 2027-02-19 15:44 | 0.000 | 15:50 |
| 2029-03-25 07:42 | -0.013 | 07:48 |
| 2035-09-15 19:32 | +0.030 | |

### Stationary points in ecliptic longitude (Horizons)

| Year | First | Second | Length (d) | Arc (deg) |
|---|---|---|---|---|
| 2018 | 06-26 20:54 | 08-27 14:03 | 61.715 | 10.611 |
| 2020 | 09-09 22:15 | 11-14 00:35 | 65.097 | 12.910 |
| 2027 | 01-10 12:48 | 04-01 14:05 | 81.054 | 19.505 |
| 2033 | 05-26 23:38 | 08-01 14:23 | 66.615 | 12.716 |

Over ten apparitions from 2003 to 2035 the model differs by at most 0.09 d in an instant and
0.009 deg in the arc.

### Cross-check with published dates

In right ascension, from the same Horizons vectors: 2018-06-28 13:23 and 08-28 10:01;
2020-09-09 17:39 and 11-15 19:30; 2027-01-11 15:56 and 04-02 17:19. SEDS gives 28 June and
28 August 2018 (the right ascension dates), 10 January and 1 April 2027 (the ecliptic longitude
dates), and 10 September and 16 November 2020 (neither to the day). No published length of the
arc was found; the arcs are checked against Horizons only.

### Tolerances of the tests

The tolerances were chosen after measuring the errors. Each is tied to the stated accuracy of the
source table of orbital elements, or to the measured error that follows from it: directions of
Mars 0.03 deg in longitude and 0.01 deg in latitude at the reference instants, distance
100000 km; oppositions 0.1 d; stationary points and length 0.2 d; arc 0.02 deg.

## Slovak terminology

`zastávka` for a stationary point, `priamy pohyb` and `spätný pohyb` for direct and retrograde
motion, `opozícia`, `ekliptikálna dĺžka` and `šírka`.
