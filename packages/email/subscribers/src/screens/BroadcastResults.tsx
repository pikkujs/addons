import { m } from '@/i18n/messages'
import { asI18n, type I18nString } from '@pikku/react'
import { useCallback, useEffect, useState } from 'react'
import { errorText, useSubscribers, type Broadcast, type BroadcastDetail } from './rpc.js'

const POLL_MS = 3000

const STATUS: Record<Broadcast['status'], () => I18nString> = {
  queued: () => m.subscribers_status__queued(),
  sending: () => m.subscribers_status__sending(),
  sent: () => m.subscribers_status__sent(),
  halted: () => m.subscribers_status__halted(),
}

const HALT: Record<NonNullable<Broadcast['haltReason']>, () => I18nString> = {
  'template-missing': () => m.subscribers_halt__template_missing(),
  'template-changed': () => m.subscribers_halt__template_changed(),
  'template-error': () => m.subscribers_halt__template_error(),
  'provider-errors': () => m.subscribers_halt__provider_errors(),
  owner: () => m.subscribers_halt__owner(),
}

const RECIPIENT: Record<BroadcastDetail['problems'][number]['status'], () => I18nString> = {
  sending: () => m.subscribers_recipient__unknown(),
  failed: () => m.subscribers_recipient__failed(),
  skipped: () => m.subscribers_recipient__skipped(),
}

export const BroadcastResults = ({ refreshKey }: { refreshKey: number }) => {
  const call = useSubscribers()
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([])
  const [detail, setDetail] = useState<BroadcastDetail | null>(null)
  const [error, setError] = useState<I18nString | null>(null)
  const openId = detail?.id

  const load = useCallback(
    async (id?: string) => {
      try {
        setBroadcasts((await call('listBroadcasts', {})).broadcasts)
        if (id) setDetail(await call('getBroadcast', { broadcastId: id }))
        setError(null)
      } catch (failure) {
        setError(errorText(failure))
      }
    },
    [call]
  )

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const running = broadcasts.some((broadcast) => broadcast.status === 'queued' || broadcast.status === 'sending')
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => void load(openId), POLL_MS)
    return () => clearInterval(timer)
  }, [running, load, openId])

  const resume = async (broadcastId: string, retryFailed: boolean) => {
    try {
      await call('resumeBroadcast', { broadcastId, retryFailed })
      await load(broadcastId)
    } catch (failure) {
      setError(errorText(failure))
    }
  }

  const stop = async (broadcastId: string) => {
    try {
      await call('haltBroadcast', { broadcastId })
      await load(broadcastId)
    } catch (failure) {
      // Reload first: loading clears the error.
      await load(broadcastId)
      setError(errorText(failure))
    }
  }

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">{m.subscribers_results__title()}</h2>
        <button type="button" className="rounded border px-3 py-1" onClick={() => void load(openId)}>
          {m.subscribers_action__refresh()}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {broadcasts.length === 0 && <p>{m.subscribers_results__empty()}</p>}
      {broadcasts.map((broadcast) => {
        const name = broadcast.templateName
        const version = broadcast.templateVersion.slice(0, 12)
        const date = new Date(broadcast.createdAt).toLocaleString()
        const { counts } = broadcast
        return (
          <article key={broadcast.id} className="flex flex-col gap-1 rounded border p-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{asI18n(name)}</span>
              <span className="text-sm opacity-70">{m.subscribers_templates__version({ version })}</span>
              <span>{STATUS[broadcast.status]()}</span>
              <span className="text-sm opacity-70">{asI18n(date)}</span>
            </div>
            <p className="text-sm">
              {m.subscribers_results__counts({
                total: broadcast.recipientCount,
                sent: counts.sent,
                pending: counts.pending,
                failed: counts.failed,
                skipped: counts.skipped,
              })}
            </p>
            {counts.sending > 0 && (
              <p className="text-sm">{m.subscribers_results__unknown({ count: counts.sending })}</p>
            )}
            {broadcast.haltReason && <p role="alert">{HALT[broadcast.haltReason]()}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="rounded border px-3 py-1" onClick={() => void load(broadcast.id)}>
                {m.subscribers_action__details()}
              </button>
              {(broadcast.status === 'queued' || broadcast.status === 'sending') && (
                <button
                  type="button"
                  className="rounded border px-3 py-1"
                  onClick={() => {
                    if (window.confirm(m.subscribers_results__stop_warning())) void stop(broadcast.id)
                  }}
                >
                  {m.subscribers_action__stop()}
                </button>
              )}
              {broadcast.status !== 'sent' && (
                <button
                  type="button"
                  className="rounded border px-3 py-1"
                  onClick={() => void resume(broadcast.id, false)}
                >
                  {m.subscribers_action__resume()}
                </button>
              )}
              {counts.failed > 0 && (
                <button
                  type="button"
                  className="rounded border px-3 py-1"
                  onClick={() => {
                    if (window.confirm(m.subscribers_results__retry_warning())) void resume(broadcast.id, true)
                  }}
                >
                  {m.subscribers_action__retry_failed()}
                </button>
              )}
            </div>
            {detail?.id === broadcast.id && (
              <ul className="text-sm">
                {detail.problems.length === 0 && <li>{m.subscribers_results__no_problems()}</li>}
                {detail.problems.map((problem) => {
                  const who = problem.email ?? problem.subscriberId
                  const reason = problem.detail
                  return (
                    <li key={problem.subscriberId} className="flex flex-wrap gap-2">
                      <span>{asI18n(who)}</span>
                      <span>{RECIPIENT[problem.status]()}</span>
                      {reason && <span className="opacity-70">{asI18n(reason)}</span>}
                    </li>
                  )
                })}
              </ul>
            )}
          </article>
        )
      })}
    </section>
  )
}
