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
