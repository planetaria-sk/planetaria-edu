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
- SIM-002.3 Idealised model: circular, coplanar planetary orbits. Transfer time about
  259 days, departure phase angle about 44 degrees, launch windows about every 26 months.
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

## Owner direction, 2026-12-02 (to be turned into numbered requirements in the epic)

- The simulation runs on the same calendar-date orbit model as SIM-001.
- A launch is possible only inside a suitable launch window. The page shows the time
  remaining to the next window.
- Pressing launch outside a window runs time forward, visibly, until the window opens, and
  the ship departs only then.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Transfer time | about 259 days | half the period of the transfer ellipse |
| Phase angle at departure | about 44 degrees | Mars ahead of Earth |
| Synodic period | about 780 days (about 26 months) | |
| Arrival | ship position equals Mars position at transfer time | within stated tolerance |
