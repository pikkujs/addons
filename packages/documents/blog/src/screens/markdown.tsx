/*
 * A small markdown preview for the editor. It builds React elements only, never
 * an HTML string, so whatever is typed, raw HTML included, shows as text. Links
 * are kept for safe addresses, and an image is shown as a link, so opening a
 * preview loads nothing from elsewhere. It covers headings, paragraphs, lists,
 * quotes, code, emphasis and links; anything else stays as written.
 */
import { asI18n, type I18nNode } from '@pikku/react'
import { createElement } from 'react'

const text = (value: string): I18nNode => asI18n(value)

/** http, https and mailto addresses, and paths on the site. */
export const safeHref = (href: string): string | null => {
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(href)?.[1]?.toLowerCase()
  if (/[\s\p{Cc}\\]/u.test(href) || (scheme && !['http', 'https', 'mailto'].includes(scheme))) return null
  return href
}

/*
 * Each alternative stops at the character that would end it, so a long run of
 * unmatched markers is scanned once per start and not backtracked over.
 */
const INLINE = /`([^`\n]+)`|(!?)\[([^\]\[\n]{0,500})\]\(([^()\s]{1,2048})\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|\b_([^_\n]+)_\b/g

const inline = (source: string, depth = 0): I18nNode[] => {
  const nodes: I18nNode[] = []
  let end = 0
  for (const match of source.matchAll(INLINE)) {
    const [whole, code, bang, label, href, strong, star, underscore] = match
    if (match.index > end) nodes.push(text(source.slice(end, match.index)))
    end = match.index + whole.length
    const key = match.index
    const nested = (value: string) => (depth < 3 ? inline(value, depth + 1) : [text(value)])
    if (code !== undefined) {
      nodes.push(createElement('code', { key, className: 'rounded bg-secondary px-1 font-mono' }, text(code)))
    } else if (href !== undefined) {
      const target = safeHref(href)
      const shown = label || href
      nodes.push(
        target
          ? createElement('a', { key, href: target, target: '_blank', rel: 'noopener noreferrer', className: 'underline' }, text(bang ? `[${shown}]` : shown))
          : text(whole)
      )
    } else if (strong !== undefined) {
      nodes.push(createElement('strong', { key }, ...nested(strong)))
    } else {
      nodes.push(createElement('em', { key }, ...nested((star ?? underscore)!)))
    }
  }
  if (end < source.length) nodes.push(text(source.slice(end)))
  return nodes
}

const FENCE = /^```/
const HEADING = /^(#{1,6}) (.*)$/
const BULLET = /^[-*+] (.*)$/
const NUMBERED = /^\d{1,9}[.)] (.*)$/
const QUOTE = /^> ?(.*)$/

const startsBlock = (line: string): boolean => [FENCE, HEADING, BULLET, NUMBERED, QUOTE].some((pattern) => pattern.test(line))

export const renderMarkdown = (source: string): I18nNode[] => {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: I18nNode[] = []
  let at = 0

  const take = (matches: (line: string) => boolean): string[] => {
    const taken: string[] = []
    while (at < lines.length && matches(lines[at]!)) taken.push(lines[at++]!)
    return taken
  }

  while (at < lines.length) {
    const line = lines[at]!
    const key = at
    const heading = HEADING.exec(line)
    if (!line.trim()) {
      at++
    } else if (FENCE.test(line)) {
      at++
      const code = take((next) => !FENCE.test(next))
      at++
      blocks.push(createElement('pre', { key, className: 'overflow-x-auto rounded bg-secondary p-3 font-mono' }, createElement('code', null, text(code.join('\n')))))
    } else if (heading) {
      at++
      blocks.push(createElement(`h${heading[1]!.length}`, { key, className: 'font-semibold' }, ...inline(heading[2]!)))
    } else if (BULLET.test(line) || NUMBERED.test(line)) {
      const pattern = BULLET.test(line) ? BULLET : NUMBERED
      const items = take((next) => pattern.test(next))
      blocks.push(
        createElement(
          pattern === BULLET ? 'ul' : 'ol',
          { key, className: pattern === BULLET ? 'list-disc ps-6' : 'list-decimal ps-6' },
          ...items.map((item, index) => createElement('li', { key: index }, ...inline(pattern.exec(item)![1]!)))
        )
      )
    } else if (QUOTE.test(line)) {
      const quoted = take((next) => QUOTE.test(next)).map((next) => QUOTE.exec(next)![1]!)
      blocks.push(createElement('blockquote', { key, className: 'border-s-2 border-border ps-3' }, ...inline(quoted.join(' '))))
    } else {
      at++
      const rest = take((next) => !!next.trim() && !startsBlock(next))
      blocks.push(createElement('p', { key }, ...inline([line, ...rest].join(' '))))
    }
  }
  return blocks
}

export function MarkdownPreview({ source }: { source: string }) {
  return createElement('div', { className: 'flex flex-col gap-3 break-words' }, ...renderMarkdown(source))
}
