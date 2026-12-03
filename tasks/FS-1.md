# FS-1: Share an amount by weights

| | |
|---|---|
| Kind | build |
| Worth | 26,000 UBAI |
| Time limit | 3 hours |
| Depends on | none |
| Allowed paths | `src/split.js`, `tests/unit/split.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/split.test.mjs` |

Write `split(total, weights)` in `src/split.js` as sections 1 and 2 of `SPEC.md` describe. Keep the export as it is.
Add your own tests in `tests/unit/split.test.mjs`.

Amounts and weights are `bigint` from the first digit to the last: a `number` anywhere on the way loses units, and so
does comparing remainders as fractions.
