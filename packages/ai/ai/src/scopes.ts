import { defineScope } from '#pikku/addon/scopes'
defineScope({
  gateway: {
    displayName: 'AI gateway',
    description: 'Use approved models and manage their allowances',
    scopes: {
      inference: {
        description: 'AI model requests',
        scopes: { invoke: { description: 'Run approved models' } },
      },
      models: {
        description: 'Models',
        scopes: {
          read: { description: 'Discover approved models and capabilities' },
        },
      },
      prices: {
        description: 'Model pricing',
        scopes: {
          read: { description: 'Inspect prices and estimates' },
          manage: { description: 'Import and activate reviewed prices' },
        },
      },
      keys: {
        description: 'Key management',
        scopes: {
          read: { description: 'Inspect credential grants' },
          issue: { description: 'Issue and rotate credentials' },
          manage: { description: 'Change and revoke credentials' },
        },
      },
      budgets: {
        description: 'Spending limits',
        scopes: {
          read: { description: 'View permitted spending limits' },
          manage: { description: 'Change spending limits' },
        },
      },
      policies: {
        description: 'Subject policies',
        scopes: { manage: { description: 'Replace policies for a subject' } },
      },
      routes: {
        description: 'Model routes',
        scopes: {
          read: { description: 'Inspect routing configuration' },
          manage: { description: 'Change routing configuration' },
        },
      },
      delivery: {
        description: 'Event delivery',
        scopes: {
          manage: { description: 'Configure and replay usage deliveries' },
        },
      },
      usage: {
        description: 'Usage reporting',
        scopes: {
          read: { description: 'Read aggregate usage' },
          export: { description: 'Read immutable usage events' },
          reconcile: { description: 'Reconcile unresolved usage' },
        },
      },
    },
  },
})
