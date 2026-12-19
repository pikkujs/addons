import { m } from '@/i18n/messages'
import { asI18n } from '@pikku/react'
import { useEffect, useState } from 'react'
import { useAction, useBlog, useLoad, type CommentStatus } from './api.js'
import { Button, ConfirmButton, DateText, ErrorNote, Page, Pager, Tabs, statusLabel } from './ui.js'

const LIMIT = 20
const FILTERS = ['pending', 'approved', 'rejected', 'all'] as const

export default function Comments({ navigate }: { navigate: (path: string) => void }) {
  const blog = useBlog()
  const [status, setStatus] = useState<CommentStatus | 'all'>('pending')
  const [offset, setOffset] = useState(0)
  const list = useLoad(`${status}:${offset}`, () => blog('listAllComments', { status: status === 'all' ? undefined : status, limit: LIMIT, offset }))
  const action = useAction()

  // Moderating the last comment of a page would otherwise leave an empty page behind.
  useEffect(() => {
    if (list.data && !list.data.comments.length && offset > 0) setOffset(Math.max(0, offset - LIMIT))
  }, [list.data, offset])

  const change = async (run: () => Promise<unknown>) => {
    await action.run(run)
    await list.reload()
  }

  return (
    <Page title={m.blog_comments__title()}>
      <Tabs
        label={m.blog_comments__filter()}
        value={status}
        options={FILTERS.map((value) => ({ value, label: statusLabel(value) }))}
        onChange={(value) => {
          setStatus(value)
          setOffset(0)
        }}
      />
      <ErrorNote error={action.error} />
      <ErrorNote error={list.error} onRetry={() => void list.reload()} />
      {!list.data && !list.error ? <p>{m.blog_common__loading()}</p> : null}
      {list.data && !list.data.comments.length ? <p>{m.blog_comments__empty()}</p> : null}
      <ul className="flex flex-col gap-3">
        {list.data?.comments.map((comment) => (
          <li key={comment.id} className="flex flex-col gap-2 rounded-md border border-border p-4 text-sm">
            <p className="flex flex-wrap gap-3">
              <strong>{asI18n(comment.name)}</strong>
              <span className="text-muted-foreground">{asI18n(comment.email)}</span>
              <DateText value={comment.createdAt} />
              <span>{statusLabel(comment.status)}</span>
            </p>
            <p className="whitespace-pre-wrap break-words">{asI18n(comment.body)}</p>
            <div className="flex flex-wrap gap-2">
              {comment.status === 'approved' ? null : (
                <Button primary label={m.blog_comments__approve()} disabled={action.busy} onClick={() => void change(() => blog('approveComment', { id: comment.id }))} />
              )}
              {comment.status === 'rejected' ? null : (
                <ConfirmButton
                  label={m.blog_comments__reject()}
                  question={m.blog_common__confirm_reject()}
                  disabled={action.busy}
                  onConfirm={() => void change(() => blog('rejectComment', { id: comment.id }))}
                />
              )}
              <ConfirmButton
                label={m.blog_common__delete()}
                question={m.blog_common__confirm_delete_comment()}
                disabled={action.busy}
                onConfirm={() => void change(() => blog('deleteComment', { id: comment.id }))}
              />
              <Button label={m.blog_comments__view_post()} onClick={() => navigate(`/blog/edit/${encodeURIComponent(comment.postId)}`)} />
            </div>
          </li>
        ))}
      </ul>
      {list.data ? <Pager offset={offset} limit={LIMIT} total={list.data.total} onChange={setOffset} /> : null}
    </Page>
  )
}
