import { m } from '@/i18n/messages'
import { asI18n, type I18nString } from '@pikku/react'
import { useState } from 'react'
import { errorCode, errorText, useSubscribers, type Preview as Rendered, type Template } from './rpc.js'

interface Props {
  template: Template
  listIds: string[]
  tagIds: string[]
  onSent: () => void
  /** The deployed template changed. Reloading replaces this component, so the parent shows the message. */
  onOutdated: (message: I18nString) => void
}

/** Preview, test send, and the confirm that names what was previewed. */
export const Preview = ({ template, listIds, tagIds, onSent, onOutdated }: Props) => {
  const call = useSubscribers()
  const [locale, setLocale] = useState<string | undefined>(undefined)
  const [preview, setPreview] = useState<Rendered | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<I18nString | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setNotice(null)
    try {
      await action()
    } catch (failure) {
      const code = errorCode(failure)
      if (code === 'TEMPLATE_CHANGED' || code === 'AUDIENCE_CHANGED') {
        setPreview(null)
        setConfirmed(false)
        if (code === 'TEMPLATE_CHANGED') onOutdated(errorText(failure))
      }
      setNotice(errorText(failure))
    } finally {
      setBusy(false)
    }
  }

  const load = () =>
    run(async () => {
      setConfirmed(false)
      setPreview(await call('previewBroadcast', { templateName: template.name, locale, listIds, tagIds }))
    })

  const sendTest = (shown: Rendered) =>
    run(async () => {
      const { to } = await call('sendTestEmail', {
        templateName: shown.templateName,
        templateVersion: shown.templateVersion,
        locale: shown.locale,
      })
      setNotice(m.subscribers_test__sent({ to }))
    })

  const send = (shown: Rendered) =>
    run(async () => {
      setConfirmed(false)
      const { recipientCount } = await call('sendBroadcast', {
        templateName: shown.templateName,
        templateVersion: shown.templateVersion,
        listIds,
        tagIds,
        audienceHash: shown.audienceHash,
        confirm: true,
      })
      setPreview(null)
      setNotice(m.subscribers_send__started({ count: recipientCount }))
      onSent()
    })

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">{m.subscribers_preview__title()}</h2>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2">
          <span>{m.subscribers_preview__locale()}</span>
          <select
            className="rounded border px-2 py-1"
            value={locale ?? preview?.locale ?? ''}
            onChange={(event) => {
              setLocale(event.target.value || undefined)
              setPreview(null)
              setConfirmed(false)
            }}
          >
            <option value="">{m.subscribers_preview__default_locale()}</option>
            {template.locales.map((code) => (
              <option key={code} value={code}>
                {asI18n(code)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="rounded border px-3 py-1" disabled={busy} onClick={() => void load()}>
          {m.subscribers_action__preview()}
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {preview && (
        <>
          <p className="font-medium">{asI18n(preview.subject)}</p>
          <iframe
            className="h-96 w-full rounded border bg-white"
            title={m.subscribers_preview__title()}
            sandbox=""
            srcDoc={preview.html}
          />
          <details>
            <summary>{m.subscribers_preview__text()}</summary>
            <pre className="whitespace-pre-wrap text-sm">{asI18n(preview.text)}</pre>
          </details>
          <p>{m.subscribers_preview__recipients({ count: preview.recipientCount })}</p>
          {preview.tooManyRecipients && <p role="alert">{m.subscribers_error__too_many_recipients()}</p>}
          <button
            type="button"
            className="self-start rounded border px-3 py-1"
            disabled={busy}
            onClick={() => void sendTest(preview)}
          >
            {m.subscribers_action__send_test()}
          </button>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={!preview.recipientCount || preview.tooManyRecipients}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            <span>
              {m.subscribers_send__confirm({
                template: preview.templateName,
                version: preview.templateVersion.slice(0, 12),
                count: preview.recipientCount,
              })}
            </span>
          </label>
          <button
            type="button"
            className="self-start rounded border px-3 py-1 font-medium"
            disabled={busy || !confirmed}
            onClick={() => void send(preview)}
          >
            {m.subscribers_action__send({ count: preview.recipientCount })}
          </button>
        </>
      )}
    </section>
  )
}
