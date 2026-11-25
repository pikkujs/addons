import { m } from '@/i18n/messages'
import { type I18nNode, type I18nString } from '@pikku/react'
import { useState } from 'react'
import { useAction, useBlog, useLoad, type Post } from './api.js'
import { MarkdownPreview } from './markdown.js'
import { Button, ConfirmButton, DateText, ErrorNote, INPUT, Page, Tabs, statusLabel } from './ui.js'

interface Draft {
  title: string
  slug: string
  language: string
  summary: string
  coverImage: string
  authorName: string
  tags: string
  originalPath: string
  body: string
  commentsEnabled: boolean
  commentsModerated: boolean
}

const EMPTY: Draft = {
  title: '',
  slug: '',
  language: 'en',
  summary: '',
  coverImage: '',
  authorName: '',
  tags: '',
  originalPath: '',
  body: '',
  commentsEnabled: false,
  commentsModerated: true,
}

const draftOf = (post: Post): Draft => ({
  title: post.title,
  slug: post.slug,
  language: post.language,
  summary: post.summary ?? '',
  coverImage: post.coverImage ?? '',
  authorName: post.authorName ?? '',
  tags: post.tags.join(', '),
  originalPath: post.originalPath ?? '',
  body: post.body,
  commentsEnabled: post.commentsEnabled,
  commentsModerated: post.commentsModerated,
})

/** An empty optional field clears the column. */
const fieldsOf = (draft: Draft) => ({
  title: draft.title,
  slug: draft.slug.trim(),
  language: draft.language.trim(),
  summary: draft.summary || null,
  coverImage: draft.coverImage.trim() || null,
  authorName: draft.authorName.trim() || null,
  tags: draft.tags
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean),
  originalPath: draft.originalPath.trim() || null,
  body: draft.body,
  commentsEnabled: draft.commentsEnabled,
  commentsModerated: draft.commentsModerated,
})

export default function PostEditor({ params, navigate }: { params: Record<string, string>; navigate: (path: string) => void }) {
  const blog = useBlog()
  const id = params.postId === 'new' ? undefined : params.postId
  const loaded = useLoad(id ?? 'new', async () => (id ? await blog('getPost', { id }) : null))
  const back = <Button label={m.blog_editor__back()} onClick={() => navigate('/blog')} />

  if (loaded.data === undefined) {
    return (
      <Page title={m.blog_editor__title()} actions={back}>
        <ErrorNote error={loaded.error} onRetry={() => void loaded.reload()} />
        {loaded.error ? null : <p>{m.blog_common__loading()}</p>}
      </Page>
    )
  }
  // Keyed by the post, so the form starts again from another post's values.
  return <Form key={id ?? 'new'} initial={loaded.data} navigate={navigate} back={back} />
}

