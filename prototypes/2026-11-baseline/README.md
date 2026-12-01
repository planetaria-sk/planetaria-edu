# Prototype baseline (November 2026)

The first working prototypes of seven simulations, kept as a frozen reference for the
rebuild. They are **unvalidated**: known to contain scientific, visual and usability
defects, and not part of the published site.

| Mode | Page |
|---|---|
| Earth-Mars communication | `simulations/earth-mars-communication/` |
| Hohmann transfer | `simulations/hohmann-transfer/` |
| Kepler's second law | `simulations/kepler-laws/` |
| Newton's cannon | `simulations/newton-cannon/` |
| Planetary transits | `simulations/planetary-transits/` |
| Supernova Refsdal | `simulations/supernova-refsdal/` |
| Cepheids and distance | `simulations/cepheid-variables/` |

All seven share one minified script, `js/sim.js`, drawing on a Canvas 2D element; each
entry page only selects the mode.

## Run locally

```
python3 -m http.server 8000 --directory prototypes/2026-11-baseline
```

## Rules

- **Frozen.** Never edited, never fixed in place. Improvements are built new under `site/`
  through a contract.
- **Reference only.** It shows the intended visual concept and interactions worth
  preserving. It is not a source of physics, constants or numbers: those come from
  documented, tested models (`docs/standards/scientific.md`).
- **Not published.** It lives outside `site/` and is never linked from it.
- **Exempt from the standards** (formatting, language rules, structure), because it is
  imported verbatim for provenance.

Provenance: generated with AI assistance in November 2026 for Planetaria.sk and imported
unchanged on 2026-12-01. Licensed with the rest of the software under MIT.
