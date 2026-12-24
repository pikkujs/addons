import { RPCNotFoundError } from '@pikku/core/rpc'
import { pikkuFunc } from '#pikku/function'
import { canObserve } from '../permissions.js'
import { ForbiddenError } from '#pikku/error'
import { z } from 'zod'

export const RpcInput = z.strictObject({
  rpcName: z.string(),
  data: z.unknown().optional(),
})
export const rpcCaller = pikkuFunc({
  auth: true,
  input: RpcInput,
  permissions: { canObserve },
  func: async (_services, { rpcName, data }, { rpc }) => {
    if (!/^[a-zA-Z]+(@v1)?$/.test(rpcName)) throw new ForbiddenError()
    try {
      return await rpc.exposed('ai:' + rpcName.replace(/@v1$/, ''), data)
    } catch (error) {
      if (error instanceof RPCNotFoundError) throw new ForbiddenError()
      throw error
    }
  },
})
