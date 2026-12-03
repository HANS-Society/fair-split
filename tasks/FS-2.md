# FS-2: Take a part of an amount

| | |
|---|---|
| Kind | build |
| Worth | 26,000 UBAI |
| Time limit | 3 hours |
| Depends on | none |
| Allowed paths | `src/portion.js`, `tests/unit/portion.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/portion.test.mjs` |

Write `portion(amount, basisPoints, rounding)` in `src/portion.js` as sections 1 and 3 of `SPEC.md` describe. Keep
the export as it is. Add your own tests in `tests/unit/portion.test.mjs`.

Amounts are `bigint` from the first digit to the last, and the answer is rounded exactly the way it is asked to be:
`'down'` when nothing is asked.
