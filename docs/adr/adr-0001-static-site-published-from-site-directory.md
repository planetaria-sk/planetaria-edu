# ADR-0001: Static site published from `site/` by GitHub Actions

## Status

Accepted - 2026-12-01 (owner approval of the repository architecture)

## Sources

Initial architecture review, 2026-12-01.

## Context

The platform must be a static website on GitHub Pages, served under a repository subpath,
with no backend. GitHub Pages can publish a branch folder (`/` or `/docs`) or an artifact
built by a workflow. The repository also needs a conventional `docs/` directory for
requirements, decisions and standards. The technology stack is not yet chosen, so a build
step may or may not appear later.

## Decision

We will keep the published site in `site/` and deploy it with a GitHub Actions workflow
that uploads that directory as the Pages artifact. `docs/` holds documentation only.

## Consequences

- Documentation and the published site cannot be confused.
- A later build step changes only the workflow, not the public URLs.
- All site URLs must be relative, because the site is served from a subpath.
- Publishing depends on the workflow; a failed run leaves the previous deployment live.
- The whole repository remains public regardless of what Pages serves.

## Addenda
