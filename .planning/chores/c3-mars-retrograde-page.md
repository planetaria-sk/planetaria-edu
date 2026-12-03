# Chore c3: A reserved page for the apparent retrograde motion of Mars

Status: Complete - 78b2a30, 2026-12-03

Contract status: APPROVED 2026-12-03 (owner instruction relayed by the architect)

## Scope

A tenth reserved page, built exactly like the nine of chore c2, from the same shared module and
data list.

- Directory (permanent, approved by the owner): `site/simulations/mars-retrograde-motion/`
- Title (approved): "Zdanlivý spätný pohyb Marsu"
- Description: two or three impersonal sentences, no digit, no promised date, saying that the
  simulation will show Earth and Mars orbiting the Sun on real dates and, in step with them, the
  path of Mars among the stars as seen from the Earth, including the interval in which Mars
  appears to move backwards. Drafted by the implementer and shown at the STOP.
- Position: in the reserved list and on the home page directly after "Geocentrický a
  heliocentrický model". A new unique seed.
- The policy test that fixes the simulation directories lists twelve; the list test has ten
  reserved entries; browser tests and captures cover the new page at the same viewports as the
  others.
- The description of "Geocentrický a heliocentrický model" is reworded only if it now promises
  what the new page will show; if it is changed, old and new are shown.
- `.planning/MILESTONES.md`, M2: item 2 becomes "Geocentric and heliocentric models: how each
  explains the retrograde motion of Mars", and a new item is added: "Apparent retrograde motion
  of Mars: the two orbits and the path on the sky in step, on real dates, computed from the
  existing planetary model". The split is recorded as an owner decision of 2026-12-03.
- `.planning/BACKLOG.md`: two items are added as later simulation candidates, not scheduled
  (owner, 2026-12-03):
  1. Stellar parallax: a split view. On the left the Earth, moved by the learner along its orbit
     around the Sun, with distant background stars and a nearer star joined to the Earth by a
     line of sight. On the right the view through a telescope, with the nearer star shifting
     against the background stars.
  2. The cosmic distance ladder as a set of modules or one module, form to be decided; the
     Cepheid simulation would be one rung.

Not included: any simulation code, control, panel, number or model; any change to the two
published simulations or to the other nine pages beyond list order.

## Dependencies

- Chore c2 (complete, 46609f0): the reserved pages, their data list and their tests.
- Standards: `docs/standards/visual.md`, `docs/standards/i18n.md`.

## Acceptance criteria

- [ ] The directory exists with exactly that name and serves the reserved page; all c2 page
      criteria hold for it.
- [ ] The home page lists twelve simulations, two published and ten in preparation.
- [ ] Full gate green before each commit; failing tests committed on their own first; no trailer
      and no link in any commit message.

## Test plan outline

- Unit: the directory policy test (twelve), the reserved list (ten entries, unique seeds,
  complete copy, the approved title).
- Browser: the c2 specs over ten pages and four viewports; the home page list.
- Screenshots: the new page and the home page at 1440 and 390.

## Cycle

Lighter, by owner instruction: one STOP, after the gate is green, with the description, the
screenshots of the new page and the home page at 1440 and 390, the gate result, and the search
of what would be pushed for session links. On approval: one squashed commit on
`ci/mars-retrograde-page`, pushed on the owner's permission; CI; squash merge on green; Status
line; no tag; `main` is not pushed. If a commit on `main` is denied by the permission system,
the implementer stops and gives the owner the exact command. No separate completion audit; the
architect checks the chore.

## Amendments (approved mid-chore)

STOP: APPROVED. Owner message of 2026-12-03: "Chore c3 STOP: APPROVED by the owner." The
description is approved with one change (A1); the description of "Geocentrický a heliocentrický
model" stays; the new M2 item is number 7. Permission to run
`git push origin ci/mars-retrograde-page` was granted for that branch only.

- [x] 2026-12-03 A1 The first sentence of the description reads "Simulácia ukáže, ako Zem a Mars
      obiehajú okolo Slnka podľa skutočných dátumov." The second sentence stays.

## Status
