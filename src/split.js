const MAX_AMOUNT = (1n << 256n) - 1n;

/** An amount shared by weights, without losing a unit: split(10n, [1n, 2n]) is [3n, 7n]. */
export function split(total, weights) {
  if (typeof total !== 'bigint') throw new TypeError('total must be a bigint');
  if (total < 0n || total > MAX_AMOUNT) throw new RangeError('total is outside the uint256 range');
  if (!Array.isArray(weights)) throw new TypeError('weights must be an array');
  const count = weights.length;
  if (count < 1 || count > 1000) throw new RangeError('expected 1 to 1000 weights');

  // Check every entry's type before reporting any negative weight.
  const entries = [];
  for (let index = 0; index < count; index++) {
    const weight = weights[index];
    if (typeof weight !== 'bigint') throw new TypeError('each weight must be a bigint');
    entries.push(weight);
  }
  let sum = 0n;
  for (const weight of entries) {
    if (weight < 0n) throw new RangeError('weights must be nonnegative');
    sum += weight;
  }
  if (sum === 0n) throw new RangeError('at least one weight must be positive');

  const shares = [];
  const ranked = [];
  let remaining = total;
  for (const [index, weight] of entries.entries()) {
    const product = total * weight;
    const share = product / sum;
    shares.push(share);
    ranked.push({ index, remainder: product % sum });
    remaining -= share;
  }
  if (remaining === 0n) return shares;

  ranked.sort((a, b) => {
    if (a.remainder === b.remainder) return a.index - b.index;
    return a.remainder > b.remainder ? -1 : 1;
  });
  for (const { index } of ranked) {
    shares[index] += 1n;
    if (--remaining === 0n) break;
  }
  return shares;
}
