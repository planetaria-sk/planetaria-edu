# SIM-001 Komunikácia Zem - Mars (Earth-Mars communication)

Status: Accepted 2026-12-02 - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `earth-mars-communication` · Baseline mode: `signal`

## Learning goal

Light is fast but not instant: a radio message between Earth and Mars takes minutes, the
delay changes as both planets move, and near solar conjunction communication is disrupted.

## Requirements

- SIM-001.1 Both planets orbit continuously in the overview, with correct relative periods.
- SIM-001.2 A signal can be sent from Earth and a reply returned from Mars.
- SIM-001.3 Signal speed uses c = 299792.458 km/s.
- SIM-001.4 Displayed: actual distance, one-way delay and round-trip delay. Never the
  playback duration.
- SIM-001.5 Fixed playback scaling for a travelling signal: the longest one-way trip plays
  in about 2 s and shorter paths are proportionally shorter (about 0.275 s for 55 million
  km against 2 s for 400 million km). The signal moves at constant speed on screen.
- SIM-001.6 One shared physical time drives planets and signal alike. The page has two
  stated time scales: an orbital scale for the overview (days per second) and a signal
  scale while a signal travels (minutes per second, fixed by SIM-001.5). The scale in use
  is always shown, and the switch between them is never silent.
- SIM-001.7 Presets for nearest and farthest configuration; scrub; reset.
- SIM-001.8 Solar conjunction: obstruction is computed with the physical solar radius, not
  the enlarged drawn Sun. Radio disruption near conjunction is indicated.
- SIM-001.9 The visual concept of the baseline is preserved.
- SIM-001.10 Suitable for deterministic video rendering: available both as the
  interactive page and as standalone footage for video producers.
- SIM-001.11 Both planets keep moving while a signal travels, by exactly the amount the
  shared physical time implies (at the signal scale this is too small to see, and the page
  says so). The signal is aimed at where the receiver will be when it arrives. A signal is
  never drawn passing through the Sun while the Sun's effects are switched on (SIM-001.13).
- SIM-001.12 The simulation time is a calendar date, shown on the page. The starting date
  is fixed, never taken from the device clock.

- SIM-001.13 A switch lets the learner ignore the Sun's effect on the link (owner,
  2026-12-02). On by default: blocking and disruption apply. Switched off: a signal can be
  sent at any time along the straight path, and the page states that this is an idealised
  case. Reset returns the switch to on.
- SIM-001.14 The learner can change the orbital time scale in fixed steps; the scale in force is
  always shown; the signal scale is not affected; reset restores the default (owner,
  2026-12-02).

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| One-way delay at 55 million km | about 183 s | distance / c |
| One-way delay at 400 million km | about 1334 s (22.2 min) | distance / c |
| Playback ratio | 55/400 of the longest playback | SIM-001.5 |

## Resolved points

- Orbit model (resolved 2026-12-02, in the epic contract): elliptical Keplerian orbits from
  published mean orbital elements, not circular orbits and not an ephemeris file. Circular
  orbits would give only about 4.4 to 21 minutes one way; the elliptical model reaches the
  real extremes of about 3 and about 22 minutes.
