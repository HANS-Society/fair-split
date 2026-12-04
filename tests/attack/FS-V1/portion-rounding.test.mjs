// FS-V1: portion against P5, P6 and P7 of SPEC.md. P6 is put into code a second time in reference.mjs, where q and r
// are read off the decimal digits of the product and nothing is divided.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { portion } from '../../../src/portion.js';
import { MAX, everySize, part } from './reference.mjs';

const MODES = ['down', 'up', 'half-up'];
const POINTS = [0, 1, 2, 3, 7, 9, 10, 11, 49, 50, 51, 99, 100, 101, 499, 500, 501, 999, 1000, 1001, 1234, 2499, 2500,
  2501, 3333, 4999, 5000, 5001, 6666, 6667, 7499, 7500, 7501, 8999, 9000, 9001, 9876, 9989, 9990, 9998, 9999, 10000];

/** Compares one answer of portion with P6. */
function check(amount, basisPoints, rounding) {
  const answer = portion(amount, basisPoints, rounding);
  const expected = part(amount, basisPoints, rounding);
  if (answer !== expected) {
    assert.fail(`portion(${amount}, ${basisPoints}, ${rounding}) gives ${String(answer)}, P6 gives ${expected}`);
  }
}

test('P6: every amount from 0 to 40 at every count of basis points from 0 to 10,000, with each rounding', () => {
  let count = 0;
  for (let amount = 0n; amount <= 40n; amount += 1n) {
    for (let basisPoints = 0; basisPoints <= 10000; basisPoints += 1) {
      for (const rounding of MODES) check(amount, basisPoints, rounding);
      count += 1;
    }
  }
  assert.equal(count, 41 * 10001);
});

test('P6: amounts of every size from 0 to MAX, with each rounding', () => {
  const sizes = everySize();
  let count = 0;
  for (const amount of sizes) {
    for (const basisPoints of POINTS) {
      for (const rounding of MODES) check(amount, basisPoints, rounding);
      count += 1;
    }
  }
  assert.equal(count, sizes.length * POINTS.length);
  assert.equal(sizes.includes(0n) && sizes.includes(MAX) && sizes.length > 1000, true);
});

test('P6: every count of basis points from 0 to 10,000 at the largest amounts, with each rounding', () => {
  const full = (MAX / 10000n) * 10000n;
  for (const amount of [MAX, MAX - 1n, MAX - 2n, 1n << 255n, full, full - 5000n, full - 1n]) {
    for (let basisPoints = 0; basisPoints <= 10000; basisPoints += 1) {
      for (const rounding of MODES) check(amount, basisPoints, rounding);
    }
  }
});

test('P6: each remainder from 0 to 9,999 goes the way its rounding says, and no other way', () => {
  // At 1 basis point the product is the amount itself: q is the amount without its last four digits, r is those four.
  for (const q of [0n, 1n, 123456789n, MAX / 10000n - 1n]) {
    for (let r = 0; r <= 9999; r += 1) {
      const amount = q * 10000n + BigInt(r);
      const answers = MODES.map((rounding) => portion(amount, 1, rounding));
      const expected = [q, r > 0 ? q + 1n : q, r >= 5000 ? q + 1n : q];
      if (answers.join(' ') !== expected.join(' ')) assert.fail(`q ${q}, r ${r}: ${answers.join(' ')}`);
    }
  }
  // The same at the other end: with 9,999 basis points of 10,000 units a unit less each time.
  assert.deepEqual(MODES.map((rounding) => portion(10000n, 9999, rounding)), [9999n, 9999n, 9999n]);
  assert.deepEqual(MODES.map((rounding) => portion(9999n, 9999, rounding)), [9998n, 9999n, 9998n]);
  assert.deepEqual(MODES.map((rounding) => portion(5000n, 9999, rounding)), [4999n, 5000n, 5000n]);
  assert.deepEqual(MODES.map((rounding) => portion(5001n, 9999, rounding)), [5000n, 5001n, 5000n]);
});

test('P7: never above the amount, all of it and none of it, and a part cut down plus the rest rounded up', () => {
  const sizes = everySize();
  let count = 0;
  for (const amount of sizes) {
    for (const basisPoints of POINTS) {
      const [down, up, half] = MODES.map((rounding) => portion(amount, basisPoints, rounding));
      const rest = portion(amount, 10000 - basisPoints, 'up');
      const ordered = down >= 0n && down <= half && half <= up && up <= down + 1n && up <= amount;
      if (!ordered || down + rest !== amount) {
        assert.fail(`${amount} at ${basisPoints}: ${down}, ${half}, ${up}, and ${rest} for the rest`);
      }
      count += 1;
    }
    for (const rounding of MODES) {
      if (portion(amount, 10000, rounding) !== amount || portion(amount, 0, rounding) !== 0n) {
        assert.fail(`${amount}: 10,000 or 0 basis points, ${rounding}`);
      }
    }
  }
  assert.equal(count, sizes.length * POINTS.length);
  for (const amount of [1n, 3n, 9999n, 10001n, MAX]) {
    for (let basisPoints = 0; basisPoints <= 10000; basisPoints += 1) {
      const sum = portion(amount, basisPoints, 'down') + portion(amount, 10000 - basisPoints, 'up');
      if (sum !== amount) assert.fail(`${amount} at ${basisPoints}: the two parts add up to ${sum}`);
    }
  }
});

test('more basis points or a larger amount never give a smaller part, with each rounding', () => {
  const sizes = everySize().sort((left, right) => (left < right ? -1 : 1));
  for (const rounding of MODES) {
    for (const basisPoints of POINTS) {
      let below = 0n;
      for (const amount of sizes) {
        const answer = portion(amount, basisPoints, rounding);
        if (answer < below) assert.fail(`${amount} at ${basisPoints}, ${rounding}: ${answer} after ${below}`);
        below = answer;
      }
    }
    for (const amount of [1n, 7n, 10000n, 123456789n, MAX]) {
      let below = 0n;
      for (let basisPoints = 0; basisPoints <= 10000; basisPoints += 1) {
        const answer = portion(amount, basisPoints, rounding);
        if (answer < below) assert.fail(`${amount} at ${basisPoints}, ${rounding}: ${answer} after ${below}`);
        below = answer;
      }
      assert.equal(below, amount);
    }
  }
});

test('P5: a rounding not given, or undefined, is down; basis points are a number, however it is written', () => {
  for (const amount of [0n, 1n, 9n, 9999n, 10001n, MAX]) {
    for (const basisPoints of POINTS) {
      const down = portion(amount, basisPoints, 'down');
      assert.equal(portion(amount, basisPoints), down);
      assert.equal(portion(amount, basisPoints, undefined), down);
      assert.equal(portion(amount, basisPoints, void 0), down);
      assert.equal(portion(...[amount, basisPoints]), down);
    }
    for (const rounding of MODES) {
      const quarter = portion(amount, 2500, rounding);
      for (const basisPoints of [2500.0, 25e2, 0x9c4, 2.5e3, Number('2500'), 5000 / 2, 2499.9999999999999999]) {
        assert.equal(portion(amount, basisPoints, rounding), quarter);
      }
      assert.equal(portion(amount, -0, rounding), 0n);
      assert.equal(portion(amount, 1e4, rounding), amount);
    }
  }
});
