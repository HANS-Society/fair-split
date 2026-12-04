// FS-V1: B3 of SPEC.md on both functions at once: the arguments are left as they were, the answer is new each time,
// and nothing but the arguments decides it: not the clock, not the locale, not what was called before.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { portion } from '../../../src/portion.js';
import { split } from '../../../src/split.js';
import { LONG, MAX, WEIGHTS, shares } from './reference.mjs';

/** What a call does: its answer, or the kind of error it throws. */
function outcome(call) {
  try {
    return call();
  } catch (error) {
    if (error instanceof TypeError) return 'TypeError';
    return error instanceof RangeError ? 'RangeError' : `another error: ${String(error)}`;
  }
}

const CALLS = [
  [() => split(10n, [1n, 2n]), [3n, 7n]],
  [() => split(10n, [3n, 3n, 1n]), [4n, 4n, 2n]],
  [() => split(100n, [1n, 1n, 1n]), [34n, 33n, 33n]],
  [() => split(2n, [1n, 1n, 1n]), [1n, 1n, 0n]],
  [() => split(5n, [0n, 1n]), [0n, 5n]],
  [() => split(0n, [1n, 2n]), [0n, 0n]],
  [() => split(7n, [5n]), [7n]],
  [() => split(MAX, [1n, 1n]), [1n << 255n, (1n << 255n) - 1n]],
  [() => split(10, [1n]), 'TypeError'],
  [() => split(-1n, [1n]), 'RangeError'],
  [() => split(10n, 1n), 'TypeError'],
  [() => split(10n, []), 'RangeError'],
  [() => split(10n, [1n, 2]), 'TypeError'],
  [() => split(10n, [1n, -1n]), 'RangeError'],
  [() => split(10n, [0n, 0n]), 'RangeError'],
  [() => portion(1000n, 1000), 100n],
  [() => portion(10n, 2500), 2n],
  [() => portion(10n, 2500, 'up'), 3n],
  [() => portion(10n, 2400, 'half-up'), 2n],
  [() => portion(1n, 5000, 'half-up'), 1n],
  [() => portion(1n, 4999, 'half-up'), 0n],
  [() => portion(1n, 1, 'up'), 1n],
  [() => portion(MAX, 10000, 'up'), MAX],
  [() => portion(10, 1000), 'TypeError'],
  [() => portion(MAX + 1n, 1000), 'RangeError'],
  [() => portion(10n, '1000'), 'TypeError'],
  [() => portion(10n, 10001), 'RangeError'],
  [() => portion(10n, 1000, null), 'TypeError'],
  [() => portion(10n, 1000, 'nearest'), 'RangeError'],
];
const EXPECTED = CALLS.map(([, answer]) => answer);

test('the weights are left as they were, whether split answers or refuses, and frozen weights are shared too', () => {
  const lists = [...WEIGHTS, ...LONG, [1n, -1n, 'x'], [0n, 0n], [1n, null, 2n], Array.from({ length: 1001 }, () => 1n)];
  for (const list of lists) {
    for (const total of [0n, 10n, MAX, -1n, 'ten']) {
      const weights = [...list];
      const loose = outcome(() => split(total, weights));
      assert.equal(weights.length, list.length);
      assert.equal(weights.every((weight, index) => weight === list[index]), true);
      assert.equal(Object.isFrozen(weights) || Object.isSealed(weights), false);
      const frozen = outcome(() => split(total, Object.freeze([...list])));
      assert.deepEqual(frozen, loose);
    }
  }
  assert.deepEqual(split(9n, Object.freeze([1n, 2n])), [3n, 6n]);
});

test('an answer is a new array every time: it is never the weights, and changing it changes no later answer', () => {
  for (const [total, weights] of [[3n, [1n, 2n]], [7n, [7n]], [0n, [0n, 0n, 1n]], [6n, [1n, 2n, 3n]], [MAX, [MAX]]]) {
    const first = split(total, weights);
    assert.deepEqual(first, total === 0n ? [0n, 0n, 0n] : weights);
    assert.notEqual(first, weights);
    const kept = [...first];
    first.fill(99n);
    first.push(1n);
    const second = split(total, weights);
    assert.notEqual(second, first);
    assert.deepEqual(second, kept);
    assert.deepEqual(weights, total === 0n ? [0n, 0n, 1n] : kept);
  }
});

