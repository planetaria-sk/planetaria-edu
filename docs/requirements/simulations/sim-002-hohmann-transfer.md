# SIM-002 Hohmannov transfer (Hohmann transfer)

Status: PROPOSED 2026-12-01 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `hohmann-transfer` · Baseline mode: `transfer`

## Learning goal

A spacecraft does not fly straight to Mars: it coasts along an ellipse while both planets
keep moving, so departure must be timed to where Mars will be on arrival.

## Requirements

- SIM-002.1 Earth, Mars and the ship all move throughout.
- SIM-002.2 The ship follows an elliptical transfer orbit with Keplerian (varying) speed
  and arrives at Mars.
- SIM-002.3 Planets move on the same calendar-date orbit model as SIM-001 (real elliptical
  orbits). The transfer is the two-body orbit around the Sun that leaves Earth on the
  departure date and meets Mars on the arrival date. The idealised Hohmann values for
  circular orbits in one plane (about 259 days, phase angle about 44 degrees, windows about
  every 26 months) are shown as the textbook reference, next to the values of the transfer
  actually flown.
- SIM-002.4 The stale dotted Earth-Mars direct line of the baseline is removed once the
  journey starts. An optional line showing the CURRENT direction must update continuously
  and be visually distinct.
- SIM-002.5 Reset restores the initial overlay.
- SIM-002.6 Live readouts: Earth-ship distance, one-way and round-trip communication
  delay, elapsed and total duration, phase angle.
- SIM-002.7 The Earth-ship line updates and indicates when the Sun obstructs it.
- SIM-002.8 The good look of the baseline is preserved.
- SIM-002.9 Suitable for deterministic video rendering: available both as the
  interactive page and as standalone footage for video producers.
- SIM-002.10 Optional: a graph of the communication delay over the whole journey. The
  delay at arrival is not the maximum possible; it depends on the configuration.
- SIM-002.11 The page states that this is an idealised transfer and that real crewed
  flights may use faster, more energy-intensive trajectories.

## Launch windows (owner direction, 2026-12-02)

- SIM-002.12 A launch is possible only inside a launch window. A window is a span of
  departure dates on which a low-energy transfer to Mars exists; how "low-energy" is
  measured and where the limit lies is defined in the model page and stated on the page in
  plain words.
- SIM-002.13 The page shows the time remaining to the next window, and during a window the
  time until it closes.
- SIM-002.14 Pressing launch outside a window runs time forward, visibly and at a stated
  time scale, until the window opens; the ship departs only then.
- SIM-002.15 The simulation time is a calendar date, shown on the page. The starting date
  is fixed, never taken from the device clock.
- SIM-002.16 The learner can change the orbital time scale in fixed steps, as in SIM-001.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Transfer time | about 259 days | half the period of the transfer ellipse |
| Phase angle at departure | about 44 degrees | Mars ahead of Earth |
| Synodic period | about 780 days (about 26 months) | |
| Arrival | ship position equals Mars position at transfer time | within stated tolerance |
| Launch windows | fall on the launch periods of real Mars missions | published launch and arrival dates |
| Circular, coplanar limit | reproduces the three idealised values above | analytic |
