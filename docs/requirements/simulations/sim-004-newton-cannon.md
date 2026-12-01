# SIM-004 Newtonov myšlienkový experiment (Newton's cannon)

Status: PROPOSED 2026-12-01 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `newton-cannon` · Baseline mode: `newton`

## Learning goal

An orbit is a fall that keeps missing the ground: fired fast enough sideways, a
cannonball goes around the Earth, and faster still it escapes.

## Requirements

- SIM-004.1 A prominent Earth with a mountain drawn at 20 to 25 percent of the drawn Earth
  radius, a cannon on top, and a horizontally fired projectile.
- SIM-004.2 The exaggerated drawing is separated from the physical launch altitude. The
  default altitude is near the surface. The mapping between the two is documented, and the
  trajectory visually starts at the cannon.
- SIM-004.3 Constants: mu = 398600.4418 km^3/s^2, R = 6371 km. Circular speed
  vc = sqrt(mu/r), escape speed ve = sqrt(2 mu/r). If altitude is adjustable, both are
  recalculated.
- SIM-004.4 The trajectory is physical, with varying speed along it, and ends at the
  collision with the Earth when there is one.
- SIM-004.5 Outcomes covered: suborbital (impact), circular, elliptical, parabolic,
  hyperbolic.
- SIM-004.6 Camera: the entire finite ellipse is framed, the Earth shifts left as needed,
  with padding and a stable camera. Escape trajectories get a finite viewport.
- SIM-004.7 Presets: car 130 km/h; aeroplane 900 km/h; Mach 3, about 3700 km/h (state the
  reference speed of sound); exact circular speed; 10 km/s; exact escape speed, labelled
  "K Mesiacu a ďalej" with a clarification that reaching the Moon does not require escape
  speed; optionally 12.5 km/s.
- SIM-004.8 The speed slider includes the low speeds of the first presets.
- SIM-004.9 Displayed: initial, circular and escape speeds; trajectory type; eccentricity;
  perigee, apogee and period where meaningful. No finite apogee or period is shown for
  escape trajectories.
- SIM-004.10 Assumptions stated on the page: no atmosphere, no Earth rotation.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Circular speed at the surface | about 7.91 km/s | sqrt(mu/R) |
| Escape speed at the surface | about 11.19 km/s | sqrt(2 mu/R) |
| Classification | impact / circle / ellipse / parabola / hyperbola | at speeds below, at and above vc and ve |
| Specific orbital energy | conserved along the trajectory | |
