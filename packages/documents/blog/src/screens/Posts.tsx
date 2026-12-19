import { m } from '@/i18n/messages'
import { asI18n } from '@pikku/react'
import { useEffect, useState } from 'react'
import { useAction, useBlog, useLoad, type PostStatus } from './api.js'
import { Button, ConfirmButton, DateText, ErrorNote, Page, Pager, Tabs, statusLabel } from './ui.js'

const LIMIT = 20
const FILTERS = ['all', 'draft', 'scheduled', 'published'] as const

export default function Posts({ navigate }: { navigate: (path: string) => void }) {
  const blog = useBlog()
  const [status, setStatus] = useState<PostStatus | 'all'>('all')
  const [offset, setOffset] = useState(0)
  const list = useLoad(`${status}:${offset}`, () => blog('listAllPosts', { status: status === 'all' ? undefined : status, limit: LIMIT, offset }))
  const action = useAction()

  // Deleting the last post of a page would otherwise leave an empty page behind.
  useEffect(() => {
    if (list.data && !list.data.posts.length && offset > 0) setOffset(Math.max(0, offset - LIMIT))
  }, [list.data, offset])

  const change = async (run: () => Promise<unknown>) => {
    await action.run(run)
    await list.reload()
  }

  return (
    <Page title={m.blog_posts__title()} actions={<Button primary label={m.blog_posts__new()} onClick={() => navigate('/blog/edit/new')} />}>
      <Tabs
        label={m.blog_posts__filter()}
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
      {list.data && !list.data.posts.length ? <p>{m.blog_posts__empty()}</p> : null}
      {list.data?.posts.length ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-start">
              <th className="p-2 text-start">{m.blog_posts__column_title()}</th>
              <th className="p-2 text-start">{m.blog_posts__column_status()}</th>
              <th className="p-2 text-start">{m.blog_posts__column_language()}</th>
              <th className="p-2 text-start">{m.blog_posts__column_date()}</th>
              <th className="p-2 text-start">{m.blog_posts__column_actions()}</th>
            </tr>
          </thead>
          <tbody>
            {list.data.posts.map((post) => (
              <tr key={post.id} className="border-b border-border">
                <td className="p-2">
                  <span className="block font-semibold">{asI18n(post.title)}</span>
                  <span className="block text-muted-foreground">{asI18n(post.slug)}</span>
                </td>
                <td className="p-2">{statusLabel(post.status)}</td>
                <td className="p-2">{asI18n(post.language)}</td>
                <td className="p-2">
                  <DateText value={post.publishedAt} />
                </td>
                <td className="p-2">
                  <div className="flex flex-wrap gap-2">
                    <Button label={m.blog_posts__edit()} onClick={() => navigate(`/blog/edit/${encodeURIComponent(post.id)}`)} />
                    {post.status === 'draft' ? null : (
                      <ConfirmButton
                        label={m.blog_common__unpublish()}
                        question={m.blog_common__confirm_unpublish()}
                        disabled={action.busy}
                        onConfirm={() => void change(() => blog('unpublishPost', { id: post.id }))}
                      />
                    )}
                    <ConfirmButton
                      label={m.blog_common__delete()}
                      question={m.blog_common__confirm_delete_post()}
                      disabled={action.busy}
                      onConfirm={() => void change(() => blog('deletePost', { id: post.id }))}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {list.data ? <Pager offset={offset} limit={LIMIT} total={list.data.total} onChange={setOffset} /> : null}
    </Page>
  )
}
