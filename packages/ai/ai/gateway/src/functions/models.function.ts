import { pikkuFunc } from '#pikku/function'
import { z } from 'zod'
import { identifier } from '@pikku/addon-ai'
import { canInfer } from '../permissions.js'

export const ModelsInput = z.strictObject({ after: identifier.optional() })
export const models = pikkuFunc({
  input: ModelsInput,
  auth: true,
  permissions: { canInfer },
  func: async (_services, { after }, { rpc }) => {
    const page = await rpc.invoke('ai:listModels', { limit: 100, after })
    return {
      object: 'list',
      data: page.items.map(({ id }) => ({
        id,
        object: 'model',
        created: 0,
        owned_by: 'gateway',
      })),
      next: page.next,
    }
  },
})
