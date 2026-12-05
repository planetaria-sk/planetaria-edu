# Epic E2.9: From a star field to an exoplanet (SIM-016)

Status: Complete - 9b9b1a7 (v0.0.14), 2026-12-05

Step A: merged - 5a9c5e8, 2026-12-04 (untagged; CI green on 8d43592, the same tree).
Step B: merged - 9b9b1a7, 2026-12-05 (CI green on 6653452, the same tree).

Milestone: M2 · Item 9 (added by the owner, 2026-12-04, with priority)

Contract status: APPROVED 2026-12-04 (owner: "The owner APPROVES this contract and the
requirement file docs/requirements/simulations/sim-016-star-field-transits.md as written,
including the address star-field-transits, the title \"Od hviezdneho poľa k exoplanéte\" and
the reserved-page description given in the contract.")

This epic runs in its own implementer session, in parallel with other epics. Read the
section "Working beside other sessions" before anything else. The owner wants it published
quickly: keep the scope exactly as written, propose nothing extra, and bring every doubt to
the owner at once.

## Scope

A page at `site/simulations/star-field-transits/`. A real TESS image of a star field; a
button that starts an observation; a few stars that dim briefly and repeatedly; each is
marked on its first dip and gets a row in a library panel, with a small cut-out of the
star and its light curve recorded live.

Kind of content: Authentic observation with an illustration on top. The image is real. The
dimming, the periods and the light curves are an illustration and are exaggerated; the
page says so.

The epic has two steps, each merged on its own.

**Step A: reserve the address (fast, first).** Add one entry to the reserved-page list for `star-field-transits`,
exactly as the other reserved pages are made (the shared module, a fixed seed, the title
and description below in the locale file, the directory policy test, the home page under
"Pripravujeme", the reserved-page tests). Then one squashed commit on
`ci/star-field-transits-page`, CI, squash merge untagged. Step A has no blueprint or
screenshot STOP: its only STOP is the handoff, with one capture at 1440 and 390. Strings,
approved by the owner:

- Title: "Od hviezdneho poľa k exoplanéte"
- Description: "Ďalekohľad TESS sleduje naraz tisíce hviezd. Simulácia ukáže na skutočnej
  snímke hviezdneho poľa, ako sa hľadajú hviezdy, ktorých jas opakovane nepatrne klesne, a
  ako sa ich jasnosť zaznamenáva do svetelnej krivky. Pravidelne sa opakujúce poklesy môžu
  prezradiť planétu."

**Step B: the simulation.** It replaces the reserved page at the same address, removes the
entry from the reserved list and moves the home page link to "Simulácie". Step B follows
the full cycle with its three STOPs. Do its STOP 1 work (reading, the image and its
licence, the blueprint) while the CI of step A runs.

NOT included (each goes to `.planning/BACKLOG.md` with a target):

- Real planet-hosting stars of the field with their published periods (a later version).
- A realistic transit shape with limb darkening; noise in the curves; a search algorithm
  that finds the periods; any machine learning.
- Producing video files; an English locale.

## Learning goal

A telescope such as TESS watches thousands of stars at once, for weeks. A star that dims
slightly again and again, at regular intervals, may have a planet passing in front of it.
Each such star is picked out and its brightness is recorded over time as a light curve;
the repeating dips are the signal astronomers and computer programs look for.

## Requirements covered

- `docs/requirements/simulations/sim-016-star-field-transits.md`: SIM-016.1 to .13.
- `docs/requirements/platform.md`: PL-3, PL-4 (including PL-4.6), PL-5.2 (reproducible
  frames only), PL-6, PL-7.
- The label rule: a label keeps one fixed position relative to the thing it names; it
  never jumps to avoid another. Do not use the part of `site/lib/render/labels.js` that
  chooses between positions.
- `docs/standards/scientific.md`, `visual.md`, `i18n.md`, `assets.md` in full.
- ADR-0001, ADR-0002.

## Dependencies

- The object detection `findObjects` of epic E2.8 (SIM-015), which another session is
  building now. The stars that dim are chosen from what it returns for the TESS image
  (SIM-016.5). If it is not on `main` when you reach the implementation of step B, stop
  and report: do not write a second detection, and do not copy the other branch's code.
  Everything of step B that does not need it (state, timing, light curves, renderer with
  injected star positions, tests) can be built first.
- The seeded generator, the clock, the shared kit (playback, panel, label switch), the
  reserved-page module.

## The asset

A TESS image of a star field from a NASA source, at a magnification at which single stars
are seen. Open the image's own page and the usage terms, quote the wording, and make the
registry record before the file is used, as for the image of the Supernova Refsdal page.
NASA's Scientific Visualization Studio has moved to https://science.nasa.gov/svs/ ; its
older svs.gsfc.nasa.gov addresses no longer answer. Choose a published size that respects
the repository's file size limit. If the terms do not permit the use, stop and report.

## State and timing (illustration, one state drives everything)

A pure state function under `site/lib/core/` (100% line coverage applies):

- Parameters from the seeded generator, fixed for the page: which of the detected stars
  dim (proposed 5 or 6), and for each its period and the moment of its first dip, such
  that every star dips at least three times within the run and no two first dips coincide.
- `state(time)` returns for each star: whether it has been discovered (its first dip has
  begun), whether it is dimmed now, and its recorded light curve up to now.
- A star is dimmed on the image if and only if its curve is in a dip at that time.
- Progress 0 is the initial state exactly; reset returns to it; a frame is reproducible.

Propose at STOP 1: the length of the run, the stated time scale, the periods, the length
and the drawn depth of a dip, and the shape of the dip in the curve.

## Surfaces and states

Layout consistent with the published simulations: title, kind line and the honesty
statement above; the image stage on the left and the library panel on the right at 1024 px
and wider, stacked below; the controls; the explanation as a full-width block; credit and
sources.

Library: one row per discovered star, in the order of discovery. Left: the enlarged
cut-out of the star with its number. Right: its light curve, drawn from the moment of
discovery, on a time axis shared by all rows. Rows are reserved from the start so that
nothing shifts when a star is discovered.

Controls: "Začať pozorovanie" (start), pause, resume, reset; the label switch; with
reduced motion a step button that goes to the next dip.

States: ready; observing with no star discovered yet; first star discovered; several rows
recording; a star dimmed for the second and third time; finished; paused in each; one star
chosen; labels off; reduced motion.

## Acceptance criteria

- [x] Step A: the reserved page answers at `site/simulations/star-field-transits/`, is
      listed on the home page under "Pripravujeme", and the directory policy test includes
      the new address; merged before step B's first code.
- [x] Step B: the simulation is served at the same address, the entry is removed from the
      reserved list, and the home page lists it under "Simulácie".
- [x] SIM-016.1 to .13 each demonstrated by a named test or capture.
- [x] No star position is typed by hand; the choice of stars, the periods and the first
      moments come from the seeded generator; a test records them.
- [x] A dip is in a curve if and only if the star is dimmed on the image at that time.
- [x] The honesty statement is visible at every viewport: the dimming is an illustration
      and exaggerated; nothing is claimed about these stars; the real depth of a transit
      is given as a cited fact.
- [x] The asset has a registry record with the wording read on its own page; the credit is
      shown in full beside the image.
- [x] Standard browser tests: no console errors, start/pause/resume/reset, choosing by
      pointer and keyboard, nothing shifts layout, subpath, four viewports, label switch,
      reduced motion.
- [x] 100% line coverage on `site/lib/physics/` and `site/lib/core/`; full gate green on
      every commit except RED (since A13 the complete gate once, in CI); CI green on one squashed commit; completion audit by a fresh
      read-only agent.

## Working beside other sessions

Other implementer sessions are working at the same time.

- You work only in your own worktree and branch. You never switch, reset or clean the
  primary checkout, and you never touch another worktree. Never start a gate in the
  primary checkout unless you are in the middle of your own merge there.
- Shared files that several epics edit: `site/lib/ui/reserved-list.js`, the home page and
  its locale file, `tests/unit/policy/*`, `tests/browser/landing-*.spec.js`, `README.md`,
  `CHANGELOG.md`, `.planning/MILESTONES.md`, `.planning/BACKLOG.md`,
  `assets/registry/README.md`. Keep your changes to them minimal and local to your entry.
- Do not edit `site/lib/render/labels.js`; a chore is changing it.
- Before your squash for CI, and again before the merge: bring the current `main` into your
  branch (a merge commit on your branch, never a rebase), resolve conflicts so that the
  other sessions' entries survive beside yours, and re-run the full gate.
- Only one session merges into `main` at a time. Before any commit on `main`, check that
  the primary checkout is clean and that `main` has not moved since you last looked.
- The tag for step B is the next free PATCH tag at the time of your merge.

## Amendments (approved mid-epic)

STOP 1 of step B: APPROVED. Owner message of 2026-12-04: "STOP 1 of step B, epic E2.9:
APPROVED by the owner, with the points below." It approves the image, the timing, dip shape
and depth, five stars, the seeded periods and first dips, the layout, the states, the test
plan, the cited real depth and the Slovak strings as drafts.

Where an item below differs from the text above, the item holds.

- [x] [image replaced by A28] 2026-12-04 A1 (decision) The image is a crop of the NASA frame "TESS: 200,000 stars",
      saved as PNG, registered as third-party-adapted with the original's address and
      checksum; credit "NASA/MIT/TESS. Courtesy of MIT TESS Science Office. Upravené: výrez."
      Accepted on the basis of NASA's media usage guidelines as quoted below.
- [x] [in effect replaced by A29 and A30: the window was picked by eye, no reproducible rule holds] 2026-12-04 A2 (change) The crop region is chosen by a stated, reproducible rule that
      favours a sparse area, and the rule is recorded (below).
- [x] 2026-12-04 A3 (change) The stars eligible for dimming are bright and isolated by stated
      numbers: brightness rank, and distance to any other detected object of comparable
      brightness. If no window of this frame gives five clearly isolated stars: stop and report
      with a capture; no other image without the owner.
- [x] 2026-12-04 A4 (change) The controls include the time slider (PL-4.1), in addition to the
      list under "Surfaces and states".
- [x] [the colour replaced by A17] 2026-12-04 A5 (change) The circle that marks a discovered star is red, with the number
      beside it; the chosen star has a second ring.
- [x] 2026-12-04 A6 (change) Each cited figure is recorded with the sentence it rests on, the
      address and the date (below). A figure that cannot be quoted is left out.
- [x] 2026-12-04 A7 (decision) `findObjects` of epic E2.8 is used unchanged once it is on
      `main`. If its fixed parameters do not suit a star field: no fork; report what is needed.

- [x] [window, distances and sentence replaced by A14, A24, A30 and A32; cut-out and no smoothing hold] 2026-12-04 A8 (change) The crop is magnified: a window of 160 x 160 image pixels, well
      inside the picture area, chosen by the second crop rule below, which replaces the first;
      enlarged to the stage without smoothing; the page says in one sentence that the picture
      is strongly enlarged and what one square is. Cut-out and eligibility distances follow
      the window: cut-out 12 x 12 image pixels; eligible are the first 40 by brightness, with
      no other object of at least 25 % of their brightness closer than 8 pixels and at least
      14 pixels from the edge; chosen stars at least 24 pixels apart.
- [x] [the margin and the count of dips replaced by A16] 2026-12-04 A9 (change) No dip overlaps the last half day of the run, and each star still
      dips completely at least three times. The seed stays; sets of periods and first dips
      are drawn in turn from the one generator and the first set that qualifies is taken.
- [x] [numbers replaced by A30 and then A32] 2026-12-04 A10 (decision) The page calls `findObjects` with its own values: tile 64,
      threshold 110, minimum area 10. The function, its defaults and SIM-015 stay untouched.
- [x] 2026-12-04 A11 (change) A further condition of eligibility, in this simulation's own code:
      the longer side of the object's box is at most 9 pixels.
- [x] 2026-12-04 A12 (decision) A star's position is the middle of its object's box.

Owner message of 2026-12-04: "Owner decision: your three points are APPROVED. The architect
looked at your proposal picture." (A10 to A12)

**How A10 and A11 were chosen.** These values and the size limit were chosen by looking at the
result on this image. They were not fixed beforehand, unlike the crop rule. With the defaults of
`findObjects` (tile 64, threshold 25, minimum area 40) the five chosen objects were groups of
several stars; several thresholds and minimum areas were then tried on the crop, and the size
limit was added after a close pair of stars was still chosen. The check that a star is isolated
sees only objects the detection returns: fainter neighbours below the threshold are not seen by
it. The page says that the stars were picked for the demonstration and that nothing is claimed
about them; the owner ruled that this statement covers this.

Owner message of 2026-12-04: "Your interim report is accepted: the state, the renderer, the
registry records and the strings built so far, the added strings, and the eligibility
conditions as numbers. Epic E2.8 is not on main yet; the architect will say when it is.
Meanwhile, two changes." (A8, A9)

STOP 2 of step B: APPROVED in substance. Owner message of 2026-12-04: "STOP 2 of step B, epic
E2.9: the owner reviewed the page and likes it. APPROVED in substance, with the changes below,
which amend the requirement and the contract by owner instruction. After them, one more
screenshot checkpoint before the refactor and the audit." (A13 to A20)

- [x] 2026-12-04 A13 (owner instruction) Checks from now on: the full gate and the whole browser
      suite are not run on the owner's machine, which is saturated by three sessions. Before each
      commit, as separate commands: `npx prettier --check .`, `npx eslint .`,
      `npx tsc --noEmit -p tsconfig.json`, `npx vitest run --coverage`, and the browser tests of
      this page and of the files touched. A commit follows only checks that passed and is never
      chained after them. The complete gate runs once, in CI, on the squashed commit before the
      merge; nothing is merged without it. Captures: only those a checkpoint asks for. Each
      report says which checks ran.
- [x] [replaced by A28, A30 and then A32] 2026-12-04 A14 (change) The picture is a window about twice as wide, 320 x 320 image pixels,
      shown at the same stage size and chosen by the third crop rule below. The detection values
      and the size limit stay in image pixels. The chosen stars are still bright and isolated; if
      the window does not give enough of them: stop and report with a capture.
- [x] 2026-12-04 A15 (change) The run covers about one year: 400 illustrative days, 1 s = 20 days.
      A dip is drawn lasting days, and the page says in one sentence that both the depth and the
      duration of the dips are strongly exaggerated. The page does not suggest that the run is one
      of the 27-day strips of TESS: it calls the run an illustration.
- [x] [the short range replaced by A23; seven stars since A47] 2026-12-04 A16 (change) Six stars,
      their periods drawn from stated ranges, one class each:
      two of 5 to 10 days (hot Jupiters); two of 20 to 100 days (super-Earths or giant planets
      farther out); one that dips exactly twice; one of about a year that dips exactly once. First
      dips at seeded moments, none coinciding; no dip overlaps the last part of the run. The drawn
      depth follows the size of the planet in order. SIM-016.3 is amended: not every star dips
      three times.
- [x] 2026-12-04 A17 (change) Three states per star, on the picture and in the row: after the
      first dip a red circle and a red mark with a cross, "jeden pokles, nepotvrdené"; after the
      second amber with a question mark, "kandidát"; after the third green with a tick,
      "opakovanie potvrdené". The marks are drawn by the page, not emoji; their colours match the
      circles and meet the contrast rules. The state never rests on colour alone. The mark has a
      reserved place at the end of each row. The chosen star keeps its second ring.
- [x] 2026-12-04 A18 (change) New draft strings: the empty row reads "Svetelná krivka"; the
      heading reads "Katalóg hviezd s možnými exoplanétami"; the explanation gains "Tri
      pravidelné poklesy potvrdia, že sa signál opakuje. Že ho spôsobuje planéta, musia
      astronómovia ešte overiť ďalšími pozorovaniami.", and the sentence about candidates agrees
      with it. The rows share one time axis over the whole run; a row with many dips stays
      readable at 1440 and 390, or the report says so and proposes a remedy.
- [x] 2026-12-04 A19 (change) With reduced motion the step button goes to the next change of state
      of any star (first, second, third dip), then to the end.
- [x] 2026-12-04 A20 (decision) Left as they are: the greyed start button at the end of a run and
      after scrubbing (shared controls; noted in the backlog), and the two-column explanation.

Owner message of 2026-12-04: "Owner decision on the larger window: option 1. Your state and
checks are noted." (A21 to A27)

- [x] [replaced by A30 and then A32] 2026-12-04 A21 (decision) Eligible are the first 160 objects by brightness instead of 40,
      in proportion to the fourfold area of the window. Detection values, the size limit, the 25
      percent and 8 pixel isolation, the margin and the spacing stay. This number was chosen
      after seeing the result on this window, like the earlier values (A10, A11): with the first
      40, only 7 objects were eligible and 5 of 6 stars could be chosen, because 31 of the
      brightest 40 are longer than 9 pixels.
- [x] [replaced by A28, A30 and then A32] 2026-12-04 A22 (decision) The window stays the one the third rule selected, x 620, y 620.
      The owner has been shown the rendering at 358 px, where the picture is close to grain.
- [x] [the short periods replaced by A44] 2026-12-04 A23 (change) A star does not flicker: at the default speed no star is dimmed for
      more than about a quarter of the time, and none dips more than about twice a second. The
      two short periods and the drawn length of a dip are chosen to meet both; the other classes
      stay as in A16. Run of about 400 days, time axis in days: accepted.
- [x] 2026-12-04 A24 (change) The sentence of A8 is replaced by "Snímka je zväčšený výrez z
      väčšej snímky."; nothing says any more that one square is one image point.
- [x] 2026-12-04 A25 (change) On narrow screens each light curve stands on its own full-width
      line, so that the dips of the short-period stars stay distinct; measured at 390.
- [x] 2026-12-04 A26 (change) The marking at the first dip is unmistakable: the circle appears at
      the moment of the dip and the row with it. The stars are not enlarged or brightened.
- [x] 2026-12-04 A27 (owner instruction) A merge commit, too, follows only checks that passed.

Owner message of 2026-12-04: "Owner decision: change the picture of the star-field page. This
replaces the approval of the second screenshot checkpoint as far as the image is concerned;
everything else approved there stands". (A28, A29)

- [x] 2026-12-04 A28 (change) The picture comes from TESS's first science image ("first light",
      released September 2018), the frame of all four cameras, at full resolution from NASA's own
      pages, preferably without camera outlines and labels; a new registry record with the
      original's address and checksum; the crop third-party-adapted with the credit as the page
      gives it and "Upravené: výrez". The old picture and its records leave the page and the
      repository in the same change. Caption, facts and sources follow the new image, each
      statement with its sentence and address; the fact about the two-second exposure centred on
      Centaurus goes. This replaces the image of A1 and the window of A14, A21 and A22.
