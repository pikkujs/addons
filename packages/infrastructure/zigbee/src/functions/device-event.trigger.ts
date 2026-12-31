import { z } from 'zod'
import { pikkuTriggerFunc } from '#pikku/addon/trigger'
import { zigbeeValue } from './get-device.function.js'

export const DeviceEventInput = z.object({
  addresses: z.array(z.string()).optional().describe('Only these devices. All when left out'),
  keys: z.array(z.string()).optional().describe('Only these values, such as action or occupancy. All when left out'),
})
export const DeviceEventOutput = z.object({
  address: z.string(),
  name: z.string().optional(),
  key: z.string(),
  value: zigbeeValue,
})

export const deviceEvent = pikkuTriggerFunc({
  node: { displayName: 'Zigbee event', category: 'infrastructure', type: 'trigger' },
  title: 'Zigbee event',
  description: 'Fires when a Zigbee device reports something: a button press, motion, an open door, a temperature',
  input: DeviceEventInput,
  output: DeviceEventOutput,
  func: async ({ zigbee }, { addresses, keys }, { trigger }) =>
    zigbee.onEvent((event) => {
      if (keys && !keys.includes(event.key)) return
      if (addresses && !addresses.includes(event.address)) return
      trigger.invoke(event)
    }),
})
