# Scientific standard

Status: Accepted 2026-12-01 - approved by the owner.

Scientific accuracy is the foundation of every Planetaria Edu resource. Simplifying is
encouraged; teaching something false is not. Accuracy should feel like a natural part of
the experience, not a burden of footnotes placed on the learner.

## 1. Models

1. Use a physically correct mathematical model wherever one is reasonably available.
   Geometry, orbital motion, light travel time, brightness and similar quantities are
   calculated, never drawn by eye and never produced by generative AI.
2. Models work in SI units internally. Conversion to display units happens at the edge.
3. Physical constants and reference data live in one module, each with its source and
   epoch. No constant is typed inline twice.
4. Every model has a page in `docs/models/` stating: equations, assumptions,
   simplifications, validity range, known limitations, references, and how it is validated.
5. A page whose kind is Illustration (section 4) may draw schematic geometry and timing
   where the correct model is beyond what the page teaches. It then says near the picture
   what is not calculated, shows no number taken from the drawing, and gives every real
   value as a cited fact. Rule 1 still holds for every page of the kind Scientific
   simulation.

## 2. Numbers on screen

1. A displayed value is computed by the same model, from the same state, that drives the
   picture. A number and a picture that can disagree is a defect.
2. Precision matches what the model supports. No false precision: a two-body approximation
   does not show six significant figures.
3. Units are always shown, separated from the value by a space.
4. **Two number formats, chosen by the visitor.** A decimal point (the default) or a decimal
   comma. Both use a space as the thousands separator, for example `1 234 567.891 km` or
   `1 234 567,891 km`; a comma or a point never separates thousands. This is an owner decision
   (2026-12-05, in place of one format with a decimal point, 2026-12-01). The format is a
   setting of the visitor, never derived from the language, the browser or the machine; it is
   never switched by locale. It is passed in explicitly, so that the same state and setting
   always give the same frame.
   - The separator is a narrow no-break space (U+202F), so a number never wraps across
     lines. Groups of three digits, counted from the decimal mark leftward; digits after the
     decimal mark are not grouped.
   - Four-digit integers are grouped as well (`1 234`), so that columns align.
   - In code, all numeric display goes through one shared formatter, which takes the format.

## 3. Scale honesty

1. Anything not drawn to scale is stated on the page, in plain words, near the picture.
2. Exaggeration must be justified by visibility and must not change a physical
   relationship. Planet sizes may be enlarged in an orbital diagram; orbital positions,
   relative speeds, periods and computed distances stay physically consistent.
3. Animation speed is a stated time scale (for example "1 s = 10 days"). Speed never
   changes silently in a way that would imply different physics.
4. Chart axes do not rescale automatically in a way that hides or invents a trend.

## 4. Kinds of content

Every picture, dataset and animation belongs to exactly one kind, and the page says which:

| Kind | Meaning |
|---|---|
| Authentic observation | Real data or imagery from a named instrument or archive |
| Scientific simulation | Output of a documented physical model |
| Illustration | A drawing that explains, with no claim to measurement |
| AI-generated illustration | Illustration produced with generative AI, labelled as such |

Illustrative data is never presented as an observation. Measurements are never invented.

## 5. Validation

1. Each important quantity is tested against an independent reference value: a published
   measurement, an ephemeris, a textbook worked example or an analytic limit.
2. Each such test records the reference value, its source, and a tolerance with a reason.
3. Conservation laws and limiting cases are tested where they apply (energy, angular
   momentum, equal areas in equal times, circular-orbit limits).
4. A model compared only with itself is not validated.

## 6. Sources

1. Every factual claim that is not common textbook knowledge has a reference.
2. Prefer primary sources and institutional archives. Record the URL and access date.
3. A reference that could not be opened and checked is marked UNVERIFIED, never cited as
   if it had been read.

## 7. Methods vocabulary

Keep four things distinct in all content: traditional computation (numerical models),
machine learning (pattern finding in data), autonomous systems (on-board decision making)
and generative AI (producing text, images or sound). They are not interchangeable words.

## 8. Where generative AI is welcome

Software development assistance, narration, translation drafts, illustration, visual
presentation and production support. Never as the source of a physical quantity, a
geometry, a measurement or a citation.
