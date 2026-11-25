import { ConflictError, UnprocessableContentError } from '@pikku/core/errors'

const INVALID = {
  INVALID_INPUT: 'the input is not valid',
  INVALID_LINK: 'the link is not valid or has expired',
  NOT_FOUND: 'no such entry',
  UNKNOWN_AUDIENCE: 'a chosen list or tag does not exist',
  NO_RECIPIENTS: 'nobody in this audience is confirmed and not suppressed',
  TOO_MANY_RECIPIENTS: 'the audience is larger than one broadcast may be',
  TEMPLATE_NOT_FOUND: 'no deployed broadcast template has this name',
  TEMPLATE_NOT_SENDABLE: 'the template cannot be sent as a broadcast',
  TEST_RECIPIENT_NOT_SET: 'set SUBSCRIBERS_TEST_RECIPIENT to send a test email',
  LIMIT_REACHED: 'no more entries of this kind can be created',
}

const CONFLICTS = {
  TEMPLATE_CHANGED: 'the deployed template changed since the preview, preview it again',
  AUDIENCE_CHANGED: 'the audience changed since the preview, preview it again',
  ALREADY_SENT: 'this template version was already sent to this audience selection',
  NAME_TAKEN: 'that name is already in use',
  NOTHING_TO_RESUME: 'the broadcast has nothing left to send',
  NOTHING_TO_HALT: 'the broadcast is not being sent',
  COMPLAINT_STAYS: 'the address complained, so its suppression cannot be lifted',
}

/**
 * A 422 whose message starts with a fixed code, so a client can tell the
 * refusals apart. The HTTP error handler sends a thrown message below 500.
 */
export const refuse = (code: keyof typeof INVALID, detail: string = INVALID[code]) =>
  new UnprocessableContentError(`${code}: ${detail}`)

/** A 409 with the same code prefix: the state is not what the caller acted on. */
export const conflict = (code: keyof typeof CONFLICTS, detail: string = CONFLICTS[code]) =>
  new ConflictError(`${code}: ${detail}`)