function Form({ initial, navigate, back }: { initial: Post | null; navigate: (path: string) => void; back: I18nNode }) {
  const blog = useBlog()
  const [post, setPost] = useState(initial)
  const [draft, setDraft] = useState(initial ? draftOf(initial) : EMPTY)
  const [stored, setStored] = useState(draft)
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const [when, setWhen] = useState('')
  const [saved, setSaved] = useState(false)
  const action = useAction()
  const dirty = JSON.stringify(draft) !== JSON.stringify(stored)

  const set = <Key extends keyof Draft>(key: Key, value: Draft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }))
    setSaved(false)
  }

  const adopt = (next: Post) => {
    setPost(next)
    setDraft(draftOf(next))
    setStored(draftOf(next))
  }

  const save = () =>
    void action.run(async () => {
      const next = post ? await blog('updatePost', { id: post.id, ...fieldsOf(draft) }) : await blog('createPost', fieldsOf(draft))
      adopt(next)
      setSaved(true)
      if (!post) navigate(`/blog/edit/${encodeURIComponent(next.id)}`)
    })

  const changePublication = (change: () => Promise<Post>) =>
    void action.run(async () => {
      // Publication changes leave the written fields alone, so the form keeps them.
      setPost(await change())
      setSaved(false)
    })

  const text = (key: Exclude<keyof Draft, 'commentsEnabled' | 'commentsModerated' | 'body' | 'summary'>, label: I18nString, hint?: I18nString) => (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-semibold">{label}</span>
      <input className={INPUT} name={key} value={draft[key]} onChange={(event) => set(key, event.target.value)} />
      {hint ? <span className="text-muted-foreground">{hint}</span> : null}
    </label>
  )

  const check = (key: 'commentsEnabled' | 'commentsModerated', label: I18nString) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={key} checked={draft[key]} onChange={(event) => set(key, event.target.checked)} />
      <span>{label}</span>
    </label>
  )

  return (
    <Page title={post ? m.blog_editor__title() : m.blog_editor__new_title()} actions={back}>
      <ErrorNote error={action.error} />
      {saved ? <p role="status">{m.blog_editor__saved()}</p> : null}
      <div className="grid gap-4 md:grid-cols-2">
        {text('title', m.blog_editor__field_title())}
        {text('slug', m.blog_editor__field_slug(), m.blog_editor__slug_hint())}
        {text('language', m.blog_editor__field_language(), m.blog_editor__language_hint())}
        {text('authorName', m.blog_editor__field_author())}
        {text('tags', m.blog_editor__field_tags())}
        {text('coverImage', m.blog_editor__field_cover())}
        {text('originalPath', m.blog_editor__field_original_path(), m.blog_editor__original_path_hint())}
      </div>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-semibold">{m.blog_editor__field_summary()}</span>
        <textarea className={INPUT} name="summary" rows={2} maxLength={1000} value={draft.summary} onChange={(event) => set('summary', event.target.value)} />
      </label>
      <Tabs
        label={m.blog_editor__field_body()}
        value={tab}
        options={[
          { value: 'write', label: m.blog_editor__tab_write() },
          { value: 'preview', label: m.blog_editor__tab_preview() },
        ]}
        onChange={setTab}
      />
      {tab === 'write' ? (
        <textarea
          className={`${INPUT} min-h-80 font-mono`}
          name="body"
          aria-label={m.blog_editor__field_body()}
          rows={16}
          value={draft.body}
          onChange={(event) => set('body', event.target.value)}
        />
      ) : (
        <section className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">{m.blog_editor__preview_note()}</p>
          <div className="rounded-md border border-border p-4">
            <MarkdownPreview source={draft.body} fallback={<p role="alert">{m.blog_editor__preview_failed()}</p>} />
          </div>
        </section>
      )}
      <div className="flex flex-col gap-2">
        {check('commentsEnabled', m.blog_editor__comments_enabled())}
        {check('commentsModerated', m.blog_editor__comments_moderated())}
      </div>
      <div className="flex gap-2">
        <Button primary label={post ? m.blog_editor__save() : m.blog_editor__create()} onClick={save} disabled={action.busy || (!!post && !dirty)} />
      </div>
      {post ? (
        <section className="flex flex-col gap-3 rounded-md border border-border p-4">
          <h2 className="font-semibold">{m.blog_editor__publication()}</h2>
          <p className="flex gap-3 text-sm">
            <span>{statusLabel(post.status)}</span>
            <DateText value={post.publishedAt} />
          </p>
          {dirty ? <p className="text-sm text-muted-foreground">{m.blog_editor__unsaved()}</p> : null}
          <div className="flex flex-wrap items-end gap-2">
            {post.status === 'published' ? null : (
              <Button label={m.blog_editor__publish_now()} disabled={dirty || action.busy} onClick={() => changePublication(() => blog('publishPost', { id: post.id }))} />
            )}
            <label className="flex flex-col gap-1 text-sm">
              <span>{m.blog_editor__schedule_at()}</span>
              <input type="datetime-local" name="publishedAt" className={INPUT} value={when} onChange={(event) => setWhen(event.target.value)} />
            </label>
            <Button
              label={m.blog_editor__schedule()}
              disabled={!when || dirty || action.busy}
              onClick={() => changePublication(() => blog('publishPost', { id: post.id, publishedAt: new Date(when).toISOString() }))}
            />
            {post.status === 'draft' ? null : (
              <ConfirmButton
                label={m.blog_common__unpublish()}
                question={m.blog_common__confirm_unpublish()}
                disabled={dirty || action.busy}
                onConfirm={() => changePublication(() => blog('unpublishPost', { id: post.id }))}
              />
            )}
            <ConfirmButton
              label={m.blog_common__delete()}
              question={m.blog_common__confirm_delete_post()}
              disabled={action.busy}
              onConfirm={() =>
                void action.run(async () => {
                  await blog('deletePost', { id: post.id })
                  navigate('/blog')
                })
              }
            />
          </div>
          <p className="text-sm text-muted-foreground">{m.blog_editor__schedule_hint()}</p>
        </section>
      ) : null}
    </Page>
  )
}
