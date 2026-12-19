import { defineScope } from '@pikku/core/scope'

/** The one capability the owner functions require. The public signup functions need no scope. */
defineScope({
  subscribers: {
    displayName: 'Subscribers',
    description: 'Manage subscribers and send broadcast emails to them',
    scopes: {
      manage: { description: 'Manage subscribers, lists and tags, and preview and send broadcasts' },
    },
  },
})
