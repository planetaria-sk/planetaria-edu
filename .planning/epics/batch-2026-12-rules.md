# Batch rules for the six simulations of December 2026

Status: APPROVED by the owner, 2026-12-04, as a stated exception to `.planning/WORKFLOW.md`
for the epics listed here and no others.

Epics: E1.5 Newton's cannon (SIM-004), E1.6 planetary transits (SIM-005), E1.7 Cepheids and
distance (SIM-007), E2.1 gravitational lens (SIM-008), E2.3 Jupiter's moons (SIM-011), E2.4
galaxy rotation curves (SIM-012).

The owner wants these six built without waiting for him at each step. Each contract carries
the decisions that a first owner STOP would have asked for. Everything in `CLAUDE.md` and
`.planning/WORKFLOW.md` holds unless this file says otherwise.

## The complete gate, from 2026-12-05 (owner)

From 2026-12-05 the complete gate runs only in the integrating session, once per batch of
finished pieces. Building sessions neither push CI branches nor wait for runs. This replaces
rule 4 below and the CI run named in rule 5; the rest of rule 3 and of rule 5 holds. Nothing is
merged without a green run of the tree that is merged.

## What changes

1. **No stop for the blueprint.** The contract and its requirement file are the approved
   blueprint. Where a contract says "decide and record", you decide by the stated rule,
   write the decision and its reason into the contract's amendments, and go on.
2. **No waiting at the screenshot checkpoint.** When the page is complete you capture its
   states, write your own review against the contract (what passes, what fails, what looks
   weak), fix what you can, and go on to the handoff. The owner reviews the captures later.
3. **Checks before each commit**, each as a separate command, never chained with the
   commit: `npx prettier --check .`, `npx eslint .`, `npx tsc --noEmit -p tsconfig.json`,
   `npx vitest run --coverage`, and the browser tests of your own page and of the shared
   files you touched (the landing and reserved-page specs when you change those). You do
   NOT run `bash scripts/test-all.sh` or the whole Playwright suite on this machine.
4. **The complete gate runs once, in CI**, on your squashed commit. Nothing is merged
   without a green run of the tree that is merged.
5. **You stop once: at the handoff**, with the page built, reviewed by you, audited by a
   fresh read-only agent, and with CI run if your kickoff grants the push of your CI
   branch. You do not merge. The owner reviews, then gives the word to merge.

## What does not change

- No product code without a failing test first; one commit per logical unit.
- Never invent a scientific value, a date, a source or a licence. A fact you cannot open
  and quote is left out, and the page is built without it.
- A third-party asset needs its registry record and terms read on its own page. If the
  terms cannot be read or do not permit the use, use the fallback the contract names; if
  it names none, link out and embed nothing.
- No session link, no trailer, no private material, in any commit or tracked file.
- You work only in your own worktree. You never touch another worktree or the primary
  checkout, and you never run tests in the primary checkout.
- Never `git config core.hooksPath`, never `rm -rf`, alone or inside a chain: both are
  denied and block the whole command. Keep commands separate or in short chains.

## When to stop early

Stop at once, with a clear report of what you tried, and do not work around it, when:

- a command is refused by the permission system;
- the requirement cannot be met as written and the contract names no fallback;
- a model's accuracy is not good enough for what the page must show;
- the page would have to claim something you cannot source;
- another session's files would have to change.

A stop costs the owner a night. Before stopping, check that the contract does not already
answer the question. After stopping, do not start on something else.

## Layout (owner, 2026-12-04)

- **One picture:** follow Kepler's second law. The picture alone on the left, as large as
  the module allows; on the right, from the top, the controls and the panel of values;
  the explanation and sources full width below. Read that page's `page.css` and use its
  proportions and breakpoints.
- **Several views:** follow the geocentric and heliocentric page. The views in the left
  columns, each with what belongs to it directly under it; controls and values in the
  right column; the explanation full width below.
- The module fits 1440x900 and 1024x768 without scrolling, with and without reduced
  motion. Below 1024 px everything stacks: picture or views, controls, values, explanation.
- The blocks are visually distinct, with the panel borders, headings and spacing of the
  shared styles. Layout code stays in the page's own stylesheet.

## Labels

A label keeps one fixed position relative to the thing it names for the whole run
(PL-4.7). It never changes sides or jumps. Labels may overlap for a moment.

## Shared files and merging

Each epic replaces a reserved page: it removes its entry from the reserved list, moves the
home page link to "Simulácie", and updates the counts in the reserved-page and landing
tests. Several sessions do this at once. Keep your change to each shared file to your own
entry. Before your squash, bring current `main` into your branch with a merge commit and
keep every other session's entries beside yours.

## The handoff

One report, complete enough to be read without the session: where the page can be viewed
locally; the captures with their paths; your self-review; the validation table with
measured values; every decision you made under rule 1, with its reason; every fact or
asset left out and why; every string; the audit's findings and what you did about each;
the checks you ran; the CI result if run; and the list of every commit a push of your CI
branch made or would make public.
