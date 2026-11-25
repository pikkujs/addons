import { sha256Hex } from './crypto.js'

/** A template whose name starts with this is offered for broadcasts. */
export const BROADCAST_PREFIX = 'broadcast-'

/** The double opt-in email the application has to provide. */
export const CONFIRM_TEMPLATE = 'subscribers-confirm'

/** What a broadcast template may read. `appName` comes from the application's theme. */
export const BROADCAST_VARIABLES: readonly string[] = ['name', 'unsubscribeUrl', 'appName']

/** One entry of the `EMAILS` export that `pikku emails generate` writes. */
export interface BroadcastTemplateAsset {
  readonly subject: string
  readonly variables: ReadonlyArray<string>
  /** Keyed by locale. `contentHash` covers the template, partials, theme and strings. */
  readonly hashes: Readonly<Record<string, { readonly contentHash: string }>>
}

export interface RenderedBroadcast {
  subject: string
  html: string
  text?: string
  hash: string
}

/**
 * The application's compiled templates, wired from the generated
 * `pikku-emails.gen.ts`: `templates` is `EMAILS` and `render` calls
 * `renderEmailTemplate`.
 */
export interface SubscribersEmails {
  templates: Readonly<Record<string, BroadcastTemplateAsset>>
  render: (request: { name: string; locale: string; data: Record<string, string> }) => RenderedBroadcast
}

export type TemplateProblemCode =
  | 'UNSUPPORTED_VARIABLES'
  | 'MISSING_SUBJECT'
  | 'MISSING_UNSUBSCRIBE_LINK'
  | 'MISSING_UNSUBSCRIBE_TEXT'
  | 'UNSAFE_NAME'
  | 'RENDER_FAILED'

export interface TemplateProblem {
  code: TemplateProblemCode
  /** The variables or locales the problem is about. */
  values: string[]
}

export const broadcastTemplate = (emails: SubscribersEmails, name: string): BroadcastTemplateAsset | undefined =>
  name.startsWith(BROADCAST_PREFIX) && Object.hasOwn(emails.templates, name) ? emails.templates[name] : undefined

/** One hash over what is deployed for the template, in every locale. */
export const templateVersion = (asset: BroadcastTemplateAsset): Promise<string> =>
  sha256Hex(
    JSON.stringify(
      Object.keys(asset.hashes)
        .sort()
        .map((locale) => [locale, asset.hashes[locale]!.contentHash])
    )
  )

