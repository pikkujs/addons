import { pikkuSessionlessFunc } from '#pikku/function'
import type { ZigbeeEvent } from '../../src/zigbee.service.js'

export const pressed: ZigbeeEvent[] = []

export const onButton = pikkuSessionlessFunc<ZigbeeEvent, void>({
  func: async (_services, event) => {
    pressed.push(event)
  },
})
