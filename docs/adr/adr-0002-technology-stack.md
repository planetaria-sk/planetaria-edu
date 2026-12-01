# ADR-0002: Technology stack - plain ES modules, Canvas scenes, separate label layer

## Status

Accepted - 2026-12-01 (owner: "approved - looks good enough")

## Sources

`docs/requirements/platform.md`; review of `prototypes/2026-11-baseline/`; the standards in
`docs/standards/`.

## Context

The baseline is one minified script that draws seven simulations on a Canvas 2D element,
with text painted into the picture, wall-clock animation, physics mixed into drawing code,
and no tests. It proves the concepts and little else can be reused as code.

The platform must stay a static site with no backend (PL-2), keep models, state, time,
rendering, interface and localisation separate (PL-3), produce the same frame from the
same state for video export (PL-3.3, PL-5.2), offer Slovak, English and label-free
variants (PL-5.1), and be tested at the physics and browser level (PL-6).

Options considered:

1. **Patch the baseline in place.** Fastest first fix, but every requirement above fights
   the structure: no separable labels, no injected clock, nothing testable in isolation.
   Rejected.
2. **A UI framework with a bundler** (React, Svelte or similar). Good component model, but
   the simulations are drawing code, not form-heavy interfaces; a framework adds a build
   step, a dependency tree and upgrade work for little gain here. Rejected for now.
3. **Plain ES modules, no framework, no bundler.** The browser loads the source files
   directly. Chosen.

For drawing, SVG gives resolution-independent stills and easy text, but struggles with
thousands of stars and with the textured, lensed imagery of SIM-006. Canvas handles those
well but paints text into pixels.

## Decision

1. **Language and delivery.** Plain JavaScript ES modules, served as written. No
   framework, no bundler, no transpiler. The published site has zero runtime dependencies.
2. **Types.** JSDoc type annotations checked by the TypeScript compiler in check-only
   mode. Types without a build step.
3. **Scenes on Canvas 2D.** Each simulation draws its scene with a pure render function
   of (state, viewport) on a Canvas 2D context.
4. **Labels are a separate layer.** All text, labels, annotations and numeric panels are
   DOM elements positioned over or beside the canvas, fed from locale files. Nothing
   textual is painted into the scene. This single rule delivers Slovak, English and
   label-free output, crisp and accessible text, and stable numeric panels.
5. **Time.** One simulation clock module. Interactive pages advance it from animation
   frames; the frame renderer sets it to exact frame times. No other code reads time.
6. **Randomness.** One seeded generator module, passed explicitly.
7. **Development tools (not shipped):** Node, Vitest for unit and physics tests with
   coverage, Playwright for browser tests, screenshots and frame capture, ESLint and
   Prettier. ffmpeg assembles captured frames into video.
8. **Fonts** are self-hosted in the repository.

## Consequences

- Deployment stays a plain copy of `site/`; what is in the repository is what runs.
- Physics and core modules are ordinary modules, testable in Node without a browser.
- No bundler means no tree-shaking or minification. Acceptable at this size; revisit by
  addendum if load time becomes a problem.
- Without a component framework, shared interface pieces (controls, panels, sliders) are
  small hand-written modules. This needs discipline: one shared kit, no per-page copies.
- **Still SVG output is not delivered by this decision.** Stills are PNG captures at any
  resolution. If true vector stills are needed, a second drawing backend is added behind
  the same render functions, by addendum, when the first concrete need appears.
- Video is produced by capturing frames in a real browser, so interactive and rendered
  output cannot diverge.
- Adding any runtime dependency or build step later requires a new ADR or an addendum.

## Addenda

### 2026-12-01 - the owner's criteria for the stack

The owner confirmed that the choice of technology is open, provided the result looks
good, lets animators and video producers obtain real video footage from the simulations
when needed, and can be pushed and published on GitHub Pages, the simplest delivery
platform at present. A dedicated domain for the platform is likely later; if hosting then
allows more than GitHub Pages does, any limitation accepted here is revisited by addendum.