/** The recipient's locale, else their language, else English, else the first one deployed. */
export const pickLocale = (asset: BroadcastTemplateAsset, wanted: string | null | undefined): string => {
  const locales = Object.keys(asset.hashes).sort()
  const normalize = (locale: string) => locale.toLowerCase().replaceAll('_', '-')
  const find = (target: string) => locales.find((locale) => normalize(locale) === target)
  const normalized = wanted ? normalize(wanted) : undefined
  return (
    (normalized ? (find(normalized) ?? find(normalized.split('-')[0]!)) : undefined) ?? find('en') ?? locales[0] ?? 'en'
  )
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" }

const decodeEntities = (value: string): string =>
  value.replace(/&(amp|lt|gt|quot|#39);/g, (_match, entity: string) => ENTITIES[entity]!)

/** The markup a reader can see or click: comments and non-rendered elements removed. */
const visibleMarkup = (html: string): string =>
  html.replace(/<!--[\s\S]*?(?:-->|$)/g, '').replace(/<(script|style|template|title|textarea|noscript)\b[\s\S]*?(?:<\/\1\s*>|$)/gi, '')

/**
 * Opening tags, read as a browser does: a quote opens a value only right after
 * `=`, so `>` inside a quoted value does not end the tag.
 */
const TAG = /<[a-z](?:=\s*"[^"]*"|=\s*'[^']*'|=(?!\s*["'])|[^>=])*>/gi

const ATTRIBUTE = /([^\s/>"'=][^\s/>=]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

const tags = (html: string): string[] => html.match(TAG) ?? []

const tagName = (tag: string): string => /^<([^\s/>]+)/.exec(tag)![1]!.toLowerCase()

/** The value a browser uses: of a repeated attribute, the first. */
const attribute = (tag: string, wanted: string): string | undefined => {
  for (const match of tag.slice(tagName(tag).length + 1, -1).matchAll(ATTRIBUTE)) {
    if (match[1]!.toLowerCase() === wanted) return decodeEntities(match[2] ?? match[3] ?? match[4] ?? '')
  }
  return undefined
}

/** Whether the HTML has an anchor that leads to exactly this address. */
export const hasLink = (html: string, url: string): boolean =>
  tags(visibleMarkup(html)).some((tag) => tagName(tag) === 'a' && attribute(tag, 'href') === url)

const singleLine = (value: string): string => value.replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim()

export interface CheckedBroadcast extends RenderedBroadcast {
  text: string
  problems: TemplateProblemCode[]
}

/**
 * Renders a template for one recipient and checks the result: it needs a subject
 * and a working unsubscribe link in both the HTML and the text part.
 */
export const renderBroadcast = (
  emails: SubscribersEmails,
  templateName: string,
  locale: string,
  recipient: { name: string; unsubscribeUrl: string }
): CheckedBroadcast => {
  const rendered = emails.render({ name: templateName, locale, data: { ...recipient } })
  const subject = singleLine(rendered.subject)
  const text = rendered.text ?? ''
  const problems: TemplateProblemCode[] = []
  if (!subject) problems.push('MISSING_SUBJECT')
  if (!hasLink(rendered.html, recipient.unsubscribeUrl)) problems.push('MISSING_UNSUBSCRIBE_LINK')
  if (!text.includes(recipient.unsubscribeUrl)) problems.push('MISSING_UNSUBSCRIBE_TEXT')
  return { subject, html: rendered.html, text, hash: rendered.hash, problems }
}

const PROBE_NAME = 'javascript:<x-probe a="1">'
const PROBE_URL = 'https://unsubscribe.invalid/probe?token=probe&check=1'

/**
 * A recipient's name is chosen by whoever signed up, so it must stay text. Inside
 * a tag it is refused even when quoted and escaped: unquoted, a space and what
 * follows become further attributes. So is a name inside a script or style.
 */
const letsNameAct = (html: string): boolean => {
  if (html.includes('<x-probe')) return true
  const markup = html.replace(/<!--[\s\S]*?(?:-->|$)/g, '')
  const code = markup.match(/<(script|style)\b[\s\S]*?(?:<\/\1\s*>|$)/gi) ?? []
  return [...tags(markup), ...code].some((part) => part.includes('x-probe'))
}

/**
 * Everything that stops a deployed template from being sent, found by rendering
 * it in every locale with probe values. No problems means it can be sent.
 */
export const inspectTemplate = (emails: SubscribersEmails, name: string, asset: BroadcastTemplateAsset): TemplateProblem[] => {
  const problems = new Map<TemplateProblemCode, Set<string>>()
  const report = (code: TemplateProblemCode, value: string) =>
    problems.set(code, (problems.get(code) ?? new Set()).add(value))

  for (const variable of asset.variables) {
    if (!BROADCAST_VARIABLES.includes(variable)) report('UNSUPPORTED_VARIABLES', variable)
  }
  for (const locale of Object.keys(asset.hashes).sort()) {
    try {
      const rendered = renderBroadcast(emails, name, locale, { name: PROBE_NAME, unsubscribeUrl: PROBE_URL })
      for (const code of rendered.problems) report(code, locale)
      if (letsNameAct(rendered.html)) report('UNSAFE_NAME', locale)
    } catch {
      report('RENDER_FAILED', locale)
    }
  }
  return Array.from(problems, ([code, values]) => ({ code, values: [...values] }))
}