- [x] 2026-12-04 A29 (decision) The owner picks the window from three candidates prepared by the
      implementer: stars small, distinct and not crowded, away from camera gaps, the saturated
      stars and the Magellanic Clouds, single stars several screen pixels across, each with the
      page's own detection values, chosen by looking at the result. Nothing of the picture is
      committed before the choice.

Owner message of 2026-12-04: "Owner decision: window B (200 image px, top left corner at 3069,
3290, first camera from the left of the strip), with the values you stated for it". (A30, A31)

- [x] [window and numbers replaced by A32] 2026-12-04 A30 (decision) Window B with its values: 200 x 200 image pixels at x 3069,
      y 3290; tiles of 64, threshold 90, minimum area 8; first 40 by brightness, 25 percent and
      8 pixels, box side at most 9, margin 18, spacing 30. The window and these values were chosen
      by looking at the results, not fixed beforehand. This replaces A10, A14, A21 and A22 in
      their numbers. The source file, the credit "NASA/MIT/TESS", the quoted sentence about the
      30-minute period of 7 August 2018 and the use under NASA's media usage guidelines are
      accepted; only the window is committed.
- [x] 2026-12-04 A31 (change) SIM-016.3 carries no unchecked statement about hot Jupiters: a source
      is opened and cited, or the number is dropped.

