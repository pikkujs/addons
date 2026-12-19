import { defineScope } from '@pikku/core/scope'

/**
 * The one capability the owner functions require. Wire it to the owner's role
 * or session grants; the public booking functions need no scope.
 */
defineScope({
  scheduler: {
    displayName: 'Scheduler',
    description: 'Manage appointment types, availability and appointments',
    scopes: {
      manage: { description: 'Edit appointment types and availability, list and cancel appointments' },
    },
  },
})
