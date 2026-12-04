// FS-V1: what both functions refuse, and B2 of SPEC.md: when more than one rule is broken, the rule that comes first in
// that function's list decides. Every way to break a rule is tried together with every way to break each other rule.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { portion } from '../../../src/portion.js';
import { split } from '../../../src/split.js';
import { MAX } from './reference.mjs';

let conversions = 0;
const convert = () => {
  conversions += 1;
  return 1n;
};
/** A value that would turn into a bigint, a number or a string if anything asked it to. */
const sly = () => ({ valueOf: convert, toString: convert, [Symbol.toPrimitive]: convert });

/** What a call does: 'answer', or the kind of error it throws. */
function outcome(call) {
  try {
    call();
    return 'answer';
  } catch (error) {
    if (error instanceof TypeError && error.name === 'TypeError') return 'TypeError';
    if (error instanceof RangeError && error.name === 'RangeError') return 'RangeError';
    return `another error: ${String(error)}`;
  }
}

/** A list of 1,000 entries, or of `length`, all `fill` but the last, which is `last`. */
function filled(fill, last = fill, length = 1000) {
  const list = Array.from({ length }, () => fill);
  list[length - 1] = last;
  return list;
}

const KIND = { S1: 'TypeError', S2: 'RangeError', S3: 'TypeError', S4: 'RangeError', S5: 'TypeError',
  S6: 'RangeError', S7: 'RangeError', P1: 'TypeError', P2: 'RangeError', P3: 'TypeError', P4: 'RangeError',
  P5a: 'TypeError', P5b: 'RangeError' };

const TOTALS = [
  ['', [0n, 10n, MAX]],
  ['S1', [10, '10', null, undefined, NaN, 10.5, true, Symbol('10'), Object(10n), [10n], {}, sly()]],
  ['S2', [-1n, -MAX, MAX + 1n, 1n << 300n]],
];

const LISTS = [
  ['', [[1n, 2n], [5n], [0n, 1n], filled(1n)]],
  ['S3', [undefined, null, 1n, 12, 'ab', {}, { length: 2, 0: 1n, 1: 2n }, new Set([1n]), new BigUint64Array([1n, 2n]),
    (function list() { return arguments; })(1n, 2n), [1n, 2n].values(), () => [1n], sly()]],
  ['S4', [[], new Array(0), filled(1n, 1n, 1001), filled('x', 'x', 1001), filled(-1n, -1n, 1001),
    filled(0n, 0n, 1001), new Array(5000), new Array(4294967295)]],
  ['S5', [[1n, 2], ['1'], [null], [undefined], [1n, , 2n], [1], [1.5], [NaN], [true], [Object(1n)], [[1n]], [sly()],
    [Symbol('1')], [-1n, 1], [1, -1n], [0n, 0n, '0'], [0n, null], filled(1n, 1), filled(-1n, '1'), filled(0n, 0),
    new Array(1000), new Array(1)]],
  ['S6', [[-1n], [1n, -1n], [-1n, 1n], [0n, -1n], [-1n, 0n], [-5n, 5n], [-(1n << 300n), 1n << 300n],
    filled(1n, -1n), filled(0n, -1n)]],
  ['S7', [[0n], [0n, 0n], [-0n], filled(0n)]],
];

const AMOUNTS = [
  ['', [0n, 7n, MAX]],
  ['P1', [7, '7', null, undefined, NaN, 7.5, true, Symbol('7'), Object(7n), [7n], {}, sly()]],
  ['P2', [-1n, -MAX, MAX + 1n, 1n << 256n]],
];

const POINTS = [
  ['', [0, -0, 1, 2500, 9999, 10000]],
  ['P3', ['5000', '', 5000n, 1.5, 0.1, 9999.5, 1e-7, NaN, undefined, null, Infinity, -Infinity, true, false,
    new Number(5000), [5000], {}, Symbol('5000'), sly()]],
  ['P4', [-1, 10001, 65536 + 5000, 2 ** 31, -(2 ** 31), 2 ** 32 + 5000, 2 ** 53, Number.MAX_SAFE_INTEGER,
    Number.MIN_SAFE_INTEGER, 1e21, 1e300, Number.MAX_VALUE, -Number.MAX_VALUE]],
];

const nul = String.fromCodePoint(0);
const cyrillicO = String.fromCodePoint(0x43e);
const ROUNDINGS = [
  ['', [undefined, 'down', 'up', 'half-up']],
  ['P5a', [null, 0, 1, NaN, true, false, 5000n, {}, [], ['up'], new String('up'), Symbol('up'), () => 'up', sly()]],
  ['P5b', ['', 'Down', 'DOWN', 'Up', 'UP', 'Half-Up', 'half-even', 'half-down', 'half_up', 'halfup', 'half up',
    'half-up-', ' down', 'down ', 'up\n', `down${nul}`, `d${cyrillicO}wn`, 'floor', 'ceil', 'round', 'nearest',
    'undefined', 'null', 'toString', 'valueOf', 'constructor', 'hasOwnProperty', 'd', 'u', 'half', 'true', '0']],
];