Owner message of 2026-12-04: "Owner review of the STOP 3 handoff: NOT approved yet. Two changes
from the owner, then answers to your open points." (A32 to A39)

- [x] [six stars: seven since A47] 2026-12-04 A32 (change) The picture is less enlarged, about half the present zoom. The owner
      chooses from three candidates from the same strip, windows of 250, about 333 and 500 image
      pixels around window B, moved where the edges of a camera ask for it. Trial renderings only,
      nothing committed; a further amendment records the window once chosen.
      Chosen 2026-12-04 by the owner by eye from the three renderings: the 500 pixel window, top
      left corner 2919, 3140; threshold 110, margin 45, spacing 75; tiles of 64, minimum area 8,
      the first 40, 25 percent and 8 pixels, box side at most 9 unchanged. This replaces the window
      and those numbers of A30.
- [x] 2026-12-04 A33 (change) In the right column the catalogue of stars stands on top and the
      controls under it. Below 1024 px the order is picture, catalogue, controls, explanation,
      unless that hides the start button below the fold at 390; then both orders are shown at 390
      with a recommendation.
      Decided 2026-12-04 by the owner: below 1024 px picture, controls, catalogue; from 1024 px up
      the catalogue above the controls.
- [x] 2026-12-04 A34 (change, answers A17) The symbol of the state, as the page draws it, stands
      beside each circle on the picture, in a fixed position (PL-4.7), visible with labels off too.
- [x] 2026-12-04 A35 (decision) The deviation row for the tests corrected inside `5c65a3c` and
      `9820b49` is approved. A2 counts as replaced by A29 and A30. The link to the reserved page
      on planetary transits stays; that page is being built.
- [x] 2026-12-04 A36 (change) A test fails if the colours or the symbols of the states are swapped.
- [x] 2026-12-04 A37 (change) Copy: the statement near the picture cannot be read as saying that
      the periods are enlarged. The sentence that the dimming would not be seen in such a picture,
      and the example of a second star, are each cited from an opened source or dropped.
- [x] 2026-12-04 A38 (change) The source of the MIT page is named by the heading the page shows; if
      the page cannot be opened the string stays.
- [x] 2026-12-04 A39 (change) The sentence under Scope that gave a reason for reserving the address
      first is removed. The open points of the requirement file are listed for the architect, who
      edits that file.

Owner message of 2026-12-04: "Owner decisions." (A32 and A33 as noted there, A40, A41), and an
addition of the same day (A42).

