# SIM-007 Cefeidy a vzdialenosť (Cepheids and distance)

Status: PROPOSED 2026-12-04 (revision 2) - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `cepheids-and-distance` (address approved by the owner 2026-12-03) · Baseline mode: `cepheid`

Kind of content: Scientific simulation. Brightness, magnitudes and distances are computed
from a published period-luminosity relation. The two stars are model stars, not named
objects, and the shape of their light curve is a stated simplification.

## Learning goal

A faint star may be dim or simply far away. Cepheids resolve this: their pulsation period
reveals their true luminosity, so comparing it with how bright they appear gives their
distance. This is how the scale of the universe was first measured.

## Requirements

- SIM-007.1 Playback works (it is broken in the baseline).
- SIM-007.2 Split view. Left: the sky as observed, two unresolved stars at fixed positions
  with a fixed graphical size (point spread function); only their brightness varies.
  Right: an observer and two independently movable stars with distance sliders (pc and
  kpc, logarithmic if useful).
- SIM-007.3 Independent periods of about 2 to 60 days on one common clock. The light
  curves are smooth and have the real asymmetric shape of a classical Cepheid, a fast
  rise and a slower decline, taken from a published description of that shape (for
  example its Fourier coefficients), with the source cited. The page says that one shape
  is used for all periods if that is the case. No per-star brightness normalisation.
- SIM-007.4 A published classical Cepheid period-luminosity calibration of the form
  M = a log10(P) + b. The page documents the band, the coefficients, the scatter, the
  population and metallicity, and that extinction is neglected.
- SIM-007.5 Relations used: F = L / (4 pi d^2); m - M = 5 log10(d / 10 pc); and for the
  equal-period idealisation dB/dA = sqrt(FA/FB) = 10^((mB - mA)/5).
- SIM-007.6 Changing the period changes intrinsic luminosity and pulsation rate. Changing
  the distance changes apparent flux, never the graphical size.
- SIM-007.7 A stable table for stars A and B: distance, period, absolute and apparent
  magnitude, relative intrinsic and observed brightness, and the ratios. Mean and
  instantaneous values are distinguished.
- SIM-007.8 Presets: equal period and distance; double distance; tenfold distance;
  different periods at the same distance; different periods with equal mean apparent flux
  (computed, not hand-set).
- SIM-007.9 The page explains why faintness alone is not enough, and how the relation
  found by Henrietta Leavitt and used by Edwin Hubble measures distances. Historical
  statements carry sources.
- SIM-007.10 The mapping from flux to drawn brightness is one stated function for both
  stars and for all settings. It is monotonic, and the page says that the screen cannot
  show the true range.
- SIM-007.11 The two light curves are also drawn as a chart against time on one common
  axis, in step with the stars.
- SIM-007.12 Playback controls, a stated time scale, the label switch (PL-4.6), and a
  stepped mode for reduced motion.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Flux ratio at double distance, equal period | 1/4 | inverse-square law |
| Magnitude difference at tenfold distance | 5 mag | distance modulus |
| Distance ratio from flux ratio | sqrt(FA/FB) | equal-period idealisation |
| Absolute magnitude for a given period | value from the cited calibration | coefficients and source recorded in the contract |
| Distance of one well-measured Cepheid recovered from its period and mean magnitude | published distance | star, source and tolerance recorded in the contract; extinction stated |

## Later mode (not part of this requirement)

Plotting period against brightness for a set of stars at one common distance, as Leavitt
did, is planned as a mode of this page (milestone M2). It gets its own requirement.
