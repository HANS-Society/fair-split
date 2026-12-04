import assert from 'node:assert/strict';
import test from 'node:test';
import { portion } from '../../../src/portion.js';

const MAX = 2n ** 256n - 1n;
const SCALE = 10_000n;
const modes = ['down', 'up', 'half-up'];

test('every possible remainder rounds within the specified interval near MAX', () => {
  // MAX - 2 ends in 9933, coprime to 10000. Rates 0 through 9999 visit each remainder once.
  const amount = MAX - 2n;
  for (let rate = 0; rate <= 10_000; rate++) {
    const exact = amount * BigInt(rate);
    for (const mode of modes) {
      const answer = portion(amount, rate, mode);
      assert.equal(typeof answer, 'bigint');
      const error = answer * SCALE - exact;
      const message = mode + ' at ' + rate + ' basis points';
      if (mode === 'down') assert.ok(-SCALE < error && error <= 0n, message);
      if (mode === 'up') assert.ok(0n <= error && error < SCALE, message);
      if (mode === 'half-up') assert.ok(-5000n < error && error <= 5000n, message);
      assert.ok(answer >= 0n && answer <= amount, message);
    }
  }
});

test('complementary half-up portions gain one unit only when both land on a tie', () => {
  // An odd multiple of 5000 produces an exact half for odd rates and an integer for even rates.
  const amount = (MAX / SCALE) * SCALE - 5000n;
  for (const rate of [0, 1, 2499, 2500, 6789, 9998, 9999, 10_000]) {
    const part = portion(amount, rate, 'half-up');
    const other = portion(amount, 10_000 - rate, 'half-up');
    assert.equal(part + other, amount + BigInt(rate % 2), 'rate ' + rate);
  }
  // At 2500 basis points, these amounts split into a quarter and three quarters with nonzero, unequal remainders.
  for (const offTie of [amount - 1n, amount + 1n]) {
    assert.equal(portion(offTie, 2500, 'half-up') + portion(offTie, 7500, 'half-up'), offTie);
  }
});

test('adding 10000 base units increases a portion by its rate under every rounding mode', () => {
  for (const amount of [1n, 2n ** 53n - 1n, MAX - SCALE]) {
    for (const rate of [1, 37, 3333, 5000, 9999]) {
      for (const mode of modes) {
        const before = portion(amount, rate, mode);
        const after = portion(amount + SCALE, rate, mode);
        assert.equal(after - before, BigInt(rate), mode + ' at ' + rate);
      }
    }
  }
});

test('integer and noninteger rates keep their error types even with an invalid rounding mode', () => {
  for (const rate of [Number.MAX_VALUE, -(2 ** 53)]) {
    assert.throws(() => portion(0n, rate, null), RangeError);
  }
  for (const rate of [Number.MIN_VALUE, -0.5, -Infinity]) {
    assert.throws(() => portion(MAX, rate, 'unknown'), TypeError);
  }
});
