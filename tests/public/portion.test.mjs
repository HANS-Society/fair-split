import test from 'node:test';
import assert from 'node:assert/strict';
import { portion } from '../../src/portion.js';

const MAX = 2n ** 256n - 1n;

test('a part, cut down when nothing else is asked', () => {
  assert.equal(portion(1000n, 1000), 100n);
  assert.equal(portion(10n, 2500), 2n);
  assert.equal(portion(10n, 2500, undefined), 2n);
  assert.equal(portion(3n, 3333, 'down'), 0n);
});

test('up, and half-up: a remainder of exactly half goes up', () => {
  assert.equal(portion(10n, 2500, 'up'), 3n);
  assert.equal(portion(10n, 2400, 'up'), 3n);
  assert.equal(portion(10n, 2500, 'half-up'), 3n);
  assert.equal(portion(10n, 2400, 'half-up'), 2n);
  assert.equal(portion(1n, 5000, 'half-up'), 1n);
  assert.equal(portion(1n, 4999, 'half-up'), 0n);
});

test('all of it and none of it', () => {
  assert.equal(portion(7n, 10000, 'up'), 7n);
  assert.equal(portion(7n, 0, 'up'), 0n);
});

test('the largest amount, to the last unit', () => {
  assert.equal(portion(MAX, 10000), MAX);
  assert.equal(portion(MAX, 5000), 2n ** 255n - 1n);
  assert.equal(portion(MAX, 5000, 'half-up'), 2n ** 255n);
});

test('the wrong kind of argument', () => {
  assert.throws(() => portion(10, 1000), TypeError);
  assert.throws(() => portion(2n ** 256n, 1000), RangeError);
  assert.throws(() => portion(10n, '1000'), TypeError);
  assert.throws(() => portion(10n, 10001), RangeError);
  assert.throws(() => portion(10n, 1000, null), TypeError);
  assert.throws(() => portion(10n, 1000, 'nearest'), RangeError);
});
