import { m } from '@/i18n/messages'
import { asI18n, sep, type I18nNode, type I18nString } from '@pikku/react'
import { useState } from 'react'
import type { CommentStatus, PostStatus } from './api.js'

const BUTTON = 'rounded-md border border-border px-3 py-1.5 text-sm disabled:opacity-50'

export const INPUT = 'w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm'

export function Button({ label, onClick, disabled, primary }: { label: I18nString; onClick: () => void; disabled?: boolean; primary?: boolean }) {
  return (
    <button type="button" className={primary ? `${BUTTON} bg-primary text-primary-foreground` : BUTTON} onClick={onClick} disabled={disabled}>
      {label}
    </button>
  )
}

/** A destructive action: the first click asks, the second does it. */
export function ConfirmButton({ label, question, onConfirm, disabled }: { label: I18nString; question: I18nString; onConfirm: () => void; disabled?: boolean }) {
  const [asking, setAsking] = useState(false)
  if (!asking) return <Button label={label} onClick={() => setAsking(true)} disabled={disabled} />
  return (
    <span role="group" aria-label={question} className="inline-flex flex-wrap items-center gap-2">
      <span className="text-sm">{question}</span>
      <button
        type="button"
        className={`${BUTTON} border-destructive text-destructive`}
        disabled={disabled}
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
      >
        {label}
      </button>
      <Button label={m.blog_common__cancel()} onClick={() => setAsking(false)} />
    </span>
  )
}

export function ErrorNote({ error, onRetry }: { error?: string; onRetry?: () => void }) {
  if (!error) return null
  return (
    <div role="alert" className="flex items-center gap-3 rounded-md border border-destructive p-3 text-sm text-destructive">
      <span>{asI18n(error)}</span>
      {onRetry ? <Button label={m.blog_common__retry()} onClick={onRetry} /> : null}
    </div>
  )
}

export const statusLabel = (status: PostStatus | CommentStatus | 'all'): I18nString =>
  ({
    all: m.blog_status__all,
    draft: m.blog_status__draft,
    scheduled: m.blog_status__scheduled,
    published: m.blog_status__published,
    pending: m.blog_status__pending,
    approved: m.blog_status__approved,
    rejected: m.blog_status__rejected,
  })[status]()

export function Tabs<Value extends string>({ label, value, options, onChange }: { label: I18nString; value: Value; options: readonly { value: Value; label: I18nString }[]; onChange: (value: Value) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          className={option.value === value ? `${BUTTON} bg-secondary font-semibold` : BUTTON}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export function Pager({ offset, limit, total, onChange }: { offset: number; limit: number; total: number; onChange: (offset: number) => void }) {
  if (total <= limit && offset === 0) return null
  return (
    <div className="flex items-center gap-3 text-sm">
      <Button label={m.blog_common__previous()} disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))} />
      <span>{m.blog_common__range({ from: String(Math.min(offset + 1, total)), to: String(Math.min(offset + limit, total)), total: String(total) })}</span>
      <Button label={m.blog_common__next()} disabled={offset + limit >= total} onClick={() => onChange(offset + limit)} />
    </div>
  )
}

export function Page({ title, actions, children }: { title: I18nString; actions?: I18nNode; children: I18nNode }) {
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{title}</h1>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </header>
      {children}
    </div>
  )
}

export function DateText({ value }: { value: string | null }) {
  if (!value) return <span>{sep('—')}</span>
  const formatted: string = new Date(value).toLocaleString()
  return <time dateTime={value}>{asI18n(formatted)}</time>
}
