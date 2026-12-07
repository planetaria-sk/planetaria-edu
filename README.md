# Planetaria Edu

Otvorená vzdelávacia platforma o vesmíre: interaktívne simulácie, vedecky presné animácie
a vzdelávacie materiály z astronómie, astrofyziky, kozmológie, planetárnych vied
a kozmonautiky. Pre žiakov od 12 rokov, študentov, učiteľov a širokú verejnosť.

Projekt pripravuje občianske združenie Slovenské planetáriá, o. z. (Planetaria.sk).

## Na čom nám záleží

- **Vedecká presnosť.** Simulácie počítajú z fyzikálnych modelov. Čísla na obrazovke
  pochádzajú z toho istého modelu ako obraz.
- **Poctivé zobrazenie.** Vždy uvádzame, čo je skutočné pozorovanie, čo simulácia a čo
  ilustrácia, a čo nie je nakreslené v mierke.
- **Otvorenosť.** Softvér aj pôvodný obsah sú voľne dostupné na ďalšie použitie.

## Stav

Projekt je v príprave. Simulácie: **Komunikácia Zem - Mars**
(`site/simulations/earth-mars-communication/`), **Cesta na Mars a štartovacie okná**
(`site/simulations/hohmann-transfer/`), **Druhý Keplerov zákon**
(`site/simulations/kepler-second-law/`), **Supernova Refsdal**
(`site/simulations/supernova-refsdal/`), ktorá je označená ako ilustrácia, **Zdanlivý spätný
pohyb Marsu** (`site/simulations/mars-retrograde-motion/`), **Od snímky ku knižnici
objektov** (`site/simulations/image-cutouts/`), **Geocentrický a heliocentrický model**
(`site/simulations/geocentric-heliocentric/`) so scénami o slučke Marsu a o fázach Venuše,
**Rotačné krivky galaxií** (`site/simulations/galaxy-rotation-curves/`), **Newtonova hora**
(`site/simulations/newton-cannon/`), **Prechody planét** (`site/simulations/planetary-transits/`),
**Cefeidy a vzdialenosť** (`site/simulations/cepheids-and-distance/`), **Gravitačná šošovka**
(`site/simulations/gravitational-lens/`), **Jupiterove mesiace**
(`site/simulations/jupiter-moons/`), **Paralaxa hviezd**
(`site/simulations/stellar-parallax/`) a **Od hviezdneho poľa k exoplanéte**
(`site/simulations/star-field-transits/`), kde je na skutočnej snímke pridaná ilustrácia.
Pribudli aj **Uhly na oblohe** (`site/simulations/angles-on-the-sky/`) a **Rebrík kozmických vzdialeností** (`site/simulations/cosmic-distance-ladder/`).
Ďalšie pribudnú postupne.

## Licencia

- Softvér: [MIT](LICENSE).
- Pôvodný vzdelávací obsah: [CC BY 4.0](LICENSE-CONTENT.md).
- Materiály tretích strán majú vlastné licencie, uvedené pri každom z nich.

---

## For developers (English)

A static site published with GitHub Pages from `site/`. No backend, no accounts, no keys.

| Path | Purpose |
|---|---|
| `site/` | The published website |
| `docs/standards/` | Binding standards: scientific, visual, localisation, assets |
| `docs/adr/` | Architecture decision records |
| `docs/requirements/` | Requirements |
| `docs/models/` | Documentation of each scientific model |
| `assets/registry/` | Provenance and licence record for every asset |
| `.planning/` | Workflow, milestones, backlog and work contracts |
| `prototypes/` | Frozen, unvalidated early prototypes kept as a reference; not published |
| `CLAUDE.md` | Engineering rules for AI-assisted development |

### Install, test and serve locally

Requires the Node version in `.nvmrc` (also `engines` in `package.json`).

```
npm ci                                  # install the development tools
npx playwright install chromium         # the browser the browser tests run in
bash scripts/test-all.sh                # the full gate (same commands as CI)
```

Single steps: `npx vitest run` (unit tests), `npx playwright test` (browser tests),
`npx eslint .`, `npx prettier --check .`, `npx tsc --noEmit -p tsconfig.json`.
The launch-window table the page reads is regenerated with `node scripts/generate-launch-windows.js`.
Screenshots for review are captured on demand with `CAPTURE=1 npx playwright test`; they land
in `tests/browser/screenshots/` (not tracked).

