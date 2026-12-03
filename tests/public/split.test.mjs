import test from 'node:test';
import assert from 'node:assert/strict';
import { split } from '../../src/split.js';

const MAX = 2n ** 256n - 1n;

test('each share cut down, the units left over to the largest remainders', () => {
  assert.deepEqual(split(10n, [1n, 2n]), [3n, 7n]);
  assert.deepEqual(split(10n, [3n, 3n, 1n]), [4n, 4n, 2n]);
});

test('equal remainders: the lower index first', () => {
  assert.deepEqual(split(100n, [1n, 1n, 1n]), [34n, 33n, 33n]);
  assert.deepEqual(split(2n, [1n, 1n, 1n]), [1n, 1n, 0n]);
});

test('a weight of 0 gets nothing, and nothing shares into nothing', () => {
  assert.deepEqual(split(5n, [0n, 1n]), [0n, 5n]);
  assert.deepEqual(split(0n, [1n, 2n]), [0n, 0n]);
  assert.deepEqual(split(7n, [5n]), [7n]);
});

test('the largest amount, to the last unit', () => {
  assert.deepEqual(split(MAX, [1n, 1n]), [2n ** 255n, 2n ** 255n - 1n]);
});

test('a new array, and the weights left as they were', () => {
  const weights = Object.freeze([1n, 2n]);
  const shares = split(9n, weights);
  assert.deepEqual(shares, [3n, 6n]);
  assert.notEqual(shares, weights);
});

test('the wrong kind of argument', () => {
  assert.throws(() => split(10, [1n]), TypeError);
  assert.throws(() => split(-1n, [1n]), RangeError);
  assert.throws(() => split(10n, 1n), TypeError);
  assert.throws(() => split(10n, []), RangeError);
  assert.throws(() => split(10n, [1n, 2]), TypeError);
  assert.throws(() => split(10n, [1n, -1n]), RangeError);
  assert.throws(() => split(10n, [0n, 0n]), RangeError);
});
