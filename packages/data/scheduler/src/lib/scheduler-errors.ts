import { addError, PikkuError } from '@pikku/core/errors'

/*
 * The refusals of the scheduler functions. Each message starts with a fixed code
 * so a client can tell them apart by the words alone, and each answers 422: the
 * HTTP error handler sends the thrown message only below 500, and 403, 404 and
 * 409 mean "not allowed", "no such function" and "not running" to a client.
 */

/** No active appointment type has this id. */
export class AppointmentTypeNotFoundError extends PikkuError {
  constructor() {
    super('TYPE_NOT_FOUND: no such appointment type')
  }
}
addError(AppointmentTypeNotFoundError, { status: 422, message: 'TYPE_NOT_FOUND: no such appointment type' })

/** The manage token or appointment id matches no appointment. */
export class AppointmentNotFoundError extends PikkuError {
  constructor() {
    super('BOOKING_NOT_FOUND: no such booking')
  }
}
addError(AppointmentNotFoundError, { status: 422, message: 'BOOKING_NOT_FOUND: no such booking' })

/** The availability entry to change or delete does not exist. */
export class AvailabilityNotFoundError extends PikkuError {
  constructor() {
    super('AVAILABILITY_NOT_FOUND: no such availability entry')
  }
}
addError(AvailabilityNotFoundError, { status: 422, message: 'AVAILABILITY_NOT_FOUND: no such availability entry' })

/** The requested start is not an offered free slot, or another booking took it. */
export class SlotUnavailableError extends PikkuError {
  constructor() {
    super('SLOT_UNAVAILABLE: that time is no longer available, choose another')
  }
}
addError(SlotUnavailableError, { status: 422, message: 'SLOT_UNAVAILABLE: that time is no longer available, choose another' })

/** The booking was already cancelled and cannot be moved. */
export class AppointmentCancelledError extends PikkuError {
  constructor() {
    super('BOOKING_CANCELLED: the booking is cancelled')
  }
}
addError(AppointmentCancelledError, { status: 422, message: 'BOOKING_CANCELLED: the booking is cancelled' })

/** Appointments exist for the type, so it can only be deactivated. */
export class AppointmentTypeInUseError extends PikkuError {
  constructor() {
    super('TYPE_IN_USE: the type has appointments, set it inactive instead of deleting it')
  }
}
addError(AppointmentTypeInUseError, { status: 422, message: 'TYPE_IN_USE: the type has appointments, set it inactive instead of deleting it' })