test('split: every way to break S1 to S7, alone and with each way to break another, is decided by the first', () => {
  const seen = { answer: 0, TypeError: 0, RangeError: 0 };
  for (const [totalRule, totals] of TOTALS) {
    for (const [listRule, lists] of LISTS) {
      const expected = KIND[totalRule || listRule] ?? 'answer';
      for (const total of totals) {
        for (const [index, weights] of lists.entries()) {
          const actual = outcome(() => split(total, weights));
          if (actual !== expected) {
            assert.fail(`total ${String(total)} (${totalRule}) with list ${index} of ${listRule}: ${actual}`);
          }
          seen[actual] += 1;
        }
      }
    }
  }
  assert.deepEqual(seen, { answer: 12, TypeError: 12 * 60 + 3 * 13 + 3 * 22, RangeError: 4 * 60 + 3 * 21 });
  assert.equal(conversions, 0);
});

test('portion: every way to break P1 to P5, alone and with each way to break another, is decided by the first', () => {
  const seen = { answer: 0, TypeError: 0, RangeError: 0 };
  for (const [amountRule, amounts] of AMOUNTS) {
    for (const [pointsRule, points] of POINTS) {
      for (const [roundingRule, roundings] of ROUNDINGS) {
        const expected = KIND[amountRule || pointsRule || roundingRule] ?? 'answer';
        for (const amount of amounts) {
          for (const [index, basisPoints] of points.entries()) {
            for (const [position, rounding] of roundings.entries()) {
              const actual = outcome(() => portion(amount, basisPoints, rounding));
              if (actual !== expected) {
                assert.fail(`amount ${String(amount)} (${amountRule}), basis points ${index} of ${pointsRule}, `
                  + `rounding ${position} of ${roundingRule}: ${actual}`);
              }
              seen[actual] += 1;
            }
          }
        }
      }
    }
  }
  assert.deepEqual(seen, { answer: 3 * 6 * 4, TypeError: 12 * 38 * 50 + 3 * 19 * 50 + 3 * 6 * 14,
    RangeError: 4 * 38 * 50 + 3 * 13 * 50 + 3 * 6 * 32 });
  assert.equal(conversions, 0);
});

test('B2: a rule about the entries is checked for every entry before the next rule is checked for any', () => {
  // S5 on the last entry comes before S6 on the first, at every length from 2 to 1,000.
  for (const length of [2, 3, 10, 999, 1000]) {
    assert.equal(outcome(() => split(10n, filled(-1n, '1', length))), 'TypeError');
    assert.equal(outcome(() => split(10n, filled(-1n, null, length))), 'TypeError');
    assert.equal(outcome(() => split(10n, filled(-1n, 1n, length))), 'RangeError');
    assert.equal(outcome(() => split(10n, filled(0n, -1n, length))), 'RangeError');
    assert.equal(outcome(() => split(10n, filled(0n, 1n, length))), 'answer');
    const holed = filled(-1n, 1n, length);
    delete holed[length - 1];
    assert.equal(outcome(() => split(10n, holed)), 'TypeError');
  }
  // S4 comes before both: one entry too many is a RangeError whatever the entries are.
  assert.equal(outcome(() => split(10n, filled(-1n, '1', 1001))), 'RangeError');
  assert.equal(outcome(() => split(10n, filled('1', '1', 1001))), 'RangeError');
  // S2 comes before S3 and P2 before P3, though the later rule is the TypeError.
  assert.equal(outcome(() => split(-1n, 'weights')), 'RangeError');
  assert.equal(outcome(() => split(MAX + 1n)), 'RangeError');
  assert.equal(outcome(() => portion(-1n, '1000', null)), 'RangeError');
  assert.equal(outcome(() => portion(MAX + 1n)), 'RangeError');
  // P4 comes before P5, and P3 before both.
  assert.equal(outcome(() => portion(1n, 10001, null)), 'RangeError');
  assert.equal(outcome(() => portion(1n, 10000.5, 'half-even')), 'TypeError');
  assert.equal(outcome(() => portion(1n, 10000, 'half-even')), 'RangeError');
  assert.equal(outcome(() => portion(1n, 10000, null)), 'TypeError');
});

test('the limits themselves are inside: MAX, 1,000 weights, 0 and 10,000 basis points, a weight far past MAX', () => {
  assert.deepEqual(split(MAX, [1n]), [MAX]);
  assert.deepEqual(split(MAX, [0n, 1n << 100000n, 0n]), [0n, MAX, 0n]);
  assert.equal(split(MAX, filled(1n)).length, 1000);
  assert.equal(outcome(() => split(MAX, filled(1n, 1n, 1001))), 'RangeError');
  assert.equal(outcome(() => split(MAX + 1n, [1n])), 'RangeError');
  assert.equal(outcome(() => split(-1n, [1n])), 'RangeError');
  assert.equal(portion(MAX, 10000, 'up'), MAX);
  assert.equal(portion(MAX, 0, 'up'), 0n);
  assert.equal(outcome(() => portion(MAX + 1n, 0)), 'RangeError');
  assert.equal(outcome(() => portion(MAX, 10001)), 'RangeError');
  assert.equal(outcome(() => portion(MAX, -1)), 'RangeError');
  assert.equal(outcome(() => portion(0n, 10000.000001)), 'TypeError');
});
