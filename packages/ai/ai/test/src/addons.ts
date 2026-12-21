import { wireAddon } from '#pikku/addon'

wireAddon({
  name: 'ai',
  package: '@pikku/addon-ai',
  auth: true,
  expose: ['getBudgetStatus'],
  mcp: true,
})
