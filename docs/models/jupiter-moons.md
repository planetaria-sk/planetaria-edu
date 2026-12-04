# Jupiter's four large moons

Code: `site/lib/physics/jupiter-moons.js`, `site/lib/physics/planets-long-range.js`,
`site/lib/core/jupiter-state.js`. Used by SIM-011.

## Equations

- Planets: `E` and `J` are the heliocentric positions of the Earth (Earth-Moon barycentre) and
  of Jupiter. From 1800 to 2050 they come from `planets.js` (JPL Table 1). For 1610 they come
  from the long-range elements (JPL Table 2a, with the additional terms of Table 2b for
  Jupiter), added beside it without changing it.
- Light time: `tau = |J(t - tau) - E(t)| / c`, found by iteration. Jupiter and the moons are
  taken at `t - tau`, the Earth at `t`.
- Jupiter's pole `p`: right ascension and declination of the IAU, linear in time.
- A moon with the pole `m` of its own equator: `n = z x m / |z x m|` (the ascending node of that
  equator on the equator of the ICRF), and the direction from Jupiter to the moon
  `n cos L + (m x n) sin L`, with `L = L0 + rate * d`, `d` in days from J2000.0. Its distance
  from Jupiter is the orbit radius.
- Axes of the view: with `s` the unit vector from the Earth to Jupiter (equatorial, obliquity
  23.43928 deg), `north = p - (p.s) s` normalised, `east = north x s`, `towards = -s`. The three
  offsets are the projections of the moon's place on these, in equatorial radii of Jupiter.
- Hidden: a moon is not seen apart from Jupiter when `east^2 + (north Re / Rp)^2 < 1`; in front
  of the planet if `towards > 0`, behind it otherwise.
- View from above: seen from the north of Jupiter's equator with the Earth downward; the
  coordinates are `east` and the projection on the direction to the Earth taken in the equator.
  East is then to the left, as in the telescope view, and the moons go round anticlockwise. The
  view has a scale of its own, and so has a row of the notebook; both are smaller than that of
  the telescope view. Within each view the offsets and the disc are to one scale.

## Data

| Moon | Orbit radius, km | Rate, deg/day | Period, d | L0 at J2000.0, deg | Pole RA, Dec at J2000, deg |
|---|---|---|---|---|---|
| Io | 421 800 | 203.4889538 | 1.769138 | 19.95 | 268.05, 64.50 |
| Europa | 671 100 | 101.3747235 | 3.551181 | 214.50 | 268.08, 64.51 |
| Ganymede | 1 070 400 | 50.3176081 | 7.154553 | 221.64 | 268.20, 64.57 |
| Callisto | 1 882 700 | 21.5710715 | 16.689018 | 80.35 | 268.72, 64.83 |

- Radii of the orbits: JPL, "Planetary Satellite Mean Elements". The NASA fact sheet gives the
  same values and the periods 1.769138, 3.551181, 7.154553 and 16.689017 d.
- Rates and poles: rotation of the moons, IAU Working Group on Cartographic Coordinates and
  Rotational Elements, in the NAIF kernel `pck00011.tpc`. A moon that keeps one face to Jupiter
  turns once in one revolution. The periodic terms of the report are left out.
- Pole of Jupiter: 268.056595 - 0.006499 T, 64.495303 + 0.002413 T (deg, `T` in Julian
  centuries), same kernel. Radii of Jupiter 71 492 km (equator) and 66 854 km (pole).
- `L0`: **derived here from an ephemeris.** The prime meridians of the report do not point
  exactly along the mean places of the moons. `L0` is therefore the mean difference between the
  longitude of the moon in JPL Horizons and `rate * d`, over 2000-02-01 to 2001-02-01 (vectors
  from the centre of Jupiter every 5 hours, 1757 samples, JUP365). The differences from the
  prime meridians at J2000 are -0.44, -1.53, -2.42 and +0.84 deg. No other value is fitted. The
  20 dates of the tests lie outside the year used here; the 37-day sample includes some inside
  it.

## Assumptions

- The orbits are circles in the planes of the moons' own equators, followed at a constant rate.
  The eccentricities (0.004, 0.009, 0.001, 0.007), the pull of the moons on one another and
  the periodic terms of the orientation are left out.
- The Earth-Moon barycentre stands for the centre of the Earth; the observer is at the centre.
- Perspective across the Jupiter system is left out: it changes an offset by less than 0.5 %.
- Time on the page is UT; the model takes it as its own dynamical time. The difference, about
  two minutes or less on the dates offered (NASA: 120 s for the year 1600, an estimate of
  93 s for 2050), moves Io by less than 0.04 radius.
- Dates are in the Gregorian calendar, for 1610 too. Galileo's dates are Gregorian: with them
  the computed sides agree with his descriptions.
- Shadows and eclipses are not computed: a moon behind Jupiter's shadow is drawn as if lit.
  The brightness of the moons, the field of a telescope and daylight are not modelled, nor
  whether Jupiter is above the horizon.

## Validity

The year 1610, and from 2 January 1800 (the light time reaches back from the first day) to the
end of 2050. The page offers 7 to 15 January 1610 and 2000 to
2050.

## Limitations

