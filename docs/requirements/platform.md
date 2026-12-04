# Platform requirements

Status: Accepted 2026-12-01 - approved by the owner.

PROTECTED: no session modifies this file without the owner's explicit instruction. Where an
accepted ADR and a requirement conflict, the ADR wins. The standards in `docs/standards/`
are part of the requirements; this file adds what they do not already say.

## PL-1 Purpose and audience

- PL-1.1 A public, open-source collection of interactive simulations, scientifically
  accurate animations, articles and teaching resources in astronomy, astrophysics,
  cosmology, planetary science, astronautics, related physics, the history of discovery,
  and scientific methods.
- PL-1.2 Audience: about 12 years and older, secondary school students, teachers and the
  general public. More advanced material must be accommodated later.
- PL-1.3 Slovak first. English and other languages can be added without changing any
  scientific model.

## PL-2 Hosting and dependencies

- PL-2.1 Static site on GitHub Pages, working under a repository subpath (ADR-0001).
- PL-2.2 No backend, no authentication, no API keys, no mandatory paid service.
- PL-2.3 No unnecessary external dependency. No framework rewrite of the baseline without
  an accepted ADR; the stack is chosen for maintainability, scientific correctness,
  reusability, visual quality, development efficiency, testing, performance,
  accessibility, video rendering, deployment simplicity and long-term scalability.

## PL-3 Architecture

- PL-3.1 Separate: scientific models, simulation state, time progression, rendering, user
  interface, localisation, asset management (see `CLAUDE.md`).
- PL-3.2 One model drives both the picture and every displayed quantity.
- PL-3.3 Time comes from one frame-rate-independent simulation clock. The same state
  produces the same frame on any machine at any frame rate.
- PL-3.4 Shared components across simulations: numeric panels, playback controls, sliders,
  seeded star and galaxy fields, formatting.
- PL-3.5 Each simulation has a stable identifier (`SIM-nnn`) and its own page under
  `site/simulations/<slug>/`.

## PL-4 Shared interaction

- PL-4.1 Shared controls: play, pause, resume, reset and scrub (drag through time).
- PL-4.2 Reset restores ALL state exactly: time, parameters, overlays, camera.
- PL-4.3 Every readout of values (time, distance, signal travel time, response time and
  the like) sits in a fixed-width table or grid with tabular numerals, so that nothing
  floats or resizes as values change. Units and precision are consistent across the
  platform. The look and feel of the baseline's readout area is the starting point.
- PL-4.4 Supported viewports, each tested: 1440x900, 1024x768, 768x1024, 390x844.
- PL-4.5 Illustrative star and galaxy fields are seeded pseudorandom, with no diagonal
  lines or repeating patterns. Authentic scientific data is never altered to randomise it.
- PL-4.6 Every simulation has a control that shows or hides the labels on the stage; labels
  are shown by default and reset restores them. (Added by owner instruction, 2026-12-03.)
- PL-4.7 A label keeps one fixed position relative to the thing it names for the whole
  run. It never changes sides or jumps to avoid another label, a line or a body. Labels
  may overlap for a moment; the label switch (PL-4.6) lets the learner hide them. The
  fixed position of each label is chosen in the blueprint so that the default state
  reads clearly. (Added by owner instruction, 2026-12-04.)

## PL-5 Output formats

- PL-5.1 Where appropriate, the same model and renderer produce: the interactive page, a
  standalone animation, video frames, a still SVG or PNG, a Slovak version, an English
  version, and a version without text labels.
- PL-5.2 Frame-by-frame deterministic rendering for video. Provisional targets: 16:9,
  4K master, 1080p distribution, 30 or 60 fps.
- PL-5.3 No output is described as a finished video unless it was rendered and inspected.

## PL-6 Testing

- PL-6.1 Physics tests against independent reference values (scientific standard,
  section 5), including the edge cases of each model.
- PL-6.2 Browser tests per simulation: no console errors; navigation; subpath hosting;
  every control and slider; play, pause, resume, reset, scrub; stable numeric layout;
  responsive behaviour at the four viewports; trajectory framing.
- PL-6.3 Screenshots of the actually rendered pages are produced and inspected.
- PL-6.4 Results are reported as they are, failures included.

## PL-7 Baseline

- PL-7.1 `prototypes/2026-11-baseline/` shows the visual concept and interactions of the
  seven first simulations. Good existing behaviour and look are preserved in the rebuild;
  its defects are not.
- PL-7.2 The baseline is unvalidated. No number, constant or formula is taken from it
  without independent verification.

## PL-8 Catalogue

- PL-8.1 First seven simulations: `simulations/sim-001` to `sim-007` in this directory.
- PL-8.2 Later candidates, not yet required: gravitational lens (light paths in 3D);
  geocentric and heliocentric models with retrograde motion; Jupiter's moons as Galileo
  saw them night by night; galaxy rotation curves; angular size in the distant universe;
  resolution and the point spread function.
- PL-8.3 The source code is public and may be shown to anyone.
