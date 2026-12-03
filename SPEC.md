# Fair split

HANS pays members for work. A payout is a bounty times a grade, shared among the members who did the tasks, and a
member's referrer gets a tenth on top. On chain an amount is a whole number of base units, so every one of these steps
leaves a remainder that has to go somewhere. This competition builds the two functions that do that arithmetic. One
shares an amount by weights. One takes a part of an amount. Neither may lose or invent a single unit, at any size.

Two pure functions, no packages. An amount is a `bigint` from the first digit to the last, never a `number`.

## 1. Both functions

B1. An amount is at least 0 and at most MAX, which is 2^256 − 1.

B2. When more than one rule is broken, the rule that comes first in that function's list decides what is thrown. A
rule about the entries of a list is checked for every entry before the next rule is checked for any.

B3. Pure. The same arguments give the same answer on any machine: nothing depends on the locale, the time zone or the
clock, nothing global is read or changed, and the arguments are left as they were. The legacy `RegExp`
statics (`RegExp.$1`, `RegExp.lastMatch` and the like) do not count as global state here: a regular expression may be
used, and changing them is not a finding.

## 2. `split(total, weights)` in `src/split.js`

Returns a new array of `bigint`s: one share for each weight, in the same order.

S1. A `total` that is not a `bigint` throws a `TypeError`.

S2. A `total` below 0 or above MAX throws a `RangeError`.

S3. A `weights` that is not an array (`Array.isArray(weights)` is false) throws a `TypeError`.

S4. A `weights` with no entries, or with more than 1,000, throws a `RangeError`.

S5. An entry of `weights` that is not a `bigint` throws a `TypeError`.

S6. An entry below 0 throws a `RangeError`. A weight has no upper limit.

S7. Weights that add up to 0 (every entry is `0n`) throw a `RangeError`.

S8. The shares. SUM is the sum of the weights. For each entry, `total × weight` is `SUM × q + r`, where q is the
quotient and r the remainder, from 0 to SUM − 1. So q is what `total * weight / SUM` gives on `bigint`s.

- Each share starts at its q.
- The units still missing, `total` minus the sum of every q, are then given out one each: to the entry with the largest
  r first, then the next largest, and so on. When two entries have the same r, the one with the lower index comes
  first. No entry gets more than one of these units.

S9. So, for every answer: the shares add up to exactly `total`; a weight of `0n` gets `0n`; each share is its q or
q + 1; a larger weight never gets a smaller share; and equal weights get shares at most 1 apart, the larger one at the
lower index.

| `total` | `weights` | answer |
|---|---|---|
| `10n` | `[1n, 2n]` | `[3n, 7n]` |
| `10n` | `[3n, 3n, 1n]` | `[4n, 4n, 2n]` |
| `100n` | `[1n, 1n, 1n]` | `[34n, 33n, 33n]` |
| `2n` | `[1n, 1n, 1n]` | `[1n, 1n, 0n]` |
| `5n` | `[0n, 1n]` | `[0n, 5n]` |
| `0n` | `[1n, 2n]` | `[0n, 0n]` |
| `7n` | `[5n]` | `[7n]` |

## 3. `portion(amount, basisPoints, rounding)` in `src/portion.js`

Returns the part of `amount` that `basisPoints` stands for, as a `bigint`. A basis point is one ten-thousandth: 10,000
is all of it, 1,000 is a tenth, 1 is 0.01%.

P1. An `amount` that is not a `bigint` throws a `TypeError`.

P2. An `amount` below 0 or above MAX throws a `RangeError`.

P3. A `basisPoints` that is not an integer (`Number.isInteger(basisPoints)` is false: `'5000'`, `5000n`, `1.5`, `NaN`,
`undefined`) throws a `TypeError`.

P4. An integer outside 0 to 10,000 throws a `RangeError`.

P5. `rounding` is one of the three strings `'down'`, `'up'` and `'half-up'`. Not given, or `undefined`, means `'down'`.
Anything else that is not a string (`null` too) throws a `TypeError`. Any other string (`''`, `'Down'`, `'half-even'`)
throws a `RangeError`.

P6. The answer. `amount × basisPoints` is `10,000 × q + r`, where q is the quotient and r the remainder, from 0 to
9,999.

- `'down'`: q.
- `'up'`: q + 1 when r is above 0, otherwise q.
- `'half-up'`: q + 1 when r is 5,000 or more, otherwise q. So a remainder of exactly half goes up.

P7. So, for every answer: it is never above `amount`; 10,000 basis points give `amount` and 0 give `0n`, with any
rounding; and `portion(a, b, 'down') + portion(a, 10000 − b, 'up')` is exactly `a`: a part cut down and the rest
rounded up never lose or invent a unit.

| `amount` | `basisPoints` | `rounding` | answer |
|---|---|---|---|
| `1000n` | 1000 | | `100n` |
| `10n` | 2500 | | `2n` |
| `10n` | 2500 | `'up'` | `3n` |
| `10n` | 2500 | `'half-up'` | `3n` |
| `10n` | 2400 | `'half-up'` | `2n` |
| `1n` | 5000 | `'half-up'` | `1n` |
| `1n` | 4999 | `'half-up'` | `0n` |
| `1n` | 1 | `'up'` | `1n` |
| `7n` | 10000 | `'up'` | `7n` |

## 4. Together

T1. A payout adds up. For every `bounty` (an amount), every `grade` from 0 to 10,000 basis points and every `weights`
that S3 to S7 accept, `split(portion(bounty, grade), weights)` adds up to exactly `portion(bounty, grade)`, at every
size up to MAX.

T2. A referrer's tenth is a tenth, cut down. For every share, `bonus = portion(share, 1000)` gives `10 × bonus` at
most `share`, and `share − 10 × bonus` below 10.
