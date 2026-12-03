# FS-A2: Attack the part

| | |
|---|---|
| Kind | attack |
| Target | FS-2 |
| Worth | 6,000 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/FS-2/`; reports `findings/FS-A2-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/FS-A2-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: FS-2
    Test: tests/attack/FS-2/FS-A2-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break `portion` against sections 1 and 3 of `SPEC.md`: amounts, basis points and roundings the public tests do not
try. A remainder rounded the wrong way, an answer above the amount, a lost digit at the largest sizes, the wrong kind
of error, and the order of the rules are where a mistake would cost a member money. A finding needs a test that fails.
