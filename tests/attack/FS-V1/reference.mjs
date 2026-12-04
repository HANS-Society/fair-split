// FS-V1: what the tests of this folder share. Amounts of every size, lists of weights of every shape, and sections 2
// and 3 of SPEC.md put into code a second time, by another road than src/split.js and src/portion.js take.

export const MAX = (1n << 256n) - 1n;

const inRange = (units) => units >= 0n && units <= MAX;
const unique = (list) => [...new Set(list.filter(inRange))];

/** Every power of two from 2^0 to 2^256 with the amount just below and just above it: 0, 1, 2, 3, ... MAX. */
export function byBits() {
  const list = [];
  for (let bits = 0n; bits <= 256n; bits += 1n) list.push((1n << bits) - 1n, 1n << bits, (1n << bits) + 1n);
  return unique(list);
}

/** Every power of ten up to 10^77 with its neighbours, and the amounts around the last full 10,000 below MAX. */
export function byTens() {
  const list = [];
  for (let zeros = 0n; zeros <= 77n; zeros += 1n) {
    const step = 10n ** zeros;
    list.push(step - 1n, step, step + 1n, step * 5n, (MAX / step) * step);
  }
  const full = (MAX / 10000n) * 10000n;
  list.push(full - 5001n, full - 5000n, full - 4999n, full - 1n, full, full + 1n, full + 4999n, full + 5000n);
  return unique(list);
}

/** A fixed run of amounts of every length in bits: the same on every machine, with no clock and no random source. */
export function byRun(count) {
  const list = [];
  let state = 0x9e3779b97f4a7c15n;
  for (let index = 0; index < count; index += 1) {
    state = (state * 0x5851f42d4c957f2dn + 0x14057b7ef767814fn) & MAX;
    list.push(state >> BigInt((index * 29) % 256));
  }
  return unique(list);
}

/** All of the above: more than a thousand amounts from 0 to MAX. */
export const everySize = () => unique([...byBits(), ...byTens(), ...byRun(200)]);

/** Short lists of weights that S3 to S7 accept: one entry, equal entries, zeros, and weights far past MAX. */
export const WEIGHTS = [
  [1n], [5n], [MAX], [1n, 1n], [1n, 2n], [0n, 1n], [1n, 0n], [3n, 3n, 1n], [1n, 1n, 1n], [0n, 0n, 7n, 0n],
  [7n, 11n, 13n, 17n, 19n], [1n, MAX], [MAX, MAX, MAX], [1n << 300n, 1n, (1n << 299n) + 1n],
  [1n, 10n, 100n, 1000n, 10000n, 100000n], Array.from({ length: 10 }, (_, index) => BigInt(index)),
  Array.from({ length: 33 }, (_, index) => BigInt((index * 7919) % 31)),
];

/** Lists of the longest length that S4 accepts: all equal, all different, of every size, and one member alone. */
export const LONG = [
  Array.from({ length: 1000 }, () => 1n),
  Array.from({ length: 1000 }, (_, index) => BigInt(index)),
  Array.from({ length: 1000 }, (_, index) => BigInt((index * 7919) % 1009) << BigInt(index % 300)),
  Array.from({ length: 1000 }, (_, index) => (index === 613 ? 1n : 0n)),
];

/** The sum of a list of amounts. */
export function added(list) {
  let total = 0n;
  for (const amount of list) total += amount;
  return total;
}

/**
 * S8 as SPEC.md words it. Each share starts at its q; then the missing units are handed out one at a time, each to
 * the entry with the largest r that has none yet, the first such entry when several have that r. Nothing is sorted.
 */
export function shares(total, weights) {
  const sum = added(weights);
  const answer = [];
  const rest = [];
  for (const weight of weights) {
    const q = (total * weight) / sum;
    answer.push(q);
    rest.push(total * weight - sum * q);
  }
  const given = weights.map(() => false);
  for (let missing = total - added(answer); missing > 0n; missing -= 1n) {
    let best = -1;
    for (let index = 0; index < rest.length; index += 1) {
      if (!given[index] && (best === -1 || rest[index] > rest[best])) best = index;
    }
    given[best] = true;
    answer[best] += 1n;
  }
  return answer;
}

/**
 * P6 as SPEC.md words it, read off the decimal digits of `amount x basisPoints`: its last four digits are r, the
 * digits in front of them are q. Nothing is divided.
 */
export function part(amount, basisPoints, rounding = 'down') {
  const digits = String(amount * BigInt(basisPoints)).padStart(5, '0');
  const q = BigInt(digits.slice(0, -4));
  const r = Number(digits.slice(-4));
  if (rounding === 'up') return r > 0 ? q + 1n : q;
  if (rounding === 'half-up') return r >= 5000 ? q + 1n : q;
  return q;
}
