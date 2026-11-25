import { UnprocessableContentError } from '@pikku/core/errors'

const REFUSALS = {
  INVALID_INPUT: 'the input is not valid',
  TYPE_NOT_FOUND: 'no such appointment type',
  BOOKING_NOT_FOUND: 'no such booking',
  AVAILABILITY_NOT_FOUND: 'no such availability entry',
  SLOT_UNAVAILABLE: 'that time is no longer available, choose another',
  BOOKING_CANCELLED: 'the booking is cancelled',
  BOOKING_PAST: 'the appointment has already started',
  TOO_LATE_TO_RESCHEDULE: 'the appointment is too close to be moved',
  TYPE_IN_USE: 'the type has appointments, set it inactive instead of deleting it',
}

/**
 * A 422 whose message starts with a fixed code, so a client can tell the
 * refusals apart. The HTTP error handler sends a thrown message below 500.
 */
export const refuse = (code: keyof typeof REFUSALS, detail: string = REFUSALS[code]) =>
  new UnprocessableContentError(`${code}: ${detail}`)