test('whatever Array.isArray calls an array is a list of weights: a subclass, a proxy, no prototype at all', () => {
  class Members extends Array {}
  for (const list of [[1n, 2n], [3n, 3n, 1n], [0n, 0n, 7n, 0n], LONG[2]]) {
    for (const total of [0n, 10n, 12345678901234567890n, MAX]) {
      const expected = shares(total, list);
      const bare = Object.setPrototypeOf([...list], null);
      const proxy = new Proxy([...list], {});
      const sealed = Object.seal([...list]);
      for (const weights of [Members.from(list), bare, proxy, sealed]) {
        assert.equal(Array.isArray(weights), true);
        const answer = split(total, weights);
        assert.equal(Array.isArray(answer), true);
        assert.deepEqual([...answer], expected);
      }
    }
  }
});

test('the same call gives the same answer, whatever was called before it and however often', () => {
  assert.deepEqual(CALLS.map(([call]) => outcome(call)), EXPECTED);
  assert.deepEqual(CALLS.toReversed().map(([call]) => outcome(call)).reverse(), EXPECTED);
  for (let round = 0; round < 50; round += 1) assert.deepEqual(CALLS.map(([call]) => outcome(call)), EXPECTED);
});

test('neither function looks at the clock, the locale or a random source: both answer the same without them', () => {
  const consulted = [];
  const owners = [[Date, 'now'], [Date, 'parse'], [Math, 'random'], [BigInt.prototype, 'toLocaleString'],
    [Number.prototype, 'toLocaleString'], [Array.prototype, 'toLocaleString'], [String.prototype, 'localeCompare']];
  if (typeof Intl === 'object') owners.push([Intl, 'Collator'], [Intl, 'NumberFormat'], [Intl, 'DateTimeFormat']);
  const saved = owners.map(([owner, name]) => [owner, name, Object.getOwnPropertyDescriptor(owner, name)]);
  let during;
  let large;
  try {
    for (const [owner, name] of saved) {
      const value = () => {
        consulted.push(name);
        throw new Error(`${name} was called`);
      };
      Object.defineProperty(owner, name, { value, configurable: true, writable: true });
    }
    during = CALLS.map(([call]) => outcome(call));
    large = [split(MAX, LONG[2]), portion(MAX, 3333, 'half-up')];
  } finally {
    for (const [owner, name, descriptor] of saved) Object.defineProperty(owner, name, descriptor);
  }
  assert.deepEqual(consulted, []);
  assert.deepEqual(during, EXPECTED);
  assert.deepEqual(large, [shares(MAX, LONG[2]), (MAX * 3333n + 5000n) / 10000n]);
});

test('an amount is a bigint from the first digit to the last: past 2^53 no answer is rounded to a number', () => {
  // Each of these is lost by an amount that passes through a number on its way.
  const odd = (1n << 53n) + 1n;
  assert.equal(portion(odd, 10000), odd);
  assert.equal(portion(odd * 10000n, 1), odd);
  assert.equal(portion(odd, 5000, 'up'), (1n << 52n) + 1n);
  assert.deepEqual(split(odd, [1n]), [odd]);
  assert.deepEqual(split(odd, [1n, 1n]), [(1n << 52n) + 1n, 1n << 52n]);
  assert.deepEqual(split(2n * odd, [odd, odd]), [odd, odd]);
  assert.deepEqual(split(odd, [odd - 1n, 1n]), [odd - 1n, 1n]);
  for (let bits = 54n; bits <= 256n; bits += 1n) {
    const amount = (1n << bits) - 1n;
    assert.equal(portion(amount, 10000, 'half-up'), amount);
    assert.equal(portion(amount - 1n, 5000) * 2n, amount - 1n);
    assert.deepEqual(split(amount, [amount - 1n, 1n]), [amount - 1n, 1n]);
    assert.deepEqual(split(amount, [1n, 1n]), [1n << (bits - 1n), (1n << (bits - 1n)) - 1n]);
  }
});
