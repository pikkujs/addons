import { randomUUID } from 'node:crypto'

export interface GmailMimeAttachment {
  filename: string
  /** Bytes, or a string that is base64 already. */
  content: Uint8Array | string
  contentType?: string
  contentId?: string
  disposition?: 'attachment' | 'inline'
}

export interface GmailMimeInput {
  headers: Record<string, string | undefined>
  text?: string
  html?: string
  attachments?: GmailMimeAttachment[]
}

/** A line break in a value would start a header of its own. */
const oneLine = (value: string): string => value.replace(/[\r\n]+/g, ' ')

/** Mail headers are ASCII; other text goes in as RFC 2047 words of at most 75 characters. */
const encodeText = (value: string): string => {
  if (/^[\x20-\x7e]*$/.test(value)) return value
  const words: string[] = []
  let word = ''
  for (const char of value) {
    if (Buffer.byteLength(word + char) > 45) {
      words.push(word)
      word = ''
    }
    word += char
  }
  words.push(word)
  return words
    .map((w) => `=?UTF-8?B?${Buffer.from(w).toString('base64')}?=`)
    .join('\r\n ')
}

/** In an address only the name may be encoded. */
const encodeAddresses = (value: string): string =>
  value.replace(
    /(^|,\s*)"?([^"<,]*[^\x20-\x7e][^"<,]*?)"?\s*(?=<)/g,
    (_match, start: string, name: string) => `${start}${encodeText(name)} `
  )

const ADDRESS_HEADERS = new Set(['from', 'to', 'cc', 'bcc', 'reply-to'])

const wrapped = (content: Uint8Array | string): string => {
  const base64 =
    typeof content === 'string'
      ? content.replace(/\s+/g, '')
      : Buffer.from(content).toString('base64')
  return base64.replace(/.{76}(?=.)/g, '$&\r\n')
}

const textPart = (type: string, value: string): string =>
  `Content-Type: ${type}; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n${wrapped(Buffer.from(value))}`

const multipart = (type: string, parts: string[]): string => {
  const boundary = `pikku-${randomUUID()}`
  return (
    `Content-Type: multipart/${type}; boundary="${boundary}"\r\n\r\n` +
    parts.map((part) => `--${boundary}\r\n${part}\r\n`).join('') +
    `--${boundary}--`
  )
}

const attachmentPart = (attachment: GmailMimeAttachment): string => {
  const { filename, contentId, content } = attachment
  const disposition =
    attachment.disposition ?? (contentId ? 'inline' : 'attachment')
  const plain = oneLine(filename).replace(/["\\]/g, '_')
  const name = /^[\x20-\x7e]*$/.test(plain)
    ? `filename="${plain}"`
    : `filename*=UTF-8''${encodeURIComponent(plain).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`
  return [
    `Content-Type: ${oneLine(attachment.contentType ?? 'application/octet-stream')}`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: ${disposition}; ${name}`,
    ...(contentId ? [`Content-ID: <${oneLine(contentId)}>`] : []),
    '',
    wrapped(content),
  ].join('\r\n')
}

/** The message as Gmail's `raw` field wants it: MIME, base64url-encoded. */
export const toGmailRaw = (input: GmailMimeInput): string => {
  const headers = Object.entries(input.headers)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([name, value]) => {
      const line = oneLine(value)
      return `${oneLine(name)}: ${
        ADDRESS_HEADERS.has(name.toLowerCase())
          ? encodeAddresses(line)
          : encodeText(line)
      }`
    })
  const { text, html, attachments = [] } = input
  const body =
    html && text
      ? multipart('alternative', [
          textPart('text/plain', text),
          textPart('text/html', html),
        ])
      : html
        ? textPart('text/html', html)
        : textPart('text/plain', text ?? '')
  const content = attachments.length
    ? multipart('mixed', [body, ...attachments.map(attachmentPart)])
    : body
  return Buffer.from(
    [...headers, 'MIME-Version: 1.0', content].join('\r\n')
  ).toString('base64url')
}
