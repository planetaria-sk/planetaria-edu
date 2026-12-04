# SIM-015 Od snímky ku knižnici objektov (From an image to a library of objects)

Status: PROPOSED 2026-12-04 - pending owner approval.

PROTECTED: no session modifies this file without the owner's explicit instruction. Platform-wide
requirements (`../platform.md`) and the standards in `docs/standards/` apply in addition.

Slug: `image-cutouts` (proposed; an address is permanent once the owner approves it) ·
Baseline mode: none

Kind of content: Authentic observation with a computed selection. The picture is a real
deep-field image from the Hubble Space Telescope with a verified licence. The objects that
the page marks are found on that picture by a simple, documented computation that runs on
its pixels. The page says that real surveys use more elaborate methods.

## Learning goal

A single deep image of the sky holds thousands of galaxies. To study them, astronomers
first find the individual objects and cut each one out as its own small picture. These
cut-outs form a library that people and computer programs can then sort, compare and
classify. This is the step that turns a picture into data.

## Requirements

- SIM-015.1 The stage shows one authentic deep-field image from the Hubble Space
  Telescope, with its credit and licence beside it and a registry record (asset standard).
  The preferred picture is a Hubble Ultra Deep Field image published by ESA/Hubble; the
  exact image and its licence wording are confirmed at the first owner STOP.
- SIM-015.2 A button, "Nájsť objekty na ďalšie štúdium", marks objects on the image with
  rectangles that appear one after another. A rectangle is the computed bounding box of an
  object, with a small margin. The marking does not rely on colour alone: each rectangle
  carries a number.
- SIM-015.3 The objects are found by a pure function on the pixels of the displayed
  image: brightness above the local background by a stated threshold, grouped into
  connected regions, filtered by a stated minimum size, and ranked. The same image always
  gives the same objects in the same order. The method, its parameters and its limits are
  documented in `docs/models/`. No object position is typed by hand.
- SIM-015.4 The page shows a stated number of the highest-ranked objects (proposed: about
  24), so that the picture stays readable. It says how many objects the computation found
  in all and that only the first ones are shown.
- SIM-015.5 A second button, "Uložiť výrezy do knižnice", makes a copy of the image inside
  each rectangle travel from its place on the image to a free place in a library panel
  beside the image. The cut-out is the real pixels of the image, not a drawing.
- SIM-015.6 The library is a grid of cut-outs of one common display size, each with the
  number of its rectangle. Choosing a cut-out highlights its rectangle on the image, and
  choosing a rectangle highlights its cut-out. This works by pointer and by keyboard.
- SIM-015.7 Reset returns the page to the plain image and an empty library. The order of
  the steps is enforced: the second button is enabled only after the first step has ended.
- SIM-015.8 Honesty near the picture: the image is a real observation; the objects are
  found by a simple brightness threshold computed on this page; the page does not use
  machine learning; real surveys use more elaborate methods and far larger archives. Any
  number about real archives or surveys is a cited fact with its source.
- SIM-015.9 The explanation says in plain words what a cut-out is and why it is made, and
  what a library of cut-outs is used for: comparison, classification, and the search for
  unusual objects by people and by computer programs. Statements about real projects carry
  sources.
- SIM-015.10 A stretched or enlarged cut-out is said to be enlarged. A faint object is not
  brightened in its cut-out unless the page says so and applies one stated rule to all.
- SIM-015.11 The label switch (PL-4.6) shows and hides the numbers on the rectangles and
  in the library. Keyboard operation of every control. With reduced motion the rectangles
  and the cut-outs appear at once.
- SIM-015.12 The page is a stepped demonstration, not a simulation in time. It has no time
  scale and no scrub control; this is a recorded exception to PL-4.1, and the page needs
  none of the time controls.
- SIM-015.13 The image file respects the repository's size limit. If the full-resolution
  picture is too large, a smaller published size is used and the page links to the
  original.

## Reference values for validation

| Quantity | Expected | Note |
|---|---|---|
| Synthetic image with known bright patches on a flat background | exactly those patches, with their bounding boxes | unit test of the detection function |
| Synthetic image with a gradient background | patches still found, background not | local background |
| Patches below the minimum size or below the threshold | not reported | |
| Two touching patches | one region; two separated by one background pixel: two regions | connectivity rule stated |
| Order of the objects | stable and identical on every run | determinism |
| The real image | the count and the first boxes recorded in a test, so that a change of the image or of a parameter fails the gate | |
| Each cut-out | pixel-identical to the region of the image inside its rectangle | browser test |

## Open points

- The address `image-cutouts` and the title need the owner's approval.
- The exact image, the threshold, the minimum size and the number of objects shown.
  Proposed at the first owner STOP, with a capture of the result.
- A later step that sorts the library into groups (for example by size or colour) is not
  part of this requirement.
