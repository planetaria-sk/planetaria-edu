# SIM-007 Cefeidy a vzdialenosť (Cepheids and distance)

Status: PROPOSED 2026-12-01 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `cepheid-variables` · Baseline mode: `cepheid`

## Learning goal

A faint star may be dim or simply far away. Cepheids resolve this: their pulsation period
reveals their true luminosity, so comparing it with how bright they appear gives their
distance. This is how the scale of the universe was first measured.

## Requirements

- SIM-007.1 Playback works (it is broken in the baseline).
- SIM-007.2 Split view. Left: two unresolved stars at fixed positions with a fixed
  graphical size (point spread function); only their brightness varies. Right: an observer
  and two independently movable stars with distance sliders (pc and kpc, logarithmic if
  useful).
- SIM-007.3 Independent periods of about 2 to 60 days on one common clock, with plausible
  pulsation light curves. No per-star brightness normalisation.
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
- SIM-007.9 The page explains why faintness alone is not enough, and how the distance
  ladder of Leavitt and Hubble works.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Flux ratio at double distance, equal period | 1/4 | inverse-square law |
| Magnitude difference at tenfold distance | 5 mag | distance modulus |
| Distance ratio from flux ratio | sqrt(FA/FB) | equal-period idealisation |
| Absolute magnitude for a given period | value from the cited calibration | coefficients and source recorded in the contract |
