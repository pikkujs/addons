import { CostError } from '@pikku/addon-ai'
import {
  BudgetExhaustedError,
  ConcurrencyLimitError,
  GatewayError,
  PolicySuspendedError,
  RevisionConflictError,
} from '@pikku/addon-ai/database'

function publicCode(error: unknown, status: number) {
  if (status === 401) return 'invalid_key'
  if (status === 404) return 'resource_not_found'
  if (error instanceof PolicySuspendedError) return 'model_denied'
  if (error instanceof ConcurrencyLimitError) return 'concurrency_limit'
  if (error instanceof RevisionConflictError) return 'revision_conflict'
  if (error instanceof CostError) return error.code
  if (status === 403) return 'scope_denied'
  if (status === 429) return 'rate_limited'
  if (status === 502) return 'provider_error'
  if (status === 504) return 'upstream_timeout'
  if (status >= 500) return 'accounting_unavailable'
  if (error instanceof GatewayError) return error.code
  return 'invalid_request'
}

export function openAIError(error: unknown, status: number) {
  if (error instanceof BudgetExhaustedError)
    return {
      error: {
        code: error.code,
        type: 'budget_error',
        message: 'The spending limit for this model has been reached.',
        param: 'model',
      },
    }
  return {
    error: {
      code: publicCode(error, status),
      type: 'gateway_error',
      message: 'Gateway request failed',
      param: null,
    },
  }
}
