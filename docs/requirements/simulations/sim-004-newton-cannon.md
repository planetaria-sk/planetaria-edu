# SIM-004 Newtonova hora (Newton's cannon)

Status: Accepted 2026-12-04 (revision 3) - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `newton-cannon` (address approved by the owner 2026-12-03) · Baseline mode: `newton`

Kind of content: Scientific simulation. Every trajectory and every displayed value is
computed from the two-body model. The mountain and the cannon are an illustration.

## Learning goal

An orbit is a fall that keeps missing the ground: fired fast enough sideways, a
cannonball goes around the Earth, and faster still it escapes.

## Requirements

- SIM-004.1 A prominent Earth with a mountain drawn at 20 to 25 percent of the drawn Earth
  radius, a cannon on top, and a horizontally fired projectile.
- SIM-004.2 The exaggerated drawing is separated from the physical launch altitude. The
  default altitude is near the surface. The mapping between the two is documented, the
  page says near the picture that the mountain is not to scale, and the trajectory
  visually starts at the cannon.
- SIM-004.3 The gravitational parameter and the radius of the Earth come from the shared
  constants module, each with its source. Circular speed vc = sqrt(mu/r), escape speed
  ve = sqrt(2 mu/r). The launch altitude is fixed at 2 km above the surface and stated on
  the page.
- SIM-004.4 The trajectory is physical, with varying speed along it, and ends at the
  collision with the Earth when there is one.
- SIM-004.5 Outcomes covered: suborbital (impact), circular, elliptical, parabolic,
  hyperbolic.
- SIM-004.6 Camera: the entire finite ellipse is framed, the Earth shifts as needed, with
  padding and a stable camera. Escape trajectories get a finite viewport, and the page
  says that the path continues beyond it. The stage is tall: at 1024 px and wider it
  takes the full height of the module, so that every elliptical orbit that the presets
  below escape speed give is shown whole, at a size at which the Earth and
  the cannon stay readable.
- SIM-004.7 The speed is chosen by presets only; there is no speed slider. The presets, in
  this order: a car, 120 km/h; an aeroplane, 900 km/h; Mach 3 and Mach 10, both shown in
  km/h and computed from one stated reference speed of sound with its source; the
  circular speed, computed and shown in km/s (about 7.9); 10 km/s; the escape speed,
  computed and shown in km/s (about 11.2); 13 km/s, above the escape speed. Next to the
  escape preset the page clarifies that reaching the Moon does not require escape speed.
- SIM-004.8 The slow presets give a short fall near the cannon that is visible and
  readable: the stage offers a labelled close-up of the cannon and the ground beside it
  whenever the whole path is too small to see at the scale of the Earth. The close-up has
  two scales: the height of the mountain is marked "2 km" on a vertical scale of its own,
  and the horizontal scale bar reads a round 5 or 10 km. The page states beside the
  close-up that heights are stretched against distances, and by what factor. The ground is
  drawn with its real curvature at these scales. For the Mach 10 shot the landing point
  over a flat Earth is shown as a faint, labelled mark beside the real one, with both
  distances, both computed by the model, and the page says in one sentence why the real
  flight is longer.
- SIM-004.9 Displayed: initial, circular and escape speeds; trajectory type; eccentricity;
  perigee, apogee and period where meaningful. No finite apogee or period is shown for
  escape trajectories.
- SIM-004.10 Assumptions stated on the page: no atmosphere, no rotation of the Earth, a
  spherical Earth.
- SIM-004.11 Several shots can stay on the stage together for comparison, each with its
  speed, and one control clears them. Reset restores the initial state exactly.
- SIM-004.12 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.
- SIM-004.13 Layout at 1024 px and wider: the stage alone on the left; the controls and
  the panel of values in one column on the right. Below 1024 px they stack under the
  stage.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Circular speed at the surface | about 7.91 km/s | sqrt(mu/R) |
| Escape speed at the surface | about 11.19 km/s | sqrt(2 mu/R) |
| Period of a circular orbit at the surface | about 84.3 min | 2 pi sqrt(R^3/mu) |
| Classification | impact / circle / ellipse / parabola / hyperbola | at speeds below, at and above vc and ve |
| Specific orbital energy and angular momentum | conserved along the trajectory | |
| Impact point of a suborbital shot | analytic intersection of the ellipse with the surface | against numerical stepping |

## Open points

None. The launch altitude is fixed, the Moon is not shown, and the speed is chosen by
presets (owner, 2026-12-04).
