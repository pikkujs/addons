import { PikkuError, addError } from '@pikku/core/errors'

/** Keep the original error name and code for embedded billing consumers. */
export abstract class GatewayError extends PikkuError {
  protected constructor(readonly code: string) {
    super(code)
    this.name = 'GatewayError'
  }
}

export class InvalidKeyError extends GatewayError {
  constructor() {
    super('unauthorized')
  }
}
addError(InvalidKeyError, {
  status: 401,
  message: 'A valid gateway key is required.',
})

export class GatewayAccessDeniedError extends GatewayError {
  constructor() {
    super('forbidden')
  }
}
addError(GatewayAccessDeniedError, {
  status: 403,
  message: 'The key does not grant access.',
})

export class WriterFencedError extends GatewayError {
  constructor() {
    super('writer_fenced')
  }
}
addError(WriterFencedError, { status: 409, message: 'The writer has changed.' })

export class IncompatibleSchemaError extends GatewayError {
  constructor() {
    super('schema_incompatible')
  }
}
addError(IncompatibleSchemaError, {
  status: 503,
  message: 'The gateway schema is incompatible.',
})

export class RevisionConflictError extends GatewayError {
  constructor() {
    super('version_conflict')
  }
}
addError(RevisionConflictError, {
  status: 409,
  message: 'The resource revision has changed.',
})

export class GatewayResourceNotFoundError extends GatewayError {
  constructor() {
    super('not_found')
  }
}
addError(GatewayResourceNotFoundError, {
  status: 404,
  message: 'The resource was not found.',
})

export class IdempotencyConflictError extends GatewayError {
  constructor() {
    super('idempotency_conflict')
  }
}
addError(IdempotencyConflictError, {
  status: 409,
  message: 'The idempotency key was already used.',
})

export class AttemptExistsError extends GatewayError {
  constructor() {
    super('attempt_exists')
  }
}
addError(AttemptExistsError, {
  status: 409,
  message: 'The request was already admitted.',
})

export class AttemptFencedError extends GatewayError {
  constructor() {
    super('attempt_fenced')
  }
}
addError(AttemptFencedError, {
  status: 409,
  message: 'The attempt is no longer active.',
})

export class BudgetExhaustedError extends GatewayError {
  constructor() {
    super('budget_exhausted')
  }
}
addError(BudgetExhaustedError, {
  status: 402,
  message: 'The spending limit for this model has been reached.',
})

export class ConcurrencyLimitError extends GatewayError {
  constructor() {
    super('concurrency_exceeded')
  }
}
addError(ConcurrencyLimitError, {
  status: 429,
  message: 'The concurrency limit has been reached.',
})

export class PolicySuspendedError extends GatewayError {
  constructor() {
    super('policy_suspended')
  }
}
addError(PolicySuspendedError, {
  status: 403,
  message: 'The policy is suspended.',
})

export class InvalidGatewayRequestError extends GatewayError {
  constructor() {
    super('invalid_request')
  }
}
addError(InvalidGatewayRequestError, {
  status: 400,
  message: 'The request is invalid.',
})

export class AccountingUnavailableError extends GatewayError {
  constructor() {
    super('unavailable')
  }
}
addError(AccountingUnavailableError, {
  status: 503,
  message: 'Accounting is unavailable.',
})

export class CursorExpiredError extends GatewayError {
  constructor() {
    super('cursor_expired')
  }
}
addError(CursorExpiredError, {
  status: 410,
  message: 'The usage cursor has expired.',
})