The site is static: there is no build step. To look at it, serve the repository with the
test server (Node built-ins only), from the repository root:

| Preview | Command | Open |
|---|---|---|
| Root | `node tests/server/serve.js 4173` | `http://127.0.0.1:4173/site/`, `http://127.0.0.1:4173/site/simulations/earth-mars-communication/`, `http://127.0.0.1:4173/site/simulations/hohmann-transfer/`, `http://127.0.0.1:4173/site/simulations/kepler-second-law/`, `http://127.0.0.1:4173/site/simulations/newton-cannon/`, `http://127.0.0.1:4173/site/simulations/planetary-transits/`, `http://127.0.0.1:4173/site/simulations/supernova-refsdal/`, `http://127.0.0.1:4173/site/simulations/cepheids-and-distance/`, `http://127.0.0.1:4173/site/simulations/gravitational-lens/`, `http://127.0.0.1:4173/site/simulations/geocentric-heliocentric/`, `http://127.0.0.1:4173/site/simulations/mars-retrograde-motion/`, `http://127.0.0.1:4173/site/simulations/jupiter-moons/`, `http://127.0.0.1:4173/site/simulations/angles-on-the-sky/`, `http://127.0.0.1:4173/site/simulations/galaxy-rotation-curves/`, `http://127.0.0.1:4173/site/simulations/stellar-parallax/`, `http://127.0.0.1:4173/site/simulations/image-cutouts/`, `http://127.0.0.1:4173/site/simulations/star-field-transits/`, `http://127.0.0.1:4173/site/simulations/cosmic-distance-ladder/` and, for the interface kit showcase, `http://127.0.0.1:4173/tests/showcase/index.html` |
| Subpath, like GitHub Pages | `node tests/server/serve.js 4174 /sub/path/` | `http://127.0.0.1:4174/sub/path/site/`, `http://127.0.0.1:4174/sub/path/site/simulations/earth-mars-communication/`, `http://127.0.0.1:4174/sub/path/site/simulations/hohmann-transfer/`, `http://127.0.0.1:4174/sub/path/site/simulations/kepler-second-law/`, `http://127.0.0.1:4174/sub/path/site/simulations/newton-cannon/`, `http://127.0.0.1:4174/sub/path/site/simulations/planetary-transits/`, `http://127.0.0.1:4174/sub/path/site/simulations/supernova-refsdal/`, `http://127.0.0.1:4174/sub/path/site/simulations/cepheids-and-distance/`, `http://127.0.0.1:4174/sub/path/site/simulations/gravitational-lens/`, `http://127.0.0.1:4174/sub/path/site/simulations/geocentric-heliocentric/`, `http://127.0.0.1:4174/sub/path/site/simulations/mars-retrograde-motion/`, `http://127.0.0.1:4174/sub/path/site/simulations/jupiter-moons/`, `http://127.0.0.1:4174/sub/path/site/simulations/angles-on-the-sky/`, `http://127.0.0.1:4174/sub/path/site/simulations/galaxy-rotation-curves/`, `http://127.0.0.1:4174/sub/path/site/simulations/stellar-parallax/`, `http://127.0.0.1:4174/sub/path/site/simulations/image-cutouts/`, `http://127.0.0.1:4174/sub/path/site/simulations/star-field-transits/`, `http://127.0.0.1:4174/sub/path/site/simulations/cosmic-distance-ladder/` and `http://127.0.0.1:4174/sub/path/tests/showcase/` |

Ports 4173 and 4174 are for manual preview. The browser tests start their own servers, so a
running preview never collides with the gate: on 4373 and 4374 in a checkout in a directory
named `planetaria-edu`, and elsewhere on a pair from 4400 to 4999 derived from the directory
name (`tests/browser/ports.js`). `PLANETARIA_TEST_ROOT_PORT` and
`PLANETARIA_TEST_SUBPATH_PORT` override them. Appending `?end=4` to the
showcase address shortens its clock to 4 seconds. The showcase is a test fixture: it is not
part of the published site.

See [CONTRIBUTING.md](CONTRIBUTING.md).
