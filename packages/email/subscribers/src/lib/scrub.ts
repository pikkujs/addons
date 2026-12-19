const ADDRESS = /[^\s<>()\[\],;:"\\]+(?:@|%40)[^\s<>()\[\],;:"'\\/?&#]+/gi
const TOKEN = /([?&]token=)[^\s&"'<>]+/gi

/**
 * An error's message without mail addresses or link tokens, fit to store or log.
 * A provider's error often repeats the recipient, and can repeat the email.
 */
export const scrubbed = (error: unknown): string =>
  (error instanceof Error ? error.message : String(error))
    .replace(TOKEN, '$1[redacted]')
    .replace(ADDRESS, '[address]')
    .slice(0, 500)