- [x] [depths replaced by A43] 2026-12-04 A40 (change) The drawn dips are strengthened, the shallowest above all, and if
      needed the disc relative to the star, until each of the six is clearly seen dimming at 390,
      judged on enlarged pairs before and during. The classes are told apart by their periods, not
      by depth. Wording that speaks of depth follows. If a dip still cannot be seen at 390: stop
      and show the pairs.
- [x] 2026-12-04 A41 (owner instruction) The four edits to the requirement file proposed on
      2026-12-04 are made in this branch, with A32 as the number of the window; nothing else in
      that file.
- [x] 2026-12-04 A42 (owner instruction) After the handoff, with the findings of a new audit
      closed: one squashed commit on `ci/star-field-transits` on top of the current `main`, pushed
      for the complete gate, granted in advance for that branch only, after listing every commit
      it makes public; nothing beyond that commit and what `origin/main` holds may go up. A failure
      on this page is fixed and pushed once more as `ci/star-field-transits-2`; after a second
      failure, or one on another page, stop. `main` and tags are not pushed, nothing is merged.
      Done: run 47398922543 passed on `bb60bf4` (tree `291bc371`). The owner did not approve
      STOP 3; that commit is superseded by A43 to A49.
- [x] 2026-12-04 A43 (change, replaces the depths of A40) The dimming on the picture is less
      pronounced: moderate depths, about half the light lost. The owner accepts that at 390 the
      dimming on the picture is then modest, the enlarged cut-out and the curve carry it. The
      browser test of A40 is replaced by one that fits, with the reason recorded.
- [x] 2026-12-04 A44 (change) Dip length varies from star to star and the dips are longer, so that
      each light curve shows a dip with a flat bottom and sloping sides. No star flickers: a
      stated limit on the share of time dimmed and on dips per second; the shortest periods are
      adjusted if needed.
- [x] 2026-12-04 A45 (change) The light curves carry a small seeded scatter, the same on every run,
      clearly smaller than the shallowest dip. The picture and the cut-outs do not flicker with
      it. The dip is still in the curve exactly while the star is dimmed (SIM-016.8). The page
      says that the scatter is illustrative.
- [x] [the line in the row removed by A50; the sentence moved by A51; the repeating shape replaced by A63] 2026-12-04 A46 (change) One star has a planet with a large moon: each transit has the full
      dip, then a step at about a third of that depth, then the level. The shape repeats, the
      picture follows it, its row and the explanation say in one sentence what the step is. The
      reading "dip, about a third of the dip, no dip" is the architect's; the shape is one
      function that is easy to change.
- [x] 2026-12-04 A47 (change) A seventh star, a variable star with a planet: its brightness varies
      smoothly and regularly on its own period, in the curve and gently on the picture; the
      planet's dips add to it. The three states apply to its dips. One sentence of the
      explanation: its own variation and the dips can be told apart because they repeat
      differently. It is chosen among the eligible stars under the spacing rule. Seven rows fit
      the right column at 1440 x 900 and 1024 x 768 without scrolling, catalogue above controls.
- [x] 2026-12-04 A48 (owner instruction) The requirement file is amended for exactly A43 to A47,
      and its "Amended" lines record the four edits of A41 and the depths of A40. All of the
      above is illustrative, from the seeded generator, identical on every run.
- [x] 2026-12-04 A49 (owner instruction) Main is brought into the branch before the checkpoint.
      STOP at a screenshot checkpoint, before the audit and any push: the states at 1440 and 390,
      one capture with the stepped transit and the variable star's curve, the pairs before and
      during a dip at 390, the local address, the checks run, the new strings.
- [x] 2026-12-04 A50 (change) The line in the row of the star with the moon is removed.
- [x] 2026-12-04 A51 (change) The catalogue is an accordion, in place. Choosing a star (its row
      or its circle, by pointer or keyboard) opens that row where it stands; rows keep their order.
      At most one is open; choosing it again, or the reset, closes it. The open row shows its light
      curve taller, on the common time axis, still recorded live, and two or three sentences from
      the locale file on this star's case, following its kind and, for "one dip" and "candidate",
      saying what is still missing; the sentences on the moon and the variable star may move there.
      From 1024 px up the catalogue keeps its height, the other rows become slimmer (number,
      symbol, cut-out, thin curve), the module fits 1440 x 900 and 1024 x 768 without scrolling and
      the controls do not move. Below 1024 px the open row may make the page longer. Nothing else
      shifts during a run. A button per row with its expanded state.
- [x] 2026-12-04 A52 (change) The first star a learner meets is a plain one: the variable star is
      not the first to dip. How it is done is stated; every run stays identical.
- [x] 2026-12-04 A53 (decision) Accepted: the depths, dip lengths, periods and scatter of the
      table under A43 to A47; the browser bound of 15 to 65 % of the light left at 390; the
      variable star varying before it is marked; no claim about observed moons; the narrow short
      dips in the slim rows.
- [x] 2026-12-04 A54 (owner instruction) The requirement file is amended for A51. STOP at a
      screenshot checkpoint: at 1440, 1024 x 768 and 390 the catalogue with no row open and with
      the rows of the star with the moon and of the variable star open in turn; the new strings;
      the address; the checks. No push, no squash.
