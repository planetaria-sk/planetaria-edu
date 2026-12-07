# Asset registry

One JSON record per asset, named `<id>.json`, validated against
`asset-record.schema.json`. The rules are in `docs/standards/assets.md`.

An asset without a record is not used. A permission marked `unknown` that the intended use
depends on means the asset is not used.

| Record | Asset |
|---|---|
| `esahubble-heic1525a.json` | Hubble image composite on the page of Supernova Refsdal |
| `esahubble-heic0406a.json` | Hubble Ultra Deep Field on the page of the image cut-outs (SIM-015) |
| `nasa-tess-first-light-strip.json` | TESS first light, the strip of all four cameras, the published original (not stored here) |
| `nasa-tess-first-light-crop.json` | Cut-out of that image on the page of the transits in a star field (SIM-016) |
| `hyg-bright-extract.json` | Extract of the HYG star database (stars to magnitude 6.5), the shared catalogue of stars of the platform, first used by the page on angles on the sky (SIM-014) |
| `rahn-pleiades-m45.json` | Photograph of the Pleiades by Stephen Rahn (CC0, reduced copy) on the page of angles on the sky (SIM-014), region 3 |
| `ladder-moon.json` | Nearside of Earth's Moon as seen by the Clementine spacecraft (PIA00302) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-sun.json` | Sun's quiet corona, SDO AIA 171 A, 2013-04-09 (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-saturn.json` | Saturn, four years on (PIA11141, Cassini natural-colour mosaic, 2008-07-23) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-proxima.json` | New shot of Proxima Centauri, our nearest neighbour (potw1343a) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-betelgeuse.json` | Betelgeuse captured by ALMA (potw1726a) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-m101.json` | Pinwheel Galaxy (heic0602a) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-sn1994d.json` | Supernova 1994D in NGC 4526 (opo9919i) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-quasar3c273.json` | Quasar 3C 273 (opo0303a) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-jades.json` | JADES-GS-z14-0, pull-out of the NIRCam image (jades4) (reduced copy) on the page of the cosmic distance ladder (SIM-022) |
| `ladder-drawing-star.json` | Drawing of star, schematic on the page of the cosmic distance ladder (SIM-022) |
| `ladder-drawing-globular.json` | Drawing of globular, schematic on the page of the cosmic distance ladder (SIM-022) |
| `ladder-drawing-irregular.json` | Drawing of irregular, schematic on the page of the cosmic distance ladder (SIM-022) |
| `ladder-drawing-spiral.json` | Drawing of spiral, schematic on the page of the cosmic distance ladder (SIM-022) |
| `ladder-drawing-cluster.json` | Drawing of cluster, schematic on the page of the cosmic distance ladder (SIM-022) |
| `ladder-drawing-supernova.json` | Drawing of supernova, schematic on the page of the cosmic distance ladder (SIM-022) |
