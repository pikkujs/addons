import { wireAddon } from '#pikku/addon'
wireAddon({
  name: 'ai',
  package: '@pikku/addon-ai',
  auth: true,
  expose: [
    'getBudgetStatus',
    'listModels',
    'getModelCapabilities',
    'estimateCost',
    'getUsageSummary',
  ],
  mcp: true,
})
