# Requirements

The source of truth for what the platform and each simulation must do. Files here are
protected: no session modifies them without the owner's explicit instruction. Where an
accepted ADR and a requirement conflict, the ADR wins.

- `platform.md` - platform-wide requirements.
- `simulations/sim-nnn-<slug>.md` - one file per simulation, SIM-001 to SIM-007.

A file marked PROPOSED is not yet binding; it becomes so when the owner approves it and the
status line cites the date.
