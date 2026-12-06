# Chore c11: slow unit tests

Contract status: APPROVED 2026-12-06 by the owner, as written. Amended 2026-12-06 by the owner
(see below).

## Why

CI on `main` was red after the push of v0.0.19 (run 47686529014 on 1426348, and the run on the
tag): one unit test, "gives every option of a group the same time axis when the common axis is
asked for" in `tests/unit/core/transit-state.test.js`, took 5534 ms against the limit of 5 s. It
did not fail on a value. Other files were slow in the same run (`transit-scene` 16.9 s,
`star-field-state` 10.3 s, `kepler-scene` 6.9 s, `transit-state` 11.6 s). The site is unaffected.

## Scope

Make the slow unit tests fast by changing what a test asks for, or by removing real waste in the
code under test; not by a longer timeout, a skip or a retry. Every assertion keeps its meaning
and its tolerance. Coverage stays at 100 % lines on `site/lib/physics/` and `site/lib/core/`.
Look once at `tests/unit` as a whole for the same pattern; fix what is cheap, put the rest in
the backlog. In `docs/requirements/simulations/sim-007-cepheids-and-distance.md`, by the owner's
instruction, the header's "amended" line lists point .11 (nothing else in that file).

Aim, measured with coverage on an idle machine, as CI runs the tests: no unit test above 1 s,
no unit test file above 5 s; where a test cannot meet it without losing meaning, an explicit
limit with the reason. Amended by the owner: the times that count are those with coverage; the
physics code is not changed (no real waste was found in it).

## What was found

- The machine is about four times faster than CI with coverage: `transit-state` takes 2.9 s here
  with coverage and its slowest test 1.3 s; on CI that test took 5.5 s.
- A curve of the ring systems costs about 0.1 ms a point and 2400 points: 0.25 s without coverage
  and 0.6 to 1.3 s with it, for each of Saturn, Saturn with rings and the model ring, each time
  a test asks for a new combination of axis and rings. This is the model at work, not waste.
  The tests that touched every option in one test paid for all of them in one test.
- Per-point `expect` calls over the 2400 points of a curve, in loops of options and sizes.
- `crossesItself` of `area-morph.test.js` compared every pair of the 700 sides of an outline.
- The brute-force scan of the launch windows costs about 3 ms a date with coverage; it takes the
  Earth and Mars again for each of 351 flight times.
- `session-links.test.js` makes a scratch git repository and runs the guard script in it for
  each test: about 0.3 s a test by the start-up of the scripts, 24 tests in one file.

## What was changed (tests only)

See the report of the session for each test, before and after. In short: states built once and
read by several assertions; one test per option where a test went over every option; one
assertion per curve in place of one per point; the self-crossing check swept by x; the brute
force helper taking the Earth once per departure and Mars once per arrival; the sweeps of the
launch windows cut into parts, each a test, in files that run side by side; the session-link
tests cut into three files with their helper in `tests/unit/_helpers/guard-repository.js`.

## Tests with an explicit limit

- `launch-windows-limit.test.js`, "is below the limit every day, and no flight comes within 3
  deg of the Sun": 1983 departures flown day by day, one number for the whole sweep (the nearest
  approach to the Sun), so it is not cut. 3.3 s with coverage on an idle machine; its own limit is
  240 s.
- `launch-windows.test.js`, "is what the model finds, and the generator writes exactly the
  committed file": one search of 50 years. 1.6 s with coverage; its own limit is 240 s.

## Acceptance criteria

- [x] No unit test above 1 s with coverage on an idle machine, except the two above.
- [x] No unit test file above 5 s with coverage on an idle machine.
- [x] Every assertion kept in meaning and tolerance; each changed test listed in the report.
- [x] Coverage 100 % lines on physics and core.
- [x] The header of SIM-007 lists point .11.
- [ ] The complete gate green in CI.

## Status

2026-12-06: built on `ci/release-1.0.0`.
