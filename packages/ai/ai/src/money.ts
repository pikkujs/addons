import { PikkuError, addError } from '@pikku/core/errors'

export abstract class CostError extends PikkuError {
  abstract readonly code:
    | 'invalid_request'
    | 'price_unavailable'
    | 'invalid_usage'
    | 'unsupported_capability'
    | 'model_denied'
}

export class PriceUnavailableError extends CostError {
  readonly code = 'price_unavailable'
}
addError(PriceUnavailableError, {
  status: 503,
  message: 'No active price is available.',
})

export class ModelDeniedError extends CostError {
  readonly code = 'model_denied'
}
addError(ModelDeniedError, {
  status: 403,
  message: 'The model is unavailable to this key.',
})

export class UnsupportedCapabilityError extends CostError {
  readonly code = 'unsupported_capability'
}
addError(UnsupportedCapabilityError, {
  status: 400,
  message: 'The model does not support this request.',
})

export class InvalidUsageError extends CostError {
  readonly code = 'invalid_usage'
}
addError(InvalidUsageError, {
  status: 502,
  message: 'Usage could not be verified.',
})

export class InvalidCostRequestError extends CostError {
  readonly code = 'invalid_request'
}
addError(InvalidCostRequestError, {
  status: 400,
  message: 'The cost request is invalid.',
})

const scale = 10n ** 24n

/** An exact decimal with 24 fractional digits, bounded before exponentiation. */
export function decimal(value: string): bigint {
  const match =
    typeof value === 'string' &&
    /^([0-9]{1,18})(?:\.([0-9]{1,24}))?(?:[eE]([+-]?[0-9]{1,2}))?$/.exec(value)
  if (!match) throw new PriceUnavailableError('Invalid decimal')
  const digits = match[2] ?? ''
  const exponent = 24 - digits.length + Number(match[3] ?? 0)
  if (exponent < 0 || exponent > 42)
    throw new PriceUnavailableError('Amount outside supported precision')
  return BigInt(match[1] + digits) * 10n ** BigInt(exponent)
}

export function toMicros(
  value: bigint,
  round: 'half-up' | 'ceil' = 'half-up'
): number {
  const result =
    (value + (round === 'half-up' ? scale / 2n : scale - 1n)) / scale
  if (value < 0n || result > BigInt(Number.MAX_SAFE_INTEGER))
    throw new PriceUnavailableError('Amount exceeds safe integer range')
  return Number(result)
}

export function asInteger(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0)
    throw new InvalidUsageError('Expected a non-negative safe integer')
  return value
}
