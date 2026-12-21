/** All public financial amounts are integer USD micros. */
export class CostError extends Error {
  constructor(
    public readonly code:
      | 'price_unavailable'
      | 'model_denied'
      | 'unsupported_capability'
      | 'invalid_usage'
      | 'invalid_request',
    message: string
  ) {
    super(message)
    this.name = 'CostError'
  }
}

const scale = 10n ** 24n

/** An exact decimal with 24 fractional digits, bounded before exponentiation. */
export function decimal(value: string): bigint {
  const match =
    typeof value === 'string' &&
    /^([0-9]{1,18})(?:\.([0-9]{1,24}))?(?:[eE]([+-]?[0-9]{1,2}))?$/.exec(value)
  if (!match) throw new CostError('price_unavailable', 'Invalid decimal')
  const digits = match[2] ?? ''
  const exponent = 24 - digits.length + Number(match[3] ?? 0)
  if (exponent < 0 || exponent > 42)
    throw new CostError(
      'price_unavailable',
      'Amount outside supported precision'
    )
  return BigInt(match[1] + digits) * 10n ** BigInt(exponent)
}

export function toMicros(
  value: bigint,
  round: 'half-up' | 'ceil' = 'half-up'
): number {
  const result =
    (value + (round === 'half-up' ? scale / 2n : scale - 1n)) / scale
  if (value < 0n || result > BigInt(Number.MAX_SAFE_INTEGER))
    throw new CostError(
      'price_unavailable',
      'Amount exceeds safe integer range'
    )
  return Number(result)
}

export function asInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new CostError('invalid_usage', 'Expected a non-negative safe integer')
  return value
}