- Offsets are good to about half a radius of Jupiter. Where two moons stand closer together
  than that, their order may differ from an exact ephemeris; where a moon is within that of the
  middle of the planet, its side may; close to the limb, whether it is hidden may.
- Outside the samples below the accuracy has not been measured.
- The travel time of light is included (33 to 54 minutes).

## References

- JPL Solar System Dynamics, "Approximate Positions of the Planets", Tables 1, 2a and 2b,
  https://ssd.jpl.nasa.gov/planets/approx_pos.html, opened 2026-12-04.
- JPL, "Planetary Satellite Mean Elements", https://ssd.jpl.nasa.gov/sats/elem/, opened
  2026-12-04.
- NAIF, https://naif.jpl.nasa.gov/pub/naif/generic_kernels/pck/pck00011.tpc, opened 2026-12-04.
- NASA NSSDC fact sheets,
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/joviansatfact.html and
  https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html, opened 2026-12-04.
- NASA, "Historical Values of Delta T", https://eclipse.gsfc.nasa.gov/SEhelp/deltat2004.html,
  opened 2026-12-04.
- JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api, opened 2026-12-04. Moons as seen
  from the Earth: `EPHEM_TYPE=OBSERVER`, `CENTER='500@399'`, `TIME_TYPE=UT`, `CAL_TYPE=MIXED`,
  `QUANTITIES='6,12,13,17,20'`, source JUP365. Vectors: `EPHEM_TYPE=VECTORS`,
  `CENTER='500@599'`, `REF_PLANE=FRAME` for the moons; `CENTER='500@10'`,
  `REF_PLANE=ECLIPTIC`, `TIME_TYPE=TDB` for the planets.

## Validation

### Offsets against JPL Horizons, at 17:00 UT

The offsets of the ephemeris are taken along Jupiter's equator and axis from its `X`, `Y`,
angular diameter and position angle of the pole. Largest difference, in radii of Jupiter, east
(root mean square in brackets) and north:

| Sample | Io | Europa | Ganymede | Callisto |
|---|---|---|---|---|
| 20 dates of the tests, east | 0.06 (0.03) | 0.19 (0.08) | 0.08 (0.03) | 0.35 (0.17) |
| daily, 1610-01-07 to 1610-03-03 (56), east | 0.07 (0.04) | 0.13 (0.06) | 0.06 (0.03) | 0.18 (0.09) |
| every 37 d, 2000 to 2050 (504), east | 0.09 (0.03) | 0.22 (0.10) | 0.10 (0.04) | 0.44 (0.22) |
| every 37 d, 2000 to 2050, north | 0.01 | 0.09 | 0.07 | 0.13 |

Tolerance of the tests: 0.5 radius, chosen after measuring, because of the circles: the
eccentricity of Callisto alone moves it by up to 0.37 radius.

In the wider samples the side of a moon differs from the ephemeris on 5 of 2240 moon dates,
always with the moon within 0.25 radius of the middle of the planet, and the order of two
moons on 5 of 560 dates.

### Galileo's nights, 7 to 15 January 1610

On 7, 8, 9, 10, 11, 12, 13 and 15 January at 17:00 UT every moon is on the side of Jupiter the
ephemeris gives, and Jupiter and the moons stand in the same order. The largest difference of an
offset on these nights is 0.13 radius.

### Other checks

- Periods and largest offsets: the NASA fact sheet.
- Transits and occultation: the visibility codes of Horizons at 17:00 UT (Io 2012-03-10 and
  Europa 2005-07-15 in transit, Ganymede 2026-01-10 occulted).
- The Earth and Jupiter in 1610: within the nominal errors of Table 2a (600 arcsec in Jupiter's
  heliocentric longitude, 40 arcsec in the Earth's), three dates. Distance of Jupiter within
  0.006 au on all samples.

## Galileo's record

Galilei, "Sidereus nuncius", Venice, Thomas Baglionus, 1610; the copy of the Smithsonian
Libraries, https://library.si.edu/digital-library/book/sidereusnuncius00gali (CC0), opened
2026-12-04, read in its text recognition,
https://archive.org/download/Sidereusnuncius00Gali/Sidereusnuncius00Gali_djvu.txt. The nights
of January 1610 as he describes them (summarised from the Latin):

| Night | What he writes |
|---|---|
| 7 | in the first hour of the following night, three small stars: two to the east, one to the west |
| 8 | three, all to the west, closer together than the night before, at equal intervals |
| 9 | the sky was covered with clouds |
| 10 | only two, both to the east; the third, he supposed, hidden behind Jupiter |
| 11 | two, both to the east; he concludes that three stars wander round Jupiter as Venus and Mercury round the Sun |
| 12 | two at first, one on each side; in the third hour a third, to the east, almost touching Jupiter |
| 13 | four for the first time: three to the west, one to the east |
| 14 | cloudy |
| 15 | in the third hour four, all to the west; in the seventh hour only three |

The page links to the copy and embeds nothing from it. The pictures of the page are computed.

## Slovak terminology

| English | Slovak on the page |
|---|---|
| radius of Jupiter | polomer Jupitera; offsets are given "v polomeroch Jupitera" |
| transit, occultation | pred Jupiterom, za Jupiterom |
| east, west | východ, západ |
| view from above | pohľad zhora |
| notebook of nights | zápisník nocí |
