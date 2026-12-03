import test from 'node:test';
import assert from 'node:assert/strict';
import { split } from '../../src/split.js';

test('argument and length errors take precedence over errors inside weights', () => {
  assert.throws(() => split(0, []), TypeError);
  assert.throws(() => split(2n ** 256n, null), RangeError);
  assert.throws(() => split(1n, { 0: 1n, length: 1 }), TypeError);
  assert.throws(() => split(1n, Array(1001).fill(false)), RangeError);
});

test('every entry is type-checked before negative weights are rejected', () => {
  assert.throws(() => split(1n, [-1n, true]), TypeError);
  const sparse = Array(3);
  sparse[0] = 1n;
  sparse[2] = -1n;
  assert.throws(() => split(1n, sparse), TypeError);
  assert.throws(() => split(0n, [0n, -1n]), RangeError);
  assert.throws(() => split(0n, [0n, 0n]), RangeError);
});

test('a one-unit difference between unbounded weights decides the last share', () => {
  const weight = 2n ** 2048n;
  assert.deepEqual(split(1n, [weight, 0n, weight + 1n]), [0n, 0n, 1n]);
});

test('a remainder tie follows input order even when the quotients differ', () => {
  assert.deepEqual(split(2n, [1n, 3n]), [1n, 1n]);
  assert.deepEqual(split(2n, [3n, 1n]), [2n, 0n]);
});

test('at the 1,000-entry boundary each leftover unit goes to a distinct entry', () => {
  const weights = Object.freeze(Array(1000).fill(1n));
  const shares = split(1999n, weights);
  assert.deepEqual(shares, [...Array(999).fill(2n), 1n]);
  assert.equal(shares.reduce((sum, share) => sum + share, 0n), 1999n);
});
