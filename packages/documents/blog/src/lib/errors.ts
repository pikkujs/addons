import { ConflictError, ForbiddenError, NotFoundError, UnprocessableContentError } from '@pikku/core/errors'

const REFUSALS = {
  INVALID_INPUT: [UnprocessableContentError, 'the input is not valid'],
  POST_NOT_FOUND: [NotFoundError, 'no such post'],
  COMMENT_NOT_FOUND: [NotFoundError, 'no such comment'],
  SLUG_TAKEN: [ConflictError, 'another post in this language has this slug'],
  PATH_TAKEN: [ConflictError, 'another post has this original path'],
  POST_CHANGED: [ConflictError, 'the post has changed since it was read'],
  COMMENTS_CLOSED: [ForbiddenError, 'comments are closed for this post'],
} as const

/**
 * A core error whose message starts with a fixed code, so a client can tell the
 * refusals apart. The HTTP error handler sends a thrown message below 500.
 */
export const refuse = (code: keyof typeof REFUSALS, detail?: string) => {
  const [ErrorClass, fallback] = REFUSALS[code]
  return new ErrorClass(`${code}: ${detail ?? fallback}`)
}
