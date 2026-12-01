# Contributing

Thank you for your interest. The project is in its foundation phase: the technology stack
and tooling are not fixed yet, so code contributions are not being merged at the moment.
Corrections are always welcome, especially of scientific errors and Slovak language.

## Reporting a problem

Open an issue describing what you saw, what you expected, and for a scientific error, a
source for the correct value or statement.

## Ground rules

- Scientific accuracy first: see `docs/standards/scientific.md`.
- Every asset needs provenance and a verified licence: see `docs/standards/assets.md`.
- User-facing text is Slovak first; code and technical documents are in English.
- By contributing you agree that software is licensed under MIT and original content
  under CC BY 4.0 (see `LICENSE`, `LICENSE-CONTENT.md`).

## How this project is developed

Development is AI-assisted under human review. The rules sessions follow are in
`CLAUDE.md` and `.planning/WORKFLOW.md`; each piece of work has a written contract in
`.planning/` and is reviewed against it before merging.

## Maintainers: one-time setup per clone

```
bash scripts/setup-hooks.sh
```

This enables commit and push guards (file size, organisation checks). The guards expect
organisation files that exist only on maintainers' machines; outside contributors do not
need them, since their changes arrive through pull requests.
