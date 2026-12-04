const MAX_AMOUNT = (1n << 256n) - 1n;
const BASIS_POINTS_PER_WHOLE = 10_000n;

/** Return a basis-point share of a uint256 amount. The default rounds down to the nearest base unit. */
export function portion(amount, basisPoints, rounding) {
  if (typeof amount !== 'bigint') throw new TypeError('amount must be a bigint');
  if (amount < 0n || amount > MAX_AMOUNT) throw new RangeError('amount is outside the uint256 range');
  if (!Number.isInteger(basisPoints)) throw new TypeError('basisPoints must be an integer');
  if (basisPoints < 0 || basisPoints > 10_000) throw new RangeError('basisPoints must be between 0 and 10000');

  const mode = rounding === undefined ? 'down' : rounding;
  if (typeof mode !== 'string') throw new TypeError('rounding must be a string');
  if (mode !== 'down' && mode !== 'up' && mode !== 'half-up') throw new RangeError('unknown rounding mode');

  const product = amount * BigInt(basisPoints);
  const whole = product / BASIS_POINTS_PER_WHOLE;
  const remainder = product % BASIS_POINTS_PER_WHOLE;
  if (mode === 'up' && remainder > 0n) return whole + 1n;
  if (mode === 'half-up' && remainder >= 5_000n) return whole + 1n;
  return whole;
}
