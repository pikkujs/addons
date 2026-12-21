import { defineScope } from '@pikku/core/scope'

/**
 * The one capability the authoring and moderation functions require. Wire it to
 * the editor's role or session grants; the public functions need no scope.
 */
defineScope({
  blog: {
    displayName: 'Blog',
    description: 'Write and publish blog posts and moderate comments',
    scopes: {
      manage: { description: 'Create, edit, publish and delete posts; read, approve, reject and delete comments' },
    },
  },
})
