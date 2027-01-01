import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const UsageGetInput = z.object({})

export const UsageGetOutput = z.record(z.string(), z.json())

export const usageGet = pikkuSessionlessFunc({
  description: 'Show the credits used and left. Free.',
  input: UsageGetInput,
  output: UsageGetOutput,
  func: async ({ fsome }) => fsome.usage(),
})
