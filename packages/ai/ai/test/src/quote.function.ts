import { pikkuFunc } from '#pikku/function'

export const quoteFixture = pikkuFunc<
  { model: string; inputTokens: number; outputTokens: number },
  { upperBoundMicros: number }
>({
  description:
    'Check a proposed request against an estimate before continuing.',
  auth: true,
  expose: true,
  func: async (_services, data, { rpc }) => {
    const { upperBoundMicros } = await rpc.invoke('ai:estimateCost', data)
    return { upperBoundMicros }
  },
})
