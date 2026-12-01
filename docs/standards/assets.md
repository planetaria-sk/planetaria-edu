# Asset, source and licensing standard

Status: PROPOSED 2026-12-01 - pending owner approval.

Every image, video, dataset, sound and font used on the platform has documented provenance.
No asset is used without a registry record. No third-party asset is used without a licence
verified for that specific asset.

## Asset classes

| Class | Meaning |
|---|---|
| `third-party-authentic` | Unmodified scientific material from another institution or author |
| `third-party-adapted` | Third-party material that we cropped, translated, annotated or animated |
| `original` | Created by Planetaria.sk |
| `ai-generated` | Illustrative content produced with generative AI, always labelled |

## The registry

One record per asset in `assets/registry/`, validated against
`assets/registry/asset-record.schema.json`. Fields:

- `id` - unique, stable identifier (`<source>-<short-name>`, lowercase, hyphens).
- `title`, `class`, `kind` (image, video, dataset, audio, font, illustration).
- `institution`, `author`.
- `source_url` (the page describing the asset) and `download_url` (the file itself).
- `citation` - the scientific citation, where one exists.
- `attribution` - the exact credit line required, verbatim.
- `licence` - name and URL of the licence or usage policy that applies to THIS asset.
- `permissions` - one explicit answer each (yes / no / with-conditions / unknown) for:
  educational use, promotional use, modification, localisation, animation, public
  redistribution.
- `restrictions` - conditions, excluded uses, people or logos shown, outstanding permission
  requests.
- `verified` - date and name of who checked the licence at the source.
- `file` - path in this repository, or the storage tier and checksum when held elsewhere.
- `derived_from` - for adapted assets, the `id` of the original.

`unknown` in any permission the intended use depends on means the asset is not used.

## Licence rules

1. Licences are verified per asset. Material from NASA, ESA, ESO, JAXA and other
   institutions does not share one blanket policy; individual images can carry different
   terms, third-party rights or restrictions on logos and people.
2. A share-alike licence on a source (for example CC BY-SA) carries over to our adaptation
   of it. Such adaptations are licensed accordingly, not under the repository default.
3. Mandatory credit and copyright notices are always preserved, including in localised
   and label-free variants.
4. Repository licences apply to original material only: MIT for software, CC BY 4.0 for
   original educational content (see `LICENSE`, `LICENSE-CONTENT.md`). They never apply to
   third-party assets.

## Storage tiers

| Tier | What | Where |
|---|---|---|
| Source | Code, locale files, registry records, documentation | This repository |
| Public distribution assets | Optimised images, small data files | `site/assets/`, 2 MB per file limit enforced by the commit guard |
| Scientific datasets | Raw archive data | Not stored: fetched by script from the original archive, with a recorded checksum |
| Originals and production files | Third-party originals, project sources, intermediate renders | Outside git, in local production storage, listed by checksum in the registry |
| Masters | High-resolution video and image masters | Outside git; published through video platforms or release downloads |

Git LFS and paid storage are not used. Changing that needs an ADR and the owner's approval.
