# SIM-001 Komunikácia Zem - Mars (Earth-Mars communication)

Status: PROPOSED 2026-12-01 - pending owner approval.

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
- SIM-001.5 Fixed playback scaling: the longest one-way trip plays in about 2 s and
  shorter paths are proportionally shorter (about 0.275 s for 55 million km against 2 s
  for 400 million km).
- SIM-001.6 During the signal demonstration, either one shared physical time is used, or
  orbital and signal time scales are clearly separated, so that the receiving planet does
  not move unrealistically while the signal travels.
- SIM-001.7 Presets for nearest and farthest configuration; scrub; reset.
- SIM-001.8 Solar conjunction: obstruction is computed with the physical solar radius, not
  the enlarged drawn Sun. Radio disruption near conjunction is indicated.
- SIM-001.9 The visual concept of the baseline is preserved.
- SIM-001.10 Suitable for deterministic video rendering: available both as the
  interactive page and as standalone footage for video producers.
- SIM-001.11 Both planets keep moving while a signal travels. A signal is never drawn
  passing through the Sun.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| One-way delay at 55 million km | about 183 s | distance / c |
| One-way delay at 400 million km | about 1334 s (22.2 min) | distance / c |
| Playback ratio | 55/400 of the longest playback | SIM-001.5 |

## Open points

- Orbit model: circular orbits give only about 4.4 to 21 minutes one way. The orbits must
  be elliptical, or taken from ephemerides, so that the extremes of about 3 and about 22
  minutes (about 55 and about 400 million km) are reached. Which of the two is decided in
  the epic contract.
