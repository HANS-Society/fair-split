import assert from 'node:assert/strict';
import test from 'node:test';
import { portion } from '../../src/portion.js';

const MAX = (1n << 256n) - 1n;

test('one basis point distinguishes adjacent remainders near the uint256 limit', () => {
  const quotient = MAX / 10_000n - 1n;
  for (const [remainder, ceilIncrement, halfIncrement] of [
    [0n, 0n, 0n], [1n, 1n, 0n], [4999n, 1n, 0n], [5000n, 1n, 1n], [5001n, 1n, 1n], [9999n, 1n, 1n],
  ]) {
    const amount = quotient * 10_000n + remainder;
    assert.equal(portion(amount, 1), quotient);
    assert.equal(portion(amount, 1, undefined), quotient);
    assert.equal(portion(amount, 1, 'down'), quotient);
    assert.equal(portion(amount, 1, 'up'), quotient + ceilIncrement);
    assert.equal(portion(amount, 1, 'half-up'), quotient + halfIncrement);
  }
});

test('all modes preserve the endpoints, including zero and MAX', () => {
  for (const amount of [0n, 1n, MAX - 1n, MAX]) {
    for (const mode of ['down', 'up', 'half-up']) {
      assert.equal(portion(amount, -0, mode), 0n);
      assert.equal(portion(amount, 10_000, mode), amount);
    }
  }
});

test('a rounded-down portion and rounded-up complement conserve each unit', () => {
  for (const amount of [0n, 1n, 9999n, 10_000n, (1n << 53n) + 1n, MAX - 1n, MAX]) {
    for (const basisPoints of [1, 999, 2500, 4999, 5000, 5001, 9999]) {
      const part = portion(amount, basisPoints, 'down');
      const rest = portion(amount, 10_000 - basisPoints, 'up');
      assert.equal(part + rest, amount);
      assert.ok(part >= 0n && part <= amount);
    }
  }
  // MAX ends in 9935, so deducting one basis point leaves a fractional unit below the half mark.
  const upper = MAX - MAX / 10_000n;
  assert.equal(portion(MAX, 9999, 'up'), upper);
  assert.equal(portion(MAX, 9999, 'half-up'), upper - 1n);
});

test('invalid inputs follow P1 through P5 even when several arguments are invalid', () => {
  const cases = [
    [1, -1, null, TypeError],
    [-1n, NaN, null, RangeError],
    [MAX + 1n, 1n, null, RangeError],
    [1n, 1.5, 'bad', TypeError],
    [1n, -1, null, RangeError],
    [1n, 10001, 42, RangeError],
  ];
  for (const [amount, basisPoints, rounding, error] of cases) {
    assert.throws(() => portion(amount, basisPoints, rounding), error);
  }
});

test('validation never coerces amount, basis points or rounding', () => {
  const coercible = { [Symbol.toPrimitive]() { throw new Error('unexpected conversion'); } };
  assert.throws(() => portion(coercible, 5000), TypeError);
  for (const input of [undefined, '5000', 5000n, Infinity, NaN, coercible]) {
    assert.throws(() => portion(0n, input), TypeError);
  }
  for (const mode of [null, false, Symbol('up'), Object('up'), coercible]) {
    assert.throws(() => portion(0n, 0, mode), TypeError);
  }
  for (const mode of ['', 'DOWN', 'up ', 'half-even']) {
    assert.throws(() => portion(0n, 0, mode), RangeError);
  }
});
