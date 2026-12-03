# FS-A1: Attack the split

| | |
|---|---|
| Kind | attack |
| Target | FS-1 |
| Worth | 6,000 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/FS-1/`; reports `findings/FS-A1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FS-A1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FS-1
    Test: tests/attack/FS-1/FS-A1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break `split` against sections 1 and 2 of `SPEC.md`: totals and weights the public tests do not try. Shares that do
not add up to the total, a unit given to the wrong entry, a weight of 0 that gets something, a tie lost at the largest
sizes, the wrong kind of error, and the order of the rules are where a mistake would cost a member money. A finding
needs a test that fails.
