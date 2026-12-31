import { z } from 'zod'
import { pikkuTriggerFunc } from '#pikku/addon/trigger'
import { homematicInterface } from '../homematic.variable.js'
import { homematicValue } from './get-channel.function.js'

export const DeviceEventInput = z.object({
  addresses: z.array(z.string()).optional().describe('Only these channels, or every channel of these devices. All when left out'),
  keys: z.array(z.string()).optional().describe('Only these values, such as PRESS_SHORT or STATE. All when left out'),
})
export const DeviceEventOutput = z.object({
  interface: homematicInterface,
  address: z.string().describe('The channel it came from'),
  key: z.string(),
  value: homematicValue,
})

export const deviceEvent = pikkuTriggerFunc({
  node: { displayName: 'Homematic event', category: 'infrastructure', type: 'trigger' },
  title: 'Homematic event',
  description: 'Fires when a Homematic device reports something: a key press, motion, an open window, a temperature',
  input: DeviceEventInput,
  output: DeviceEventOutput,
  func: async ({ homematic }, { addresses, keys }, { trigger }) =>
    homematic.subscribe((event) => {
      if (keys && !keys.includes(event.key)) return
      if (addresses && !addresses.includes(event.address) && !addresses.includes(event.address.split(':')[0]!)) return
      trigger.invoke(event)
    }),
})
