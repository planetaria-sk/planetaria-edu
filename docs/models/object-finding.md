# Finding objects on an image

Code: `site/lib/core/find-objects.js`. Used by SIM-015 (image cut-outs) and, with other values,
by SIM-016 (transits in a star field, see below). This is not a model of
a physical quantity: it is a simple, stated computation on the pixels of a picture.

## Method

1. **Brightness** of a pixel: the mean of its three colour channels, `(R + G + B) / 3`, from 0
   to 255, taken from the pixels as the browser decodes them (the file carries an sRGB profile).
2. **Local background:** the median brightness of each tile of 64 x 64 pixels (the last tile of
   a row or column may be narrower), interpolated bilinearly between the tile centres; outside
   the outermost centres the nearest tile holds. The median of an even number of values is the
   mean of the two middle ones.
3. **Object pixel:** brightness minus background is greater than the threshold of 25.
4. **Regions:** object pixels that touch by a side or a corner (8-connected). A region smaller
   than the minimum area of 40 pixels is dropped; so is a region that touches the edge of the
   image, since part of it may lie outside.
5. **Rank:** the sum over the region of the brightness above the background, highest first;
   ties by the top row, then the left column of the bounding box.

The page searches the displayed file at its full size of 1280 x 1280, shows the first 35
objects, and draws around each its bounding box with a margin of 4 pixels.

The page says this in Slovak: "Pozadie sa odhaduje z mediánov v štvorcoch 64 x 64 bodov a
medzi ich stredmi sa plynulo mení." and "Oblasti menšie ako 40 bodov a oblasti, ktoré sa
dotýkajú okraja snímky, sa vynechajú."

## The star field of SIM-016

SIM-016 calls the same function, unchanged, on its picture, a window of 500 x 500 pixels of the
first science image of TESS, with its own values: tiles of 64 pixels, a threshold of 110 and a
minimum area of 8 pixels. A star's position is the middle of its object's box. Which objects may
be chosen for the illustrated dimming is decided in `site/lib/core/star-field-state.js`: among
the first 40 by brightness, no other object of at least 25 % of their brightness closer than
8 pixels, at least 45 pixels from the edge, and the longer side of the box at most 9 pixels. Seven
stars are chosen, at least 75 pixels apart. What dims them, the scatter of their curves and the
variation of one of them are an illustration with made-up numbers, as are the
moon of one of the planets and the eruption of one of the stars; they are recorded in the
contract of epic E2.9 and in `SHAPES`, `CLASSES`, `SCATTER`, `MOON` with `moonShape`, and
`ERUPTION` of the same module.

The window and these values were chosen by looking at the results, not fixed beforehand: calm
areas of the image were found with a script that is not part of the repository, windows of
several sizes were rendered with the stars each would give, and the owner picked one by eye. The
number of ranks was left at 40 while the window grew, which favours brighter stars. The check
that a star is isolated sees only the objects found: fainter neighbours below the threshold are
not seen by it, and a close pair that the detection joins into a short box may pass as one star.
The second chosen star is a bright patch slightly drawn out to one side; enlarged it shows one
peak, and the picture does not show whether it is one star or a close blend. The page says that
the stars were picked for the demonstration and that nothing is claimed about them. A browser
test records the number of objects (211), of eligible ones (20) and the seven chosen stars; it is
a regression check, not an independent validation.

## Assumptions and simplifications

- The background changes little within a tile and objects cover less than half of a tile.
- Colour channels weigh equally. The picture is a processed colour composite, so "brightness"
  here is not a measured flux, magnitude or any other physical quantity.

## Limitations

- Neighbouring objects whose light overlaps above the threshold become one object.
- Faint and small objects are missed; the count depends on the threshold and the minimum area.
- A foreground star is not told apart from a galaxy; its diffraction spikes enlarge its box.
- One object with faint outer parts or separate bright knots may be cut small or split.
- The ranking favours large and bright regions and says nothing about distance or real size.
- JPEG compression changes pixel values slightly, and another decoder may give boxes that
  differ by a few pixels or a different count.
- Real surveys use far more elaborate methods (for example a model of the point spread
  function, noise estimates and the separation of blended objects).

## Validation

Unit tests on synthetic images whose content is known by construction: patches on a flat and
on a gradient background, patches below the minimum size or at the threshold, regions at the
edge, connectivity (side, corner, a gap of one pixel), the order and its ties, determinism.
For the real image a browser test records the number of objects and the first boxes, so that a
change of the image, of a parameter or of the decoding fails the gate. That record is a
regression check, not an independent validation.

## References

None: the method is elementary and is stated here in full.

## Slovak terminology

výrez (cut-out), knižnica výrezov (library of cut-outs), medián (median), súhvezdie Pec
(Fornax), Hubblovo ultrahlboké pole (Hubble Ultra Deep Field).
