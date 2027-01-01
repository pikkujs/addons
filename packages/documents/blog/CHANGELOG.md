# @pikku/addon-blog

## 0.2.1

### Patch Changes

- ed33788: Marked as an extension, which Pikku now asks of an add-on that ships its own tables.

## 0.2.0

### Minor Changes

- 4f33dc7: A blog that stores its posts in the application's database: per-language slugs, tags, drafts and scheduling, lookup by a post's old path, an RSS feed, moderated guest comments and a Pikku Studio screen for authoring and moderation. Its posts and comments are declared as collections in `db/collections.ts`, with their handlers exported from `@pikku/addon-blog/collections`.
