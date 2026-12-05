# Newton's cannon: a shot fired horizontally (SIM-004)

Code: `site/lib/physics/horizontal-launch.js`, `site/lib/core/cannon-state.js`,
`site/lib/render/cannon-scene.js`. Page: `site/simulations/newton-cannon/`.

## Equations

A body fired horizontally with speed `v` from the distance `r0` to the centre of the Earth, with
`mu` the gravitational parameter and `k = v^2 r0 / mu = (v / v_c)^2`:

- circular speed `v_c = sqrt(mu / r0)`, escape speed `v_e = sqrt(2 mu / r0)`;
- every such path is the conic `r(theta) = r0 k / (1 + (k - 1) cos theta)`, with `theta` the angle
  at the centre travelled from the launch point; eccentricity `|k - 1|`, semi-latus rectum `r0 k`,
  semi-major axis `r0 / (2 - k)`;
- for `k < 1` the launch point is the apogee and the perigee is `r0 k / (2 - k)`; for `k > 1` the
  launch point is the perigee and the apogee, if `k < 2`, is the same expression;
- the shot lands if the perigee is below the radius `R` of the Earth, at
  `sin^2(theta / 2) = k (r0 - R) / (2 R (1 - k))`;
- time along an ellipse by Kepler's equation (`kepler.js`), along the parabola by Barker's
  equation, along a hyperbola by `e sinh H - H = M`; period `2 pi sqrt(a^3 / mu)`;
- velocity: radial `sqrt(mu / p) (k - 1) sin theta`, transverse `sqrt(mu / p) (1 + (k - 1) cos theta)`.

A speed within 1e-9 (in `k`) of the circular or escape speed counts as that speed.

## Constants

| Quantity | Value | Source |
|---|---|---|
| `mu` of the Earth alone | 398600.435507 km^3/s^2 | JPL astrodynamic parameters (DE440) |
| `R`, volumetric mean radius | 6371.000 km | NASA Earth Fact Sheet |
| speed of sound at sea level | 340.29 m/s | U.S. Standard Atmosphere, 1976, Table III, p. 100 |

## Decisions of this page

- **Launch altitude 10 km** (`r0` = 6381 km): a round value, higher than any mountain and small
  against the radius of the Earth. It keeps the circular and escape speeds at "about 7.9" and
  "about 11.2" km/s (7.904 and 11.177) and the circular period at 84.5 min.
- **Speed of sound 340.29 m/s**, the standard atmosphere at sea level. Mach 1 is 1225 km/h, Mach 5
  6125 km/h. The cannon stands at 10 km, where the speed of sound in air would be lower; the
  presets use one stated reference value, as the requirement asks, and the model has no air.
- **Time scales:** 1 s = 5 s for the four shots that land (about 9 s on screen), 1 s = 10 min for
  the circle, the ellipse and both open paths. The page states the scale beside the playback controls.
- **A run** ends at the impact, after one revolution, or on an open path at 115 degrees from the
  cannon; a hyperbola ends sooner, where it is as far from the centre as the parabola at 115
  degrees (about 97 degrees at 13 km/s, after 38 min).

## Drawing

Heights are not to scale. In drawn radii of the Earth, a distance `r` from the centre is drawn at
`1 + 0.22 (r - R) / 10 km` below the launch altitude and at `1.22 r / r0` from it outwards. Angles at
the centre are the model's. The mountain (top of the cannon at 0.22 of the drawn radius) is about
140 times higher than the altitude it stands for. Above the launch altitude one factor holds for
all heights, so circles, ellipses and parabolas keep their shape; the Earth is drawn about 1.22
times smaller against them than it is.

The close-up shows the shots that land in their true shape, one scale horizontally and
vertically, over the true curve of the ground, with a scale bar. Its mountain is an illustration.
The close-up is there whenever such a shot is on the stage: at the scale of the Earth none of them
gets 10 px along the ground.

The camera frames the Earth, the mountain, every whole path on the stage and the first stretch of an
open path beyond its run (8 degrees of a parabola, 4 of a hyperbola, which recedes faster); the
dotted continuation goes on to 20 degrees beyond the run. It depends on the shots and the size of
the stage, never on time.

## Assumptions

A spherical Earth of radius `R`, its mass alone, no atmosphere, no rotation, no Moon, no Sun. The
ball is a point of negligible mass fired exactly horizontally.

## Validity

Any positive speed from any height above the surface. The page offers eight speeds; one of them,
13 km/s, is above the escape speed and gives a hyperbola of eccentricity 1.705.

## Limitations

A real shot at these speeds would be stopped by the air; a real Earth turns and is flattened.
"Reaching the Moon does not need escape speed" is stated without the gravity of the Moon: in the
two-body model an ellipse with its apogee at the mean distance of the Moon (384400 km) needs about
92 m/s less than the escape speed.

## References

All opened on 2026-12-04.

- NASA, Earth Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html
- JPL Solar System Dynamics, Astrodynamic Parameters, https://ssd.jpl.nasa.gov/astro_par.html
- U.S. Standard Atmosphere, 1976, NOAA, NASA and USAF, NASA-TM-X-74335,
  https://ntrs.nasa.gov/citations/19770009539
- NASA, Moon Fact Sheet, https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html

## Validation

Tests in `tests/unit/physics/horizontal-launch.test.js`.

| Quantity | Reference | Tolerance and reason |
|---|---|---|
| escape speed at the surface | 11.186 km/s (Earth Fact Sheet) | 0.05 %: the sheet rounds to 1 m/s |
| circular speed at the surface | 11.186 / sqrt 2 = 7.910 km/s | 0.05 %, as above |
| period of the circle at 10 km | `2 pi sqrt(R / g) (r0 / R)^1.5` with `g` = 9.820 m/s^2 (Earth Fact Sheet) | 0.1 %: `g` has four figures |
| period of the circle at 10 km | about 84.5 min (requirement) | 0.2 %: "about" |
| apogee and period at 10 km/s | vis-viva, worked in the test | 1e-12: the same arithmetic |
| classification below, at and above `v_c` and `v_e` | requirement | exact names; a speed within 1e-9 of either counts as it |
| impact point and time | fourth-order Runge-Kutta integration in the test | 1 mm |
| position and velocity along all kinds of path | the same integration | 0.5 m, 1 mm/s |
| fall of the slow shots | flat-ground fall under `g - v^2 / r` | 0.2 % in time, 0.3 % in range: gravity changes over the 10 km |
| energy and angular momentum | constant along every path | 1e-9: double precision |
| apogee at the Moon below escape speed | 384400 km (Moon Fact Sheet) | inequality |

## Slovak terminology

- perigee, apogee: perigeum, apogeum
- eccentricity: excentricita
- circular speed, escape speed: kruhová rýchlosť, úniková rýchlosť
- period: obežná doba
