import { defineScope } from '#pikku/addon/scopes'
defineScope({
  gateway: {
    displayName: 'AI gateway',
    description: 'Use approved AI models and manage their allowances',
    scopes: {
      budgets: {
        description: 'AI spending limits',
        scopes: {
          read: { description: 'View spending limits on the current key' },
        },
      },
    },
  },
})
