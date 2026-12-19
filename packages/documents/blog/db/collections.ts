import { defineCollections } from '@pikku/core/collections'
import type { tables } from './tables.js'

/**
 * What the collection backend may show and change of the blog. An app switches a
 * collection on in its own `db/collections.ts` with `{ from: 'blog' }`, and can only
 * switch parts of it off or add checks. Every read and write goes through the
 * handlers in `src/crud.ts`: publication changes through actions only.
 */
export const collections = defineCollections<typeof tables>()({
  blogPost: {
    label: 'Posts',
    title: 'title',
    badge: 'status',
    list: {
      columns: ['title', 'slug', 'language', 'status', 'publishedAt', 'updatedAt'],
      filter: ['status', 'language'],
      sort: ['title', 'publishedAt', 'updatedAt'],
      search: ['title', 'slug'],
    },
    edit: {
      language: true,
      title: true,
      slug: true,
      body: 'richtext',
      summary: 'longtext',
      coverImage: { help: 'An http(s) URL or an asset reference. Nothing is uploaded' },
      authorName: { label: 'Byline' },
      originalPath: { help: 'The path the post had on the old site' },
      commentsEnabled: { label: 'Comments (1 on, 0 off)' },
      commentsModerated: { label: 'Moderate comments (1 on, 0 off)' },
      tags: { input: 'tags', maxItems: 20, maxLength: 50 },
    },
    detail: ['authorId', 'createdAt'],
    create: true,
    delete: true,
    actions: {
      publish: { label: 'Publish', input: ['publishedAt'] },
      unpublish: { label: 'Unpublish', confirm: 'Turn this post back into a draft?' },
    },
  },
  blogComment: {
    label: 'Comments',
    title: 'authorName',
    badge: 'status',
    list: {
      columns: ['authorName', 'body', 'status', 'createdAt', 'postId'],
      filter: ['status', 'postId'],
      sort: ['createdAt'],
      search: ['body'],
    },
    detail: ['moderatedAt'],
    submitted: ['authorName', 'authorEmail', 'body'],
    pii: ['authorName', 'authorEmail'],
    delete: true,
    actions: {
      approve: { label: 'Approve' },
      reject: { label: 'Reject' },
    },
  },
})
