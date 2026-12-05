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
- velocity: radial `sqrt(mu / p) (k - 1) sin theta`, transverse `sqrt(mu / p) (1 + (k - 1) cos theta)`;
- for comparison, the same shot over a flat Earth with the gravity `g = mu / R^2` of its surface
  everywhere: time `sqrt(2 h / g)` from the height `h`, whatever the speed, and distance `v` times
  that time. Over the round Earth the distance of a fall is measured along the ground, `R theta`.

A speed within 1e-9 (in `k`) of the circular or escape speed counts as that speed.

## Constants

| Quantity | Value | Source |
|---|---|---|
| `mu` of the Earth alone | 398600.435507 km^3/s^2 | JPL astrodynamic parameters (DE440) |
| `R`, volumetric mean radius | 6371.000 km | NASA Earth Fact Sheet |
| speed of sound at sea level | 340.29 m/s | U.S. Standard Atmosphere, 1976, Table III, p. 100 |

## Decisions of this page

- **Launch altitude 2 km** (`r0` = 6373 km; owner, 2026-12-05, in place of 10 km): the height of a
  high mountain and small against the radius of the Earth. Circular speed 7.909 km/s, escape speed
  11.184 km/s, circular period 84.4 min.
- **Speed of sound 340.29 m/s**, the standard atmosphere at sea level. Mach 3 is 3675 km/h and
  Mach 10 is 12250 km/h. The cannon stands at 2 km, where the speed of sound in air would be lower;
  the presets use one stated reference value, as the requirement asks, and the model has no air.
- **Time scales:** 1 s = 5 s for the four shots that land (4 to 4.5 s on screen), 1 s = 10 min for
  the circle, the ellipse and both open paths. The page states the scale beside the playback controls.
- **A run** ends at the impact, after one revolution, or on an open path at 115 degrees from the
  cannon; a hyperbola ends sooner, where it is as far from the centre as the parabola at 115
  degrees (about 97 degrees at 13 km/s, after 38 min).
- **Two sentences about the falls**, from the model: for the car, that a ball dropped from 2 km
  would fall 20.2 s; for Mach 10, that the real flight takes 22.4 s and not the 20.2 s of a flat
  Earth, because the ground curves away under the ball.

## Drawing

Heights are not to scale. In drawn radii of the Earth, a distance `r` from the centre is drawn at
`1 + 0.22 (r - R) / 2 km` below the launch altitude and at `1.22 r / r0` from it outwards. Angles at
the centre are the model's. The mountain (top of the cannon at 0.22 of the drawn radius) is about
700 times higher than the altitude it stands for. Above the launch altitude one factor holds for
all heights, so circles, ellipses and parabolas keep their shape; the Earth is drawn about 1.22
times smaller against them than it is.

The close-up shows the shots that land in the flat plane that touches the ground under the cannon:
`x = r sin theta` along, `y = r cos theta - R` up. It has two scales. Distances have a scale bar of
5 km, or 10 km where 5 km would be shorter than 40 px. Heights have a scale of their own: they are
stretched against distances by a factor of the series 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 15 and on, the
largest that fits, written in the close-up; the height of the mountain is marked "2 km" on that
scale. The ground is the true circle drawn at these two scales, so that it falls away by 454 m at
76 km, where the shot at Mach 10 lands. The close-up reaches at least 20 km, and as far as the
farthest fall needs. Its mountain is an illustration; only its height means something.

For the shot at Mach 10, once it has landed, a faint line marks the ground of a flat Earth, level
with the foot of the mountain, and a cross the point where the shot would land on it, with both
distances: 76.1 km on the round Earth, 68.7 km on the flat one.

The close-up is there whenever a shot that lands is on the stage: at the scale of the Earth none of
them gets 10 px along the ground.

The camera frames the Earth, the mountain, every whole path on the stage and the first stretch of an
open path beyond its run (8 degrees of a parabola, 4 of a hyperbola, which recedes faster); the
dotted continuation goes on to 20 degrees beyond the run. It depends on the shots and the size of
the stage, never on time.

## Assumptions

A spherical Earth of radius `R`, its mass alone, no atmosphere, no rotation, no Moon, no Sun. The
ball is a point of negligible mass fired exactly horizontally.

## Validity

Any positive speed from any height above the surface. The page offers eight speeds; one of them,
13 km/s, is above the escape speed and gives a hyperbola of eccentricity 1.702.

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
| period of the circle at 2 km | `2 pi sqrt(R / g) (r0 / R)^1.5` with `g` = 9.820 m/s^2 (Earth Fact Sheet) | 0.1 %: `g` has four figures |
| period of the circle, carried to the surface | about 84.3 min (requirement) | 0.1 %: three figures; 84.35 min at the surface, 84.39 at 2 km |
| apogee and period at 10 km/s | vis-viva, worked in the test | 1e-12: the same arithmetic |
| classification below, at and above `v_c` and `v_e` | requirement | exact names; a speed within 1e-9 of either counts as it |
| impact point and time | fourth-order Runge-Kutta integration in the test | 1 mm |
| position and velocity along all kinds of path | the same integration | 0.5 m, 1 mm/s |
| fall of the slow shots | flat-ground fall under `g - v^2 / r` | 0.2 % in time, 0.3 % in range: gravity changes over the 2 km |
| fall over a flat Earth from 2 km | 20.18 s (architect, mu = 398600.4418 km^3/s^2, 2026-12-05) | 0.005 s: half of the last digit; measured 20.182 s |
| distances of a car and an aeroplane | 0.67 km, 5.05 km (the same) | 0.005 km; measured 0.673 and 5.049 km round, 0.673 and 5.046 km flat |
| distances at Mach 3 | 20.60 km flat, 20.78 km round (the same) | 0.005 km; measured 20.603 and 20.781 km |
| distances and time at Mach 10 | 68.68 km flat, 76.09 km round in 22.36 s (the same) | 0.005 km and s; measured 68.678 km, 76.094 km, 22.364 s |
| energy and angular momentum | constant along every path | 1e-9: double precision |
| apogee at the Moon below escape speed | 384400 km (Moon Fact Sheet) | inequality |

## Slovak terminology

- perigee, apogee: perigeum, apogeum
- eccentricity: excentricita
- circular speed, escape speed: kruhová rýchlosť, úniková rýchlosť
- period: obežná doba
- flat Earth, round Earth: plochá Zem, guľatá Zem
