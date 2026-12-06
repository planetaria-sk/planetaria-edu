# Chore c9: the number format as a setting of the visitor, groundwork

Contract status: APPROVED 2026-12-05 by the owner, as written.

## Scope

Owner decision of 2026-12-05: the number format becomes a site setting of the visitor (decimal
point or decimal comma), default the decimal point as today, kept in the visitor's browser only.
The switch itself comes later with the new site shell. This chore does the groundwork and
changes nothing a visitor sees.

1. **The standard.** By the owner's instruction, in `docs/standards/scientific.md` section 2,
   item 4: the format is no longer fixed. Two formats exist: decimal point (the default) and
   decimal comma; both use the narrow no-break space (U+202F) as thousands separator and all
   the other rules of that item. The format is a setting of the visitor, never derived from
   the language, the browser or the machine; it is passed in explicitly so that the same state
   and setting always give the same frame. Adjust the matching sentence in
   `docs/standards/i18n.md`. Nothing else in either file.
2. **The formatter.** The one shared number formatter takes the format as an explicit option
   with the decimal point as default, and nothing else formats numbers. Pure, tested for both
   formats: integers, decimals, negatives, grouping, the minus sign, values with units,
   ranges, percentages, exponents if any page uses them.
3. **Every displayed number goes through it.** Find every number that is written directly into
   a locale string, a page, a renderer or a label and reaches the screen, on all published
   pages, the home page and the reserved-page template, and route it through the formatter by
   a placeholder. Counts of things, years, dates, version numbers, catalogue designations and
   names (51.6 as part of a name, "Mach 10", "SIM-014", "1 euro") are not measured values:
   list the categories left alone and why. Quoted source sentences stay as the source wrote
   them.
4. **The setting's plumbing, without a control:** one small module that reads and writes the
   choice in the browser's local storage under a stated key, with the default when nothing is
   stored or storage is unavailable, and hands it to each page at start. No control is added
   to any page. A test page state or a query parameter for tests is acceptable if one is
   needed to exercise the comma format in the browser tests; say what was chosen.
5. **Proof.** For every published page: a browser test that, with the comma format set, no
   measured value on the page (panel, labels, explanation) shows a decimal point, and with the
   default nothing changed from today. The existing tests pass unchanged with the default; a
   test that must change because it pinned a hardcoded string is listed with the reason.
6. Two sessions are building pages in their own worktrees (the page on angles, the page on
   stellar parallax). Their branches are not touched. This file notes what those pages will
   need to follow, so that their sessions can be told.

Test first; one commit per logical unit. The chore is a piece for the next combined run: it is
not pushed before the owner's word.

## Acceptance criteria

- [x] Both standards amended for exactly the points of point 1.
- [x] The formatter takes the format, tested for both.
- [x] Every measured value on the published pages goes through it; the categories left alone
      are listed.
- [x] The setting module, with its key, tested; every page that shows numbers receives it.
- [x] A browser test per published page for the comma format; the default unchanged.
- [x] The note for the two pages being built.
- [x] The complete gate green in a combined run.

## Test plan outline

Unit tests of the formatter and of the setting module; policy tests of the locale files and of
the pages; one browser spec that walks every published page through its states, with the comma
format set and with nothing stored; the existing tests of every page touched.

## Amendments (approved mid-chore)

None.

## Decided while building (2026-12-05), for the owner's review

1. **Storage key:** `planetaria.number-format` in local storage, with the values `point` and
   `comma`. Anything else, nothing stored or no usable storage gives `point`.
2. **Tests of the comma format:** the browser tests set that entry before the page loads, as the
   switch to come will. No query parameter and no test state was added to any page.
3. **Where the values of sentences live:** each page whose sentences hold measured values has a
   `sentence-values.js`; it takes them from the models and constants where they hold them, and
   types the cited ones that no model holds, with their source beside them.
4. **The home page and the reserved-page template** show no number, so they read no setting.
5. **Left typed in the strings, and why:**
   - counts of things (25 stars, 999 and 144 candidates, 30 nights);
   - years, dates, decades, times of day (17:00 UT);
   - versions, licences, editions and epochs (CC BY 4.0, GCVS 5.1, J2000.0);
   - catalogue designations and names (HD 209458 b, MACS J1149.5+2223, NGC 3198, Mach 3 and 10);
   - titles and bibliographic data of sources;
   - ordinals and reference marks ("1. zastávka", "7. hviezdnej veľkosti", "[1]");
   - the one of a unit in a stated scale or definition ("1 s =", "1 au", "1 d/s", "1 noc");
   - whole numbers of formulas and definitions, which read the same in both formats (4πd²,
     5 log₁₀, 10¹⁰ M☉, "excentricite 0", the "0" of an axis, "z 255" of the brightness scale).
6. **Whole numbers with a unit** (26 months, 13 km/s, 27 days) are routed too, although they
   read the same in both formats.

## For pages being built (the page on angles, the page on stellar parallax)

- In `main.js`: `const { numberFormat, formatNumber, formatQuantity } = pageNumbers();` from
  `site/lib/ui/number-format-setting.js`, before anything writes a number. No import from
  `core/format.js` there.
- Pass `numberFormat` to `createNumericPanel`, `createLabeledSlider` and
  `createPlaybackControls`.
- No measured value is typed into a locale string or into code that reaches the screen, hidden
  width reservers included: a placeholder, filled through the formatter. Values of sentences go
  into the page's `sentence-values.js`, registered in `tests/_shared/sentences.js`, from which
  the policy test and the browser strings (`tests/browser/helpers.js`) read them.
- Nothing else formats numbers: no `toFixed`, `toLocaleString` or `Intl.NumberFormat`. No code
  reads a number back out of a formatted text.
- Add the slug to `PAGES` in `tests/browser/number-format-helpers.js` (and to `WHOLE` in
  `number-format.spec.js` if all its numbers are whole). A name that holds a point goes into
  `NAMES` there.

## Status

Kickoff received 2026-12-05 (integrating session, branch `chore/number-format-setting`).

2026-12-06: complete. Squashed into 1bbe220, with no tag, and merged with SIM-013 after the
complete gate was green in CI (run 47638972699). The page on stellar parallax was adapted to this
chore in its own commit.
