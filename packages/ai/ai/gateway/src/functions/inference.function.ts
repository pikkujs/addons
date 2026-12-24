import { pikkuFunc } from '#pikku/function'
import { chat, responses } from '../protocol.js'
import { canInfer } from '../permissions.js'

export const chatCompletions = pikkuFunc({
  input: chat,
  auth: true,
  scopes: ['gateway:inference:invoke'],
  permissions: { canInfer },
  func: async ({ infer }, body) => infer({ endpoint: 'chat', body }),
})

export const createResponse = pikkuFunc({
  input: responses,
  auth: true,
  scopes: ['gateway:inference:invoke'],
  permissions: { canInfer },
  func: async ({ infer }, body) => infer({ endpoint: 'responses', body }),
})
