import assert from 'node:assert/strict';
import test from 'node:test';
import { split } from '../../../src/split.js';

const MAX = (1n << 256n) - 1n;

test('a tie for the last unit at MAX is decided by position even when quotients differ', () => {
  const k = MAX / 12n; // MAX = 12k + 3
  const scale = 1n << 1024n;
  // Remainders in units of scale: [6, 6, 9, 3]. Index 2 wins outright; index 0 wins the tie.
  assert.deepEqual(split(MAX, [2n * scale, 6n * scale, 3n * scale, scale]),
    [2n * k + 1n, 6n * k + 1n, 3n * k + 1n, k]);
  assert.deepEqual(split(MAX, [6n * scale, 2n * scale, 3n * scale, scale]),
    [6n * k + 2n, 2n * k, 3n * k + 1n, k]);
});

test('one extra unit of weight changes the recipient of the last base unit at MAX', () => {
  const weight = 1n << 2048n;
  const half = MAX / 2n;
  assert.deepEqual(split(MAX, [weight, 0n, weight]), [half + 1n, 0n, half]);
  assert.deepEqual(split(MAX, [weight, 0n, weight + 1n]), [half, 0n, half + 1n]);
});

test('zero-weight recipients interspersed among 997 tied recipients never receive a bonus', () => {
  const weights = Array(1000).fill(1n);
  for (const i of [0, 500, 998]) weights[i] = 0n;
  const shares = split(MAX, Object.freeze(weights));
  const floor = MAX / 997n;
  const bonuses = Number(MAX % 997n);
  let eligible = 0;
  for (const [i, weight] of weights.entries()) {
    if (weight === 0n) assert.equal(shares[i], 0n);
    else assert.equal(shares[i], eligible++ < bonuses ? floor + 1n : floor);
  }
  assert.equal(shares.length, 1000);
  assert.equal(shares.reduce((sum, share) => sum + share, 0n), MAX);
});

test('small three-way splits conserve every unit and rank each bonus above every nonrecipient', () => {
  for (const a of [0n, 1n, 2n, 3n]) {
    for (const b of [0n, 1n, 2n, 3n]) {
      for (const c of [0n, 1n, 2n, 3n]) {
        const sum = a + b + c;
        if (sum === 0n) continue;
        const weights = [a, b, c];
        for (let total = 0n; total <= 2n * sum; total += 1n) {
          const shares = split(total, weights);
          assert.equal(shares.length, weights.length);
          assert.equal(shares.reduce((acc, x) => acc + x, 0n), total);
          const extra = shares.map((x, i) => x - total * weights[i] / sum);
          const remainder = weights.map(w => total * w % sum);
          for (const [i, unit] of extra.entries()) {
            assert.ok(unit === 0n || unit === 1n);
            if (unit === 0n) continue;
            assert.ok(weights[i] > 0n);
            for (const [j, other] of extra.entries()) {
              if (other === 0n) assert.ok(remainder[i] > remainder[j] || (remainder[i] === remainder[j] && i < j));
            }
          }
        }
      }
    }
  }
});

test('length, entry type and entry range errors retain their priority at the 1000-entry boundary', () => {
  const weights = Array(1000).fill(0n);
  weights[0] = -1n;
  weights[999] = '0';
  assert.throws(() => split(0n, weights), TypeError);
  weights.push(false);
  assert.throws(() => split(0n, weights), RangeError);
  weights.pop();
  weights[999] = 0n;
  assert.throws(() => split(0n, weights), RangeError);
});
