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
