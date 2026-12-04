// FS-V1: section 4 of SPEC.md, the two functions together, at every size from 0 to MAX.
// T1: a graded bounty shared by weights adds up. T2: a referrer's tenth is a tenth, cut down.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { portion } from '../../../src/portion.js';
import { split } from '../../../src/split.js';
import { LONG, MAX, WEIGHTS, added, byBits, everySize } from './reference.mjs';

const GRADES = [0, 1, 2, 9, 10, 99, 100, 999, 1000, 2500, 3333, 4999, 5000, 5001, 6667, 7500, 9000, 9998, 9999, 10000];

test('T1: a graded bounty shared by short lists of weights adds up, at every size from 0 to MAX', () => {
  const sizes = everySize();
  let count = 0;
  for (const bounty of sizes) {
    for (const grade of GRADES) {
      const pay = portion(bounty, grade);
      for (const weights of WEIGHTS) {
        const shares = split(pay, weights);
        if (shares.length !== weights.length || added(shares) !== pay) {
          assert.fail(`bounty ${bounty} at ${grade}: ${shares.length} shares add up to ${added(shares)}, not ${pay}`);
        }
        count += 1;
      }
    }
  }
  assert.equal(count, sizes.length * GRADES.length * WEIGHTS.length);
  assert.equal(sizes.includes(0n) && sizes.includes(MAX) && sizes.length > 1000, true);
});

test('T1: a graded bounty shared among a thousand members adds up, at every length in bits', () => {
  const sizes = byBits();
  let count = 0;
  for (const bounty of sizes) {
    for (const grade of [1, 3333, 10000]) {
      const pay = portion(bounty, grade);
      for (const weights of LONG) {
        const shares = split(pay, weights);
        if (shares.length !== 1000 || added(shares) !== pay) {
          assert.fail(`bounty ${bounty} at ${grade}: ${shares.length} shares add up to ${added(shares)}, not ${pay}`);
        }
        count += 1;
      }
    }
  }
  assert.equal(count, sizes.length * 3 * LONG.length);
  assert.equal(sizes.length > 700, true);
});

test('T1: every bounty from 0 to 120 at every grade from 0 to 10,000 adds up, and no grade pays more than it', () => {
  let count = 0;
  for (let bounty = 0n; bounty <= 120n; bounty += 1n) {
    let below = 0n;
    for (let grade = 0; grade <= 10000; grade += 1) {
      const pay = portion(bounty, grade);
      if (pay < below || pay > bounty) assert.fail(`bounty ${bounty} at ${grade} pays ${pay} after ${below}`);
      below = pay;
      const weights = WEIGHTS[(Number(bounty) + grade) % WEIGHTS.length];
      const shares = split(pay, weights);
      if (shares.length !== weights.length || added(shares) !== pay) {
        assert.fail(`bounty ${bounty} at ${grade}: ${shares} add up to ${added(shares)}, not ${pay}`);
      }
      count += 1;
    }
    assert.equal(below, bounty);
  }
  assert.equal(count, 121 * 10001);
});

test('T2: ten times the tenth of a share is at most the share and less than 10 below it, at every size', () => {
  const sizes = everySize();
  for (const share of sizes) {
    const bonus = portion(share, 1000);
    const left = share - 10n * bonus;
    if (left < 0n || left >= 10n) assert.fail(`share ${share} gives a bonus of ${bonus}`);
    assert.equal(bonus, portion(share, 1000, 'down'));
    assert.equal(bonus, portion(share, 1000, undefined));
  }
  for (let share = 0; share <= 100000; share += 1) {
    const bonus = portion(BigInt(share), 1000);
    if (bonus !== BigInt(Math.floor(share / 10))) assert.fail(`share ${share} gives a bonus of ${bonus}`);
  }
  assert.equal(portion(MAX, 1000), MAX / 10n);
  assert.equal(MAX - 10n * portion(MAX, 1000), 5n);
});

test('T2: the tenth of every share of a payout, and all the tenths together, stay within a tenth', () => {
  let count = 0;
  for (const bounty of byBits()) {
    const pay = portion(bounty, 9999);
    for (const weights of [...WEIGHTS, LONG[bounty % 4n]]) {
      const shares = split(pay, weights);
      let bonuses = 0n;
      for (const share of shares) {
        const bonus = portion(share, 1000);
        const left = share - 10n * bonus;
        if (left < 0n || left >= 10n) assert.fail(`share ${share} of ${pay} gives a bonus of ${bonus}`);
        bonuses += bonus;
        count += 1;
      }
      // All the tenths together are never more than a tenth of the payout, and fall short by less than 1 a member.
      const short = pay - 10n * bonuses;
      if (short < 0n || short >= 10n * BigInt(shares.length)) assert.fail(`${pay} gives ${bonuses} in bonuses`);
    }
  }
  assert.equal(count > 700000, true, String(count));
});

test('a whole payout: what the members get and what is kept back add up to the bounty, at every size', () => {
  const sizes = everySize();
  let count = 0;
  for (const bounty of sizes) {
    for (const grade of GRADES) {
      const pay = portion(bounty, grade);
      const kept = portion(bounty, 10000 - grade, 'up');
      const shares = split(pay, WEIGHTS[count % WEIGHTS.length]);
      if (added(shares) + kept !== bounty) assert.fail(`bounty ${bounty} at ${grade}: ${shares} and ${kept}`);
      count += 1;
    }
  }
  assert.equal(count, sizes.length * GRADES.length);
});
