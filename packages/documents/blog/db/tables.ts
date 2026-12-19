import { defineTables } from '@pikku/core/db'

/**
 * The tables this addon ships. `pikku all` publishes the declaration and the
 * consumer's `pikku db generate` creates the tables in its own migrations.
 * Every name carries the prefix the consumer wires the addon under (`blog_`).
 *
 * Instants are UTC ISO-8601 text with a fixed `.sssZ` shape, so string order is
 * time order on every engine.
 */
export const tables = defineTables({
  blogPost: {
    columns: {
      id: { type: 'key', primaryKey: true },
      language: { type: 'key', required: true, maxLength: 35 },
      slug: { type: 'key', required: true, maxLength: 200 },
      title: { type: 'text', required: true, maxLength: 200 },
      body: { type: 'text', required: true, maxLength: 200_000 },
      summary: { type: 'text', maxLength: 1000 },
      coverImage: { type: 'text', maxLength: 2048 },
      authorId: { type: 'key', required: true, index: true },
      authorName: { type: 'key', index: true, maxLength: 100 },
      status: { type: 'text', required: true, default: 'draft', enum: ['draft', 'scheduled', 'published'] },
      publishedAt: { type: 'key', index: true },
      originalPath: { type: 'key', unique: true, maxLength: 255 },
      commentsEnabled: { type: 'integer', required: true, default: 0, min: 0, max: 1 },
      commentsModerated: { type: 'integer', required: true, default: 1, min: 0, max: 1 },
      createdAt: { type: 'text', required: true },
      updatedAt: { type: 'text', required: true },
    },
    unique: [['language', 'slug']],
  },
  blogPostTag: {
    columns: {
      postId: { references: 'blogPost.id', required: true, onDelete: 'cascade' },
      tag: { type: 'key', required: true, index: true, maxLength: 50 },
    },
    primaryKey: ['postId', 'tag'],
  },
  blogComment: {
    columns: {
      id: { type: 'key', primaryKey: true },
      postId: { references: 'blogPost.id', required: true, onDelete: 'cascade', index: true },
      authorName: { type: 'text', required: true, security: 'pii', maxLength: 100 },
      authorEmail: { type: 'text', required: true, security: 'pii', format: 'email', maxLength: 254 },
      body: { type: 'text', required: true, maxLength: 5000 },
      status: { type: 'key', required: true, default: 'pending', index: true, enum: ['pending', 'approved', 'rejected'] },
      createdAt: { type: 'text', required: true },
      moderatedAt: { type: 'text' },
    },
  },
})
