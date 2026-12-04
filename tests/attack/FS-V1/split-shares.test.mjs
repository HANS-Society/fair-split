// FS-V1: split against S8 and S9 of SPEC.md. S8 is put into code a second time in reference.mjs, where the units are
// handed out one at a time and nothing is sorted. S9 is checked as it is worded, on the answers alone.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { split } from '../../../src/split.js';
import { LONG, MAX, WEIGHTS, added, byBits, everySize, shares } from './reference.mjs';

const same = (left, right) => left.length === right.length && left.every((share, index) => share === right[index]);

/** Every list of 1 to `longest` weights taken from `values`, except the lists that add up to 0. */
function* everyList(values, longest) {
  let lists = [[]];
  for (let length = 1; length <= longest; length += 1) {
    const next = [];
    for (const list of lists) {
      for (const value of values) next.push([...list, value]);
    }
    for (const list of next) {
      if (added(list) > 0n) yield list;
    }
    lists = next;
  }
}

/** The first part of S9 that an answer breaks, or null when it keeps all of S9. */
function broken(total, weights, answer) {
  const sum = added(weights);
  if (answer.length !== weights.length) return 'not one share for each weight';
  if (added(answer) !== total) return 'the shares do not add up to the total';
  for (let index = 0; index < weights.length; index += 1) {
    const q = (total * weights[index]) / sum;
    if (typeof answer[index] !== 'bigint') return 'a share is not a bigint';
    if (weights[index] === 0n && answer[index] !== 0n) return 'a weight of 0n gets a unit';
    if (answer[index] !== q && answer[index] !== q + 1n) return 'a share is neither its q nor q + 1';
  }
  for (let low = 0; low < weights.length; low += 1) {
    for (let high = low + 1; high < weights.length; high += 1) {
      if (weights[low] > weights[high] && answer[low] < answer[high]) return 'a larger weight gets a smaller share';
      if (weights[low] < weights[high] && answer[low] > answer[high]) return 'a larger weight gets a smaller share';
      if (weights[low] === weights[high]) {
        const apart = answer[low] - answer[high];
        if (apart !== 0n && apart !== 1n) return 'of two equal weights the lower index does not get the larger share';
      }
    }
  }
  return null;
}

/** Compares one answer of split with S8 and with S9. */
function check(total, weights) {
  const answer = split(total, weights);
  const expected = shares(total, weights);
  const shown = weights.length > 8 ? `${weights.length} weights` : `[${weights}]`;
  if (!same(answer, expected)) assert.fail(`split(${total}, ${shown}) gives ${answer}, S8 gives ${expected}`);
  const fault = broken(total, weights, answer);
  if (fault !== null) assert.fail(`split(${total}, ${shown}) gives ${answer}: ${fault}`);
}

test('S8 and S9: every list of up to 5 weights out of 0, 1, 2 and 5, at every total from 0 to 30', () => {
  let count = 0;
  for (const weights of everyList([0n, 1n, 2n, 5n], 5)) {
    for (let total = 0n; total <= 30n; total += 1n) {
      check(total, weights);
      count += 1;
    }
  }
  assert.equal(count, 1359 * 31);
});

test('S8 and S9: short lists of weights of every shape, at every total from 0 to MAX', () => {
  const sizes = everySize();
  let count = 0;
  for (const total of sizes) {
    for (const weights of WEIGHTS) {
      check(total, weights);
      count += 1;
    }
  }
  assert.equal(count, sizes.length * WEIGHTS.length);
  assert.equal(sizes.includes(0n) && sizes.includes(MAX) && sizes.length > 1000, true);
});

test('S8 and S9: a thousand weights, from a total of 0 to a total of MAX', () => {
  const totals = [0n, 1n, 2n, 999n, 1000n, 1001n, 499500n, 10n ** 40n + 7n, 1n << 255n, MAX - 1n, MAX];
  for (const total of totals) {
    for (const weights of LONG) check(total, weights);
  }
  // One member alone among a thousand gets all of it; a thousand equal members share MAX to the last unit.
  assert.equal(split(MAX, LONG[3])[613], MAX);
  assert.equal(split(MAX, LONG[0])[0] - split(MAX, LONG[0])[999], 1n);
});

test('equal weights: the units left over go to the lowest indexes, one each', () => {
  let count = 0;
  for (const members of [1, 2, 3, 7, 10, 64, 365, 999, 1000]) {
    const size = BigInt(members);
    for (const weight of [1n, 3n, MAX, 1n << 700n]) {
      const weights = Array.from({ length: members }, () => weight);
      for (const total of [0n, 1n, size - 1n, size, size + 1n, 7n * size + size / 2n, MAX - 1n, MAX]) {
        const answer = split(total, weights);
        const ahead = Number(total % size);
        for (let index = 0; index < members; index += 1) {
          const expected = total / size + (index < ahead ? 1n : 0n);
          if (answer[index] !== expected) assert.fail(`${total} among ${members}: share ${index} is ${answer[index]}`);
        }
        count += 1;
      }
    }
  }
  assert.equal(count, 9 * 4 * 8);
});

test('a tie between different weights goes to the lower index, whichever weight sits there', () => {
  assert.deepEqual(split(2n, [1n, 3n]), [1n, 1n]);
  assert.deepEqual(split(2n, [3n, 1n]), [2n, 0n]);
  assert.deepEqual(split(2n, [1n, 1n, 2n]), [1n, 0n, 1n]);
  assert.deepEqual(split(2n, [2n, 1n, 1n]), [1n, 1n, 0n]);
  let count = 0;
  for (const size of everySize()) {
    // With a total of 4k + 2 and weights of 1 and 3, both remainders are 2 and one unit is missing.
    const k = size / 8n;
    const total = 4n * k + 2n;
    for (const factor of [1n, 1n << 600n]) {
      const [one, two, three] = [factor, 2n * factor, 3n * factor];
      assert.deepEqual(split(total, [one, three]), [k + 1n, 3n * k + 1n]);
      assert.deepEqual(split(total, [three, one]), [3n * k + 2n, k]);
      assert.deepEqual(split(total, [one, one, two]), [k + 1n, k, 2n * k + 1n]);
      assert.deepEqual(split(total, [two, one, one]), [2n * k + 1n, k + 1n, k]);
      assert.deepEqual(split(total, [one, two, one]), [k + 1n, 2n * k + 1n, k]);
      count += 1;
    }
  }
  assert.equal(count > 2000, true);
});

test('only the proportions count: every weight times the same factor gives the same shares', () => {
  let count = 0;
  for (const total of byBits()) {
    for (const weights of WEIGHTS) {
      const answer = split(total, weights);
      for (const factor of [2n, 10n ** 30n, MAX, 1n << 4096n]) {
        const scaled = weights.map((weight) => weight * factor);
        if (!same(split(total, scaled), answer)) assert.fail(`split(${total}, [${weights}]) changes times ${factor}`);
        count += 1;
      }
    }
  }
  assert.equal(count > 50000, true);
});

test('the answer is an array of bigints with one entry for each weight, no holes and nothing more', () => {
  for (const weights of [...WEIGHTS, ...LONG]) {
    for (const total of [0n, 1n, 12345n, MAX]) {
      const answer = split(total, weights);
      assert.equal(Array.isArray(answer), true);
      assert.equal(answer.length, weights.length);
      assert.deepEqual(Object.keys(answer), weights.map((_, index) => String(index)));
      assert.equal(answer.every((share) => typeof share === 'bigint' && share >= 0n && share <= total), true);
    }
  }
});