- [x] 2026-12-04 A55 (decision) Screenshot checkpoint approved by the owner ("quite happy with
      this now"). Accepted as they are: the accordion and its behaviour on scrubbing back; the two
      sentences living only in the open rows; the first star plain by exchanging first dips, with
      the first dip of the star that dims twice (day 10.6) outside the usual range of its class
      (20 to 50 days); the slim rows at 1024 x 768; the nine texts of the cases.
- [x] 2026-12-04 A56 (change) The frame of the open row encloses its text as well as the button
      and the curve. Test first.
- [x] 2026-12-04 A57 (owner instruction) Then the completion audit by a fresh read-only agent on
      the final tree, its findings closed; current main brought into the branch, every other entry
      of the shared files kept and the counts of reserved pages adjusted; one squashed commit
      pushed as ci/star-field-transits-2 for the complete gate (granted for that branch only, and
      once as -3 after a failure of this page); the STOP 3 handoff with the run, the tested commit
      and tree and the main commit under it. No merge, no push of main, no tag.
- [x] 2026-12-05 A58 (decision) STOP 3 approved by the owner; CI run 47428898362 on `dd83dd9`
      verified by the architect. Accepted: 19 to 45 % of the light left at 390; the requirement
      edits as listed in the handoff; the equal dip lengths of the two short stars; the texts of
      the variable star. The steps to the merge given with it were replaced the same morning by
      A59 to A62: no squash, push or merge until the owner has seen these.
- [x] 2026-12-05 A59 (change) One of the plain repeating stars is a planet with rings; the page
      keeps seven stars. Each of its transits: a shallow shoulder, the full dip, the shallow
      shoulder again, one more entry in `SHAPES`, followed by the dimming on the picture. Three
      texts for it (one dip, candidate, repeated) saying that the shoulders illustrate rings that
      cover the star before and after the planet. The plain first star stays plain and at least
      two ordinary repeating stars remain.
- [x] [star 4 since A64] 2026-12-05 A60 (change) Star 7, which dims once, dims earlier, within the first third of
      the run, and stays at "one dip, unconfirmed". Its text says both possibilities: a single
      event that was no transit, or a planet with a very long year, and that one dip cannot tell
      them apart.
- [x] 2026-12-05 A61 (change) An eruption on star 7, later and well separated from its dip: a
      sudden slight rise in brightness that returns slowly to the level, in the curve and gently
      on the picture and the cut-out, from the same state. It is no dip: it changes no state and
      adds no mark. One sentence in the star's open row explains it. The fixed axis of the curves
      has room above the level for it and the scatter. All illustrative, seeded, identical on every
      run; curve and picture agree sample for sample.
- [x] 2026-12-05 A62 (owner instruction) The requirement file is amended for A59 to A61. Bring
      main in; STOP at a screenshot checkpoint: the finished run at 1440 and 390, the open rows
      of the ringed star and of star 7 at 1440, 1024 and 390, the new strings, the address, the
      checks. No push, no squash.
- [x] 2026-12-05 A63 (change) The dip of the star with the planet and the large moon changes from
      transit to transit with the place of the moon: one stated quantity per transit, the signed
      separation of the moon from the planet along the motion, from a stated illustrative orbit or
      list. The moon's own crossing lasts the same every time; the curve is the planet's dip and
      the moon's small dip added where they do not overlap: moon behind, a step after, longer the
      larger the separation; ahead, a step before; in line, no step. Over the transits of the run
      a step after, a step before, the missing step and two clearly different step lengths are
      seen. A step never becomes a dip of its own. The planet's transits stay strictly periodic;
      picture and cut-out follow the same shape; one function of the separation replaces the fixed
      stepped entry of `SHAPES`. The texts of its row rewritten; no claim on observed moons.
      The requirement file amended for this by the owner's instruction.
- [x] 2026-12-05 A64 (decision) The stars are numbered in the order of discovery, 1 to 7: the star
      with the single dip and the eruption becomes 4, the former 4 to 6 become 5 to 7.
- [x] [stopped at the wait; the rest done under A67] 2026-12-05 A65 (owner instruction) A62 approved, with the rings, the early dip, the faint
      eruption, the axis, the line on the last found star and the texts accepted as built. Then,
      without a further stop unless something does not come out as described: a fresh read-only
      audit and its findings closed; wait up to 60 minutes for the merges of Newton's cannon
      (v0.0.12) and the gravitational lens (v0.0.13); bring that main in; one squashed commit
      pushed as ci/star-field-transits-3; when green, squash-merge into main if the checkout is
      clean and unmoved, the tree equal to the tested one; docs commit; annotated tag; remove the
      worktree, delete no branch. No push of main or of a tag.
- [x] 2026-12-05 A66 (change) The two texts on the moon for the candidate and the confirmed star
      say what such a moon can do, not what has been seen: its step can stand before or after the
      dip, can be longer or shorter and can be missing, because the moon is at another place around
      the planet at each transit; what each state still lacks stays. Test first. The orbit of the
      moon, the numbering by discovery and the fixes of the audit are accepted.
- [x] 2026-12-05 A67 (owner instruction) The wait of A65 ended without the lens and the session
      stopped; main is now at `8a9aaaa` with both merges. Confirm it, bring it in, rerun the checks
      and retake the captures; one squashed commit pushed as ci/star-field-transits-3, publishing
      it alone; when green, squash-merge if the checkout is clean and unmoved and the tree equals
      the tested one; docs commit; annotated tag; remove the worktree, delete no branch.

### The accordion and the first star, A50 to A52

The sentences on the moon and on the variable star moved from the explanation under the module
into the open rows, which carried, before A59, nine
texts (`case.{plain,moon,variable}.{one,candidate,repeated}`);
the three of one row lie on one another, so that its height does not change with the state. From
1024 px up the list keeps the height of seven closed rows; the open row is as high as its curve
and text need, and the other six share the rest.

First star (A52): the sets are drawn as before. In the set taken, if the variable star or the one
with the moon (since A59 also the one with rings) would dip first, it exchanges its first dip with the earliest plain star; the set
must meet every condition both ways. For the seed this exchanges two first dips and nothing else:
star 1 is now the one that dips twice, from day 10.6 (position 287.5, 347), star 2 the variable
star, from day 25.1 (position 87, 194), with 9 dips as before. Periods, lengths, depths, the other
five stars and every position of the table below stand; the scatter is drawn by the number of a
star and so did not change with the exchange. A
first dip may therefore lie outside the range of its class.

### The numbers under A43 to A47 (all illustrative)

Chosen by the implementer for the owner's checkpoint. Classes: period; length of a dip; depth.
Short (two): 30 to 36 days, at least 3 apart; 6.5 to 7.5; 0.60 and 0.58. With a large moon: 76 to
100; 16 to 19; 0.54. With rings (before A59 the middle class, 9 to 12 long): 52 to 68; 12.5 to 13; 0.52. Variable: planet 38 to 46; 8 to 9.5; 0.50;
own variation takes at most 0.18, with 6 or 7 whole cycles in the run, its period far from a whole
multiple of the planet's. Twice: 200 to 240; 13 to 15; 0.47. About a year: 350 to 380; 18 to 22;
0.44. A plain dip: sloping down for 27 % of its length, flat 46 %, up 27 %. The planet with the moon: see `moonShape` and A63 below (`core/star-field-state.js`).
Limits against flicker: no star in a dip more than 25 % of the time, none dipping more than twice
a second. Scatter: a new value every 2 days, uniform within 0.03 of the brightness, straight in
between; the shallowest dip is more than ten times larger.

With seed 20261217, as it stands since A64 (the length of a dip of the star with the moon is the
longest it can be):

| Star | Class | Period, days | First dip | Length | Depth | Dips | Position |
|---|---|---|---|---|---|---|---|
| 1 | twice | 230 | 10.6 | 13.1 | 0.47 | 2 | 287.5, 347 |
| 2 | variable (own period 66.7) | 44.9 | 25.1 | 9.2 | 0.50 | 9 | 87, 194 |
| 3 | with a large moon | 77.1 | 47.8 | 16.7 | 0.54 | 5 | 411.5, 425 |
| 4 | about a year, with the eruption | 357.7 | 60.7 | 19.3 | 0.44 | 1 | 130.5, 68.5 |
| 5 | with rings | 58.6 | 75.6 | 12.6 | 0.52 | 6 | 177.5, 261.5 |
| 6 | short | 30.0 | 108.5 | 7.3 | 0.60 | 10 | 453, 74 |
| 7 | short | 33.2 | 121.6 | 7.3 | 0.58 | 9 | 394, 266 |

Six of the positions are those under A32; the spacing rule adds one, since A64 that of star 4
(130.5, 68.5). A star keeps the place of its turn in the set as drawn. Light left within the circle
of a star's box in the middle of its full dip, at 390 and one device pixel per CSS pixel: 19 to
45 % (the variable star the lowest: its first dip falls where its own variation takes more). The
browser test of A40 (under 30 % left) is replaced by bounds on both sides, 15 to 65 %, because
the owner chose a moderate dimming (A43): the picture only hints at it on a phone.

Layout: seven rows fit the column at 1440 x 900 and 1024 x 768.
For this the rows are sized for seven, and in a wide window up to 820 high the gap between rows is
2 pixels, the card of the catalogue has less padding and its heading is set in the small size.

### The requirement file under A39 and A41

The four edits, made in `d6b938c`: the sentence of SIM-016.1 that left the image to the first STOP
removed; in SIM-016.4 "far too little to see in a picture. The real figure is
a cited fact." replaced by "and cites that figure.";
in SIM-016.6 the sentence on the symbol beside each circle added; the first open point replaced by
what is decided. The "Amended" lines at its head do not name these edits; that is for the
architect.

### Second completion audit, 2026-12-04

A fresh read-only agent audited `d6b938c`: no requirement or amendment missing in the product.
Closed afterwards: page tests for the dimmed cut-out and the growing curve, the numbers of circles
and rows, the target of each citation, the controls inside a wide window with reduced motion, and
typed positions in both page modules; the wording of the two registry records about the links of
the image page; stale markers above; the list of the requirement edits. Open as they are: A13 and
the last criterion wait for the complete gate in CI. For the owner:
where the stage is narrower than 500 CSS pixels, as the picture is wide (about 468 at a window of
1024 x 768, 358 at 390), a screen of one
device pixel per CSS pixel shows fewer pixels than the file has.

### The depths and the disc under A40

Depths replaced by A43; the disc holds.

Drawn depths, as shares of the brightness: short 0.92 and 0.90 (before 0.75, 0.70), middle 0.86
and 0.86 (0.55, 0.55), twice 0.82 (0.45), about a year 0.78 (0.30). The order of SIM-016.3 stays,
the values lie close together. The disc: 1.7 times the radius of a circle of the object's area
(before 1.5), at least 4.5 image pixels (2.5). All illustrative. The strings that speak of depth
say only that it is exaggerated and give no figure of the drawing, so none changed. Judged on
`05-sim016-dimming-pairs-390.png` of the capture test (390 wide, triple pixel density): each of
the six goes from bright to nearly black. A browser test bounds the light left in the circle of
each star's box to under 30 % as a regression check. The depths in the tables below under A15 and
"The six stars" are the earlier ones.

### The stars of the chosen window (A32)

Recorded by `tests/browser/sim016-detection.spec.js`: 211 objects, 20 eligible. Positions in
image pixels, of the six stars before A47: 1 (287.5, 347), 2 (87, 194), 3 (411.5, 425), 4
(177.5, 261.5), 5 (453, 74), 6 (394, 266). Star 2, looked at enlarged as the owner asked: one
connected patch at the highest brightness of the file, drawn out by a few pixels to the lower
left, with no second peak and no darker gap. It is not two separable stars on this picture and
is kept; a close blend cannot be ruled out.

### Copy and sources under A37 and A38, opened 2026-12-04

- The example of a second star: the article on the 144 false planets (the address under A6) says
  "Transiting planets block starlight. But so can other objects!" and "Objects like eclipsing binary
  stars can mimic the appearance of planet. But they didn't fool this team of citizen scientists."
  The sentence stays and now carries that source.
- That the dimming would not be seen in such a picture: no sentence saying so was found on
  https://science.nasa.gov/exoplanets/whats-a-transit/ or https://science.nasa.gov/mission/tess/ ,
  so the claim is dropped.
- The MIT page, https://tess.mit.edu/science/ , shows as its first heading "TESS Mission". The
  source is named "MIT: TESS Mission".

### Completion audit, 2026-12-04

A fresh read-only agent audited the branch at `ba718d3` and found it not complete. Corrected
since: the credit and the licence were not beside the picture (`22d3d80`, `31f710b`); the step
button was named after the next dip (the same commits); the axis names had no test (`22d3d80`);
older sections of this file read as current (marked below). Open: A13 and the last criterion wait
for the complete gate in CI; A17 waits for the owner's word on the circles of the picture, which
differ by colour and carry a number while the cross, question mark and tick stand in the rows and
the legend. (A17 is answered by A34.)

### The sentences the new picture and its caption rest on, opened 2026-12-04

- https://science.nasa.gov/svs/nasas-tess-releases-first-science-image/ (Sep 17, 2018), at the
  strip: "The Transiting Exoplanet Survey Satellite (TESS) captured this strip of stars and
  galaxies in the southern sky during one 30-minute period on Tuesday, Aug. 7. Created by
  combining the view from all four of its cameras, this is TESS's “first light,” from the
  first observing sector that will be used for identifying planets around other stars." Credit
  there: "NASA/MIT/TESS". The page names no exposure other than that period, so the caption does
  not call it an exposure.
- https://science.nasa.gov/missions/tess/first-light-tess-shares-first-science-image-in-hunt-to-find-new-worlds/ :
  "TESS acquired the image using all four cameras during a 30-minute period on Tuesday, Aug. 7."
- The year: the first page is dated Sep 17, 2018.
- Use: the sentences of the usage guidelines quoted under A6 below.
- The facts about the field of TESS, its candidates and the 999 and 144 candidates stay as cited
  under A6. The test image of Centaurus, its two sentences and its two records are gone.
- Hot Jupiters (A31), https://science.nasa.gov/citizen-science/exoplanet-watch/exoplanet-watch-glossary/ :
  the entry "Hot Jupiter" says that it is "A giant gas planet in extremely close orbit around its
  star." and that some complete a single orbit "in as little as a few Earth days".

### The six stars on the picture (A30)

Replaced by A32; kept as the record of the earlier window.

Recorded by `tests/browser/sim016-detection.spec.js`: 41 objects, 22 eligible. Positions in image
pixels of the window: 1 (93, 111.5), 2 (93.5, 32), 3 (151, 62.5), 4 (105.5, 69.5),
5 (27.5, 111.5), 6 (118.5, 166.5). The browser read them as the candidate rendering had.

### The candidates under A29, proposed 2026-12-04

Original: TESS_FIRST_LIGHT_strip.png, 16525 x 3972 pixels, 73 034 924 bytes, sha256
e41d7634e6cb5595b432c4de6801c9610148ca2985001f5656cbc521a9a2555b, from
https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a013000/a013069/TESS_FIRST_LIGHT_strip.png
on https://science.nasa.gov/svs/nasas-tess-releases-first-science-image/ (Sep 17, 2018), credit
there "NASA/MIT/TESS". Windows and values were chosen by looking at the results. All: tiles 64,
minimum area 8; first 40 by brightness, 25 % and 8 pixels, side of the box at most 9; margin and
spacing in proportion to the window.

| Window | Size | x, y | Threshold | Margin, spacing | Objects | Eligible | Six chosen |
|---|---|---|---|---|---|---|---|
| A | 160 | 6904, 3450 | 130 | 14, 24 | 21 | 11 | yes |
| B | 200 | 3069, 3290 | 90 | 18, 30 | 41 | 22 | yes |
| C | 240 | 11301, 3370 | 90 | 21, 36 | 49 | 28 | yes |

### The numbers chosen under A15, A16 and A23

Replaced by A43 to A52; kept as the record of the page with six stars.

Chosen by the implementer within the owner's ranges, for review at the second checkpoint. All of
them are illustrative.

- Run 400 days at 1 s = 20 days (20 s). A dip is drawn 2 days long: 0.4 falling, 1.2 flat, 0.4
  rising. No dip overlaps the last day.
- Two short periods: 10 to 13 days, at least 1.5 days apart; first dips from day 10 to 150;
  drawn depths 0.75 and 0.70. For a star of 10 days, the fastest possible: dimmed 2 / 10 = 20 %
  of the time, and 20 / 10 = 2 dips a second.
- Two middle periods: 20 to 100 days, at least 20 days apart; first dips from day 10 to 90;
  drawn depth 0.55.
- Exactly twice: period 200 to 240 days; first dip from day 20 to 50; drawn depth 0.45.
- About a year: period 350 to 380 days; first dip from day 300 to 370; drawn depth 0.30.
- First dips lie at least 12 days apart. The stars are numbered in the order of their first dips.
  Periods and first dips are drawn in tenths of a day.
- A star changes state at the start of its first, second and third dip.
- Reduced motion: a step goes to the middle of the dip that brings the next change not yet shown;
  changes that begin within a day of it are shown by the same step. From the start: 13 steps and
  the end.
- The circle on the picture is 3 pixels wide (before: 2).

### The six stars (seed 20261217, the 257th set drawn)

Replaced by A43 to A52; kept as the record of the page with six stars.

| Star | Class | Period, d | First dip, d | Dips | Drawn depth | Second and third dip, d | Last dip ends, d | State at the end |
|---|---|---|---|---|---|---|---|---|
| 1 | exactly twice | 214.9 | 23.7 | 2 | 0.45 | 238.6 | 240.6 | candidate |
| 2 | middle | 93.1 | 48.2 | 4 | 0.55 | 141.3, 234.4 | 329.5 | repetition confirmed |
| 3 | middle | 62.0 | 69.1 | 6 | 0.55 | 131.1, 193.1 | 381.1 | repetition confirmed |
| 4 | short | 10.5 | 120.8 | 27 | 0.70 | 131.3, 141.8 | 395.8 | repetition confirmed |
| 5 | short | 12.3 | 144.5 | 21 | 0.75 | 156.8, 169.1 | 392.5 | repetition confirmed |
| 6 | about a year | 353.8 | 354.9 | 1 | 0.30 | none | 356.9 | one dip |

Star 4, the fastest: while it repeats it is dimmed 2 / 10.5 = 19 % of the time and dips
20 / 10.5 = 1.9 times a second.

### The third crop rule (A14), written down before it was run

Replaced by A28, A30 and then A32; kept as the record of the earlier window.

It is the second rule with a window twice as wide; the distances that exist for the drawing
(from the edge, between chosen stars) double with it, and one star more is asked for.

1. Brightness of a pixel and the picture area as in the second rule.
2. Windows of 320 x 320 pixels that keep at least 320 pixels from every edge of the picture area,
   their top left corners on a grid of 40 pixels from x 620, y 620.
3. Bright pixels and patches as in the second rule.
4. An isolated bright patch: among the first 40 of the window by brightness; at most 60 pixels in
   area; centre at least 28 pixels from the window's edge; no other patch with at least 25 % of
   its brightness with a centre closer than 8 pixels.
5. A window qualifies when at least 10 isolated bright patches can be taken, the brightest first,
   each at least 48 pixels from those already taken.
6. Among the qualifying windows the one with the fewest bright pixels is taken; among equals the
   topmost, then the leftmost.

Eligibility on the page follows: at least 28 pixels from the edge and chosen stars at least 48
pixels apart; first 40 by brightness, 25 % and 8 pixels, side of the box at most 9, as before.

Result, run once after the rule was committed: 1924 windows; the window at x 620, y 620, the
first of the grid, has the fewest bright pixels of all (4872) and qualifies: 366 patches, 22 of
them isolated, 11 taken apart from one another. The shared detection with the values of A10 finds
323 objects on it. With the first 40 by brightness, 7 were eligible and only 5 of 6 stars could
be chosen, so work stopped and the owner decided (A21).

### The second crop rule (A8), replaced by A14

1. Brightness of a pixel: the mean of its three channels in the published JPEG, decoded with
   ffmpeg. Picture area: columns 300 to 3299, rows 300 to 2700.
2. Windows of 160 x 160 pixels that keep at least 160 pixels from every edge of the picture
   area, their top left corners on a grid of 40 pixels from x 460, y 460.
3. A bright pixel has a brightness of at least 200. A patch is a group of bright pixels of the
   window connected by sides or corners; patches of fewer than 4 pixels and patches touching
   the edge of the window are ignored. Its centre is the mean position of its pixels, its
   brightness the sum of theirs.
4. An isolated bright patch: among the first 40 of the window by brightness; at most 60 pixels
   in area; centre at least 14 pixels from the window's edge; no other patch with at least 25 %
   of its brightness with a centre closer than 8 pixels.
5. A window qualifies when at least 8 isolated bright patches can be taken, the brightest
   first, each at least 24 pixels from those already taken.
6. Among the qualifying windows the one with the fewest bright pixels is taken; among equals
   the topmost, then the leftmost.

The rule only chooses the window. It is not part of the page, whose objects come from
`findObjects` (A7), and its patches are not that function's objects.

Result, run once after the rule was committed: 3136 windows; the window at x 2900, y 700 has
the fewest bright pixels of all (711) and qualifies: 64 patches, 20 of them isolated, 9 taken
apart from one another.

The sentence of A8, since replaced by A24, read "Snímka je silno zväčšená: každý štvorček je jeden obrazový bod
uverejnenej snímky." It names a pixel of the published picture, not of the camera: the published
picture area is about 3000 x 2401 pixels, one camera's detectors have 4096 x 4096
(https://tess.mit.edu/science/), and no source opened says whether the picture was only cut or
also rescaled. Approved by the owner on 2026-12-04: "'jeden obrazový bod uverejnenej snímky' is
right; do not call it a pixel of the camera."

### Timing under A9 (seed 20261217, the 10th set drawn)

Replaced by A15, A16 and A23, and those by A43 to A52.

| Star | Period, d | First dip, d | Dips | Dip starts, d | Last dip ends, d |
|---|---|---|---|---|---|
| 1 | 3.8 | 2.2 | 7 | 2.2, 6.0, 9.8, 13.6, 17.4, 21.2, 25.0 | 25.75 |
| 2 | 4.9 | 3.4 | 5 | 3.4, 8.3, 13.2, 18.1, 23.0 | 23.75 |
| 3 | 6.0 | 6.0 | 4 | 6.0, 12.0, 18.0, 24.0 | 24.75 |
| 4 | 4.4 | 7.3 | 5 | 7.3, 11.7, 16.1, 20.5, 24.9 | 25.65 |
| 5 | 6.8 | 9.7 | 3 | 9.7, 16.5, 23.3 | 24.05 |

### The page before the detection is on this branch

History: the module and the fixture were removed in `ca6df7e`. At that time the page was a module that takes the found objects from its caller
(`site/lib/ui/star-field-page.js`). Its browser tests use the fixture `tests/star-field/`, whose
positions are a made-up grid. Nothing is detected there, the reserved page is unchanged, and no
screenshot with a marked star is taken from the fixture.

### The first crop rule (A2), replaced by A8

In the published JPEG (3600 x 3001 pixels) the data area is columns 300 to 3299 and rows 300
to 2700; the rest is the black border with its credit line. Windows of 480 x 480 pixels lie
wholly inside that area, their top left corners on a grid of 60 pixels from its top left
corner (1419 windows). The window with the fewest pixels whose mean of the three channels is
at least 200 of 255 is taken; among equals the topmost, then the leftmost. Result: the window
at x 300, y 300, with 9325 such pixels. Decoded with ffmpeg and saved as PNG.

### Cited sentences (A6), all opened 2026-12-04

The first two entries, the image and the exposure, belong to the earlier picture and are no
longer used (A28); the section on the new picture above replaces them.

- The image, https://science.nasa.gov/resource/tess-200000-stars/ (May 22, 2018): "This test
  image from one of the four cameras aboard the Transiting Exoplanet Survey Satellite (TESS)
  captures a swath of the southern sky along the plane of our galaxy." Credit there:
  "NASA/MIT/TESS".
- The exposure, https://www.nasa.gov/centers-and-facilities/goddard/nasas-new-planet-hunter-snaps-initial-test-image-swings-by-moon-toward-final-orbit/ :
  "As part of camera commissioning, the science team snapped a two-second test exposure using
  one of the four TESS cameras. The image, centered on the southern constellation Centaurus,
  reveals more than 200,000 stars."
- Usage, https://www.nasa.gov/nasa-brand-center/images-and-media/ : "NASA content - images,
  audio, video, and media files used in the rendition of 3-dimensional models, such as texture
  maps and polygon data in any format - generally are not subject to copyright in the United
  States. You may use this material for educational or informational purposes, including photo
  collections, textbooks, public exhibits, computer graphical simulations and Internet Web
  pages." and "NASA should be acknowledged as the source of the material. NASA occasionally
  uses copyright-protected material of third parties with permission on its website. Those
  images will be marked identified as copyright protected with the name of the copyright
  holder." (The page writes a long dash where this record has " - ".)
- The TESS field, https://tess.mit.edu/science/ : "TESS has four identical, highly optimized,
  red-sensitive, wide-field cameras that together can monitor a 24 degree by 90 degree strip of
  the sky." and "By monitoring each strip for 27 days and nights at 2 second cadence (postage
  stamp data around selected targets will be binned to 20s and 120s cadence before download,
  while the full frame images (FFIs) will be downloaded at 200s cadence), TESS will tile the
  southern and northern hemisphere sky year after year."
- Candidates, the same page: "TESS has discovered thousands of planet candidates and is further
  specially designed to find a pool of small planets transiting small stars."
- 999 and 144, https://science.nasa.gov/science-research/planetary-science/planet-patrollers-turn-in-144-imposter-planets/
  (Jul 05, 2022): "Volunteers on NASA's Planet Patrol Citizen Science Project finished checking
  their first batch of 999 exoplanet candidates from NASA's Transiting Exoplanet Survey
  Satellite (TESS) mission." and "The results, published in Monthly Notices of the Royal
  Astronomical Society, show that 144 of those proposed planets are false."
- The depth of a real transit, an archived page,
  https://science.gsfc.nasa.gov/attic/eclipse2017.gsfc.nasa.gov/exploring-exoplanets.html :
  "As a planet passes in front of its star as viewed from Earth, the brightness of the star dims
  by an amount equal to the ratio of the planet's circular area to the star's circular area." and
  "For example, a Jupiter-sized planet has a diameter of 143,000 km while a sun-like star has a
  diameter of 1.4 million km, so the ratio of their areas is 1/100. As this exoplanet transits
  the disk of its star as viewed from Earth, the brightness of the star will dim by 1%."

### Third completion audit, 2026-12-04

A fresh read-only agent audited `17b80f0` (tree `60437ca`): no acceptance criterion, amendment or
requirement item missing in the product. Closed afterwards, and not audited again: the two rows of
the star table that still showed the assignment before A52; the measured light at 390; superseded
records without a marker; a stale line of the backlog and an unclear one of the changelog; an
unused colour; the test of another seed now compares the places; a new test sets the marks of the
time axis against the drawn curves. For the owner: the requirement edits of `8b11c94` carry A52
and the removal of A50 besides A51, and those of `dbca0db` word the rule of A9 on the end of the
run into SIM-016.3; the two short stars both have dips of 7.3 days to a tenth, each drawn on its
own; the texts of the variable star do not repeat that the case is an illustration, which the
statement beside the picture says. Open as they are: A13 and the last criterion wait for the
complete gate in CI.

### The rings, the early single dip and the eruption, A59 to A61 (all illustrative)

- Rings: star 4 (5 since A64), the former middle class, kind `rings`. It was chosen because it has the longest
  dips of the ordinary stars; the plain first star (1) and two ordinary repeating stars (5 and 6)
  stay. Period 58.6 days as before; dip 12.6 days (class 12.5 to 13, before 9 to 12; at most a
  quarter of the shortest period of the class); depth 0.52; 6 dips from day 75.6. Shape
  (`SHAPES.rings`): down 5 % of the length, shoulder at 0.35 of the depth 24 %, down 7 %, full
  28 %, up 7 %, shoulder 24 %, up 5 %: about 3 days for each shoulder and 3.5 for the full part.
- Star 7 (4 since A64): its one dip from day 60.7 (before 305.8) to 80, 19.3 days, depth 0.44. It keeps number
  7, its place and its scatter, so the numbers 1 to 6 follow the order of the first dips and 7 is
  found fourth. The line "Objavená hviezda {number}" therefore names the star found last; it
  printed the count before. The set is drawn as before with the day from 300 to 370, so that the
  other stars stay; the early day (range 55 to 70, at least 12 days from every other first dip,
  after the earliest) and the eruption come from a generator of their own (seed + 3).
- Eruption: from day 249.3 for 30.4 days (ranges 200 to 260 and 28 to 34), at most 0.15 above the
  level, reached on day 251.1. It begins 169 days after the dip ends. Shape (`ERUPTION.shape`): up in 6 %
  of its length; 0.55 of the most at 20 %, 0.28 at 40 %, 0.1 at 65 %, level at the end. On the
  picture and the cut-out a white disc as opaque as the excess.
- Axis: the fixed range of every curve now reaches 1.22 of the level (before 1.15), for 1 + 0.15
  of the eruption + 0.03 of scatter; every curve is drawn about 6 % flatter.
- The statement near the picture names the eruption among what is illustrative. The sentence on it
  appears in the open row when it begins; its room is kept before. In a wide window up to 820 high
  the open row has less padding, so that the six others stay 24 pixels high.

### The moon and the numbering, A63 and A64 (all illustrative)

- The separation comes from an orbit, not from a list: the moon makes 2.4 orbits while the planet
  makes one (a period of 32.1 days for the 77.1 of the planet), and is 0.4 of an orbit along at
  the first transit. At transit n the separation is sin(2π(0.4 + 2.4 n)) of the widest, positive
  where the moon trails. The widest is 0.75 of the planet's crossing.
- The planet's crossing is the drawn length over 1.75: 9.54 days; the moon's the same. Both ramp
  over 12 % of it; the moon's dip is a third of the planet's. The shape is the larger of the two
  dips at each moment (`moonShape`).

| Transit | Planet begins | Dip begins | Separation | Step | Flat part of the step, days |
|---|---|---|---|---|---|
| 1 | 47.8 | 47.8 | 0.59 | after | 3.4 |
| 2 | 124.9 | 118.1 | -0.95 | before | 6.0 |
| 3 | 202.0 | 202.0 | 0.95 | after | 6.0 |
| 4 | 279.1 | 274.9 | -0.59 | before | 3.4 |
| 5 | 356.2 | 356.2 | 0 | none | 0 |

- A state changes when a dip begins, so for a moon that leads, before the planet's transit.
- Numbering (A64): each star keeps its place on the picture and its scatter; the numbers follow
  the order of the first dips. The star with the one dip is 4, the former 4 to 6 are 5 to 7. The
  line on the last found star prints the count again, which is its number. Where the texts above
  name a star by number, those before this section use the numbers of their time.

### The CI run of the third squash, 2026-12-05

Run 47510271844 of `ci/star-field-transits-3` failed on one browser test of this page: at
1024 x 768 the rows beside the open row of the star with the moon were 20.97 pixels high, not 24.
The font of the CI system is wider and sets its longest text on six lines; here it takes five,
which left exactly 24. In a wide window up to 820 high the card of the catalogue now has 2 pixels
between its parts, the list 45 pixels to a closed row, the open curve 56 and the text a line
height of 1.2; with six lines the others keep 24.2. A test forces the six lines. The texts are
unchanged.

## Status

Complete, 2026-12-05. Squashed commit `6653452` on `ci/star-field-transits-4`, tree `9770051`,
on main `8a9aaaa`; CI run 47513433909 green (1791 unit tests, 1821 browser tests passed, 52
skipped). Merged as `9b9b1a7` with the same tree, tagged `v0.0.14`.
