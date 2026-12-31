import { pikkuSessionlessFunc } from '#pikku/function'
import type { ZigbeePairing } from '../../src/zigbee.service.js'

export const paired: ZigbeePairing[] = []

export const onPairing = pikkuSessionlessFunc<ZigbeePairing, void>({
  func: async (_services, event) => {
    paired.push(event)
  },
})
