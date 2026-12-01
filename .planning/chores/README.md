# Chore queue

One file per chore, named `c{N}-<slug>.md`, copied from `chore-template.md`. Each file is the
entire contract and embeds its kickoff prompt. Chores merge untagged. On merge the contract
receives a Status line; a contract without one is not done.

Fire order:

1. `c1-foundation.md` - tooling, gate, CI and the shared core (clock, seeded generator,
   number formatter, localisation loader, interface kit, star field). PROPOSED. Requires
   ADR-0002 Accepted. Everything else waits for it.
