# Epic E1.5: Newton's cannon (SIM-004)

Status: Complete - 464725d (v0.0.12), 2026-12-05

Milestone: M1 · Priority 5

Contract status: APPROVED 2026-12-04 by the owner, with the requirement file
`docs/requirements/simulations/sim-004-newton-cannon.md`, under the batch rules.

## Scope

A page at `site/simulations/newton-cannon/` that replaces the reserved page. The Earth with
an exaggerated mountain and a cannon; a ball fired horizontally at a speed chosen from
presets; its real two-body path: a fall, a circle, an ellipse, an escape. Several shots
stay on the stage for comparison. Kind of content: Scientific simulation; the mountain and
the cannon are an illustration.

NOT included (backlog): a speed slider; an adjustable launch altitude; the Moon; the
atmosphere; the rotation of the Earth; video files; an English locale.

## Decisions already made (owner, 2026-12-04)

- Speed by presets only, in this order: 120 km/h, 900 km/h, Mach 1, Mach 5, the circular
  speed, 10 km/s, the escape speed (SIM-004.7).
- Launch altitude fixed near the surface. Decide and record the altitude (a round value
  small against the radius of the Earth) and state it on the page.
- Layout: one picture; the stage tall, so that every ellipse the presets give is whole.

## Decide and record

- The reference speed of sound for the Mach presets: a standard sea-level value from a
  source you open; state it on the page.
- The close-up of SIM-004.8: how the short falls of the slow presets are made visible (an
  inset or a second scale), with the scale stated on the page.
- The time scale, and whether it differs between the slow falls and the orbits; any change
  of time scale is stated where it happens (scientific standard, section 3).
- Units and precision of each row of the panel.

## Model

Reuse `site/lib/physics/two-body.js` and `kepler.js` unchanged where they fit. New pure
code under `site/lib/physics/` for the path from a horizontal launch at a given radius and
speed (conic section, impact point on the sphere, classification, perigee, apogee, period),
with a model page in `docs/models/`. Energy and angular momentum conserved along every
path, proven by tests.

## Dependencies

Kepler's second law (layout and playback), the shared kit, the constants module.

## Rules

This epic is built under `.planning/epics/batch-2026-12-rules.md`. Read it before anything
else: it replaces the blueprint STOP and the screenshot STOP by decisions written here,
sets the checks, the layout and the label rule, and says when to stop early.

## Acceptance criteria

- [x] The page is served at `site/simulations/newton-cannon/`; the entry is removed from the
      reserved list; the home page lists it under "Simulácie"; the directory policy test
      lists the same addresses.
- [x] SIM-004.1 to .13 each demonstrated by a named test or capture.
- [x] Validation table of the requirement complete: every reference with its source, the
      date it was opened and a tolerance with its reason; measured values in the handoff.
- [x] The page states its kind of content, what is and is not to scale, and its
      assumptions, near the picture.
- [x] The label rule holds, proven by a test.
- [x] Standard browser tests for this page: no console errors, every control, playback
      where the page has it, nothing shifts layout, everything stays in frame, subpath,
      four viewports, label switch, reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; CI green on one
      squashed commit; completion audit by a fresh read-only agent.

## Amendments (decisions made under the batch rules, and anything approved later)

Decided by the implementer under batch rule 1, 2026-12-04; approved by the owner with the handoff,
2026-12-05, with the changes below. Amendment 9 on the hyperbola is replaced by 12.

1. **Launch altitude 10 km** above the mean radius (6371 km). Round, small against the Earth,
   above any mountain; circular speed 7.904 km/s, escape speed 11.177 km/s, circular period
   84.5 min.
2. **Speed of sound 340.29 m/s**, U.S. Standard Atmosphere, 1976, sea level (Table III). Mach 1
   is 1225 km/h and Mach 5 is 6125 km/h; the page names the reference.
3. **Close-up** (SIM-004.8): an inset at the foot of the stage, true shape with one scale in both
   directions, over the true curve of the ground, with a scale bar of a round length. It is shown
   whenever a shot that lands is on the stage, since at the scale of the Earth none of them gets
   10 px along the ground. Its scale follows the farthest such shot. The label switch does not
   hide its title and scale.
4. **Time scales:** 1 s = 5 s for the shots that land; 1 s = 10 min for the circle, the ellipse
   and the escape. The scale in force is written under the playback controls.
5. **A run ends** at the impact, after one revolution, or at 115 degrees on an open path, whose
   dotted continuation and label say that it goes on. The camera holds 8 degrees of the
   continuation.
6. **Panel:** initial speed km/s to 3 decimals; circular and escape speed to 2; eccentricity to
   5 (a slow fall is 0.99998, not a parabola); heights above the surface in whole km; period in
   minutes to 1 decimal. A shot that lands has no perigee and no period, and its apogee is the
   launch point.
7. **Behaviour:** choosing a speed loads the cannon; Play fires. A shot is fired once its time
   is above zero. Fired shots stay until "Vymazať výstrely" or reset.
8. **Drawing** (SIM-004.2): radial distances below the launch altitude are stretched, above it
   scaled by one factor, angles at the centre are exact (`docs/models/newton-cannon.md`). The
   land on the disc is an illustration and no map.
9. **Limits to review:** no preset exceeds the escape speed, so the hyperbola of SIM-004.5 is
   covered by the model, state and renderer tests and named in the explanation, and a learner
   cannot fire it. SIM-004.6 mentions the range of a speed slider, which SIM-004.7 excludes; it
   was read as the range of the presets.
10. A renderer test accepts a close-up path of 24 px where 30 px was first written: with equal
    scales a Mach 5 shot on a phone is far longer than it is high. A page test written to expect
    the name "Mach 5" on the stage was changed to expect its speed, 6125 km/h.
11. After the completion audit: the leaders under the short falls belong to their labels and hide
    with them; the note on the Moon and the lines on scale were reworded. Left as found: on a
    390 px phone with the Mach 5 fall on the stage, the car's fall is only a few pixels wide in
    the common close-up (clearing the shots shows it alone); the "Mach 5" fall sets that scale.

Approved by the owner with changes, 2026-12-05 (review of the handoff):

- [x] 12. An eighth preset above the escape speed, 13 km/s, after the escape preset, so that the
      hyperbola of SIM-004.5 can be fired. Its path is drawn like the escape path, with the
      statement that it continues beyond the picture; the panel shows no apogee or period.
      Decided while building it: its run ends where it is as far out as the escape path ends
      (about 97 degrees, 38 min, 3.8 s on screen); the camera holds 4 degrees of its dotted
      continuation, half of the parabola's; each open path has its own note "dráha pokračuje
      ďalej", so that no note moves from one path to the other; the note below the escape path's
      end sits a little lower; the speeds stand in two rows of four, with the note on the Moon
      right under the escape speed, since a third row of buttons did not fit 1024x768.
- [x] 13. By the owner's instruction the requirement file changes in two places only: in SIM-004.6
      "in the range of the speed slider below escape speed" became "that the presets below escape
      speed give", and SIM-004.7 lists the eighth preset.
- Accepted as they are: the altitude of 10 km, the speed of sound and its source, the two time
  scales, the close-up with its scale bar, the car's short fall on a 390 px phone.

## Status

Kickoff received 2026-12-04 (implementer, branch `feature/newton-cannon`).
