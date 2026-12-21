import { pikkuSessionlessFunc } from '#pikku/function'
import {
  OfflineCatalog,
  fixtureCatalog,
  lockRoute,
  calculateCost,
} from '@pikku/addon-ai'

export const priceFixture = pikkuSessionlessFunc<
  { outputs: number },
  { micros: number }
>({
  expose: true,
  auth: false,
  description: 'Rate an offline model fixture',
  func: async (_services, { outputs }) => {
    const target = { provider: 'fixture.chat', upstreamModel: 'sample' }
    const price = lockRoute(
      {
        ...target,
        id: 'demo',
        mode: 'metered',
        enabled: true,
        credentialRef: 'primary',
        payer: 'byok',
        capabilities: ['chat'],
        cache: 'read-write',
        maxInputTokens: 1000,
        maxOutputTokens: 64,
        timeoutMs: 1000,
      },
      {
        ...target,
        model: 'demo',
        stream: false,
        tools: false,
        structuredOutput: false,
      },
      new OfflineCatalog(fixtureCatalog),
      Date.UTC(2026, 1, 1)
    )
    return {
      micros: calculateCost(price, {
        inputTokens: 100,
        cacheReadTokens: 60,
        cacheWriteTokens: 10,
        outputTokens: outputs,
        reasoningTokens: 4,
      }),
    }
  },
})
