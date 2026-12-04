# Visual and interaction standard

Status: Accepted 2026-12-01 - approved by the owner. Detailed per-simulation requirements
are added when the existing prototypes and their feedback are imported.

The applications should feel like polished scientific teaching tools, not programming demos.

## Required

1. **Background.** Dark astronomical backgrounds for visualisations.
2. **Typography.** Clean, legible type. Fonts are self-hosted; none are loaded from a
   third-party host.
3. **Numeric panels.** Values use tabular numerals and reserved widths. A changing number
   never moves, resizes or reflows anything around it.
4. **Units and formats.** Consistent across the whole site (see `i18n.md`).
5. **Layout.** Responsive from a 390 px phone to a wide desktop. The visualisation keeps
   priority; controls never cover the subject.
6. **Controls.** Every animated simulation offers start, pause, resume and reset. Reset
   restores the exact initial state. Sliders show their value and unit. Every simulation has
   a control that shows or hides the labels on the stage; they are shown by default and
   reset restores them. A label keeps one fixed position relative to the thing it names for
   the whole run and never moves to avoid anything; labels may overlap for a moment (PL-4.7).
7. **Motion.** Smooth and physically meaningful, at a stated time scale.
8. **Colour.** Colour conventions carry meaning and stay consistent across simulations.
   Information is never conveyed by colour alone.
9. **Framing.** The camera shows the whole trajectory that matters. Nothing the learner
   needs is clipped at any supported size.
10. **Objects.** Astronomical bodies look plausible for what they are, within the scale
    rules of the scientific standard.
11. **Star fields.** Illustrative star fields come from a seeded pseudorandom generator
    with a natural-looking distribution. The seed is fixed so every render is identical.
12. **Accessibility.** Keyboard-operable controls, visible focus, sufficient contrast,
    and respect for the reduced-motion preference.

## Forbidden

- Layout shift when numbers change.
- Diagonal lines, grids or repeating patterns in star fields.
- Clipped trajectories.
- Arbitrary speed changes that imply incorrect physics.
- Visual clutter that does not teach anything.
- Automatic chart rescaling that misleads.
- Decorative geometry generated independently of the model and contradicting it.

## Output variants

Where it makes sense, one model and one renderer serve: the interactive page, a standalone
animation, video frames, a still SVG or PNG, a Slovak version, an English version, and a
version with no text labels. Text is therefore never baked into the geometry: labels are a
separate, switchable, localisable layer.
