import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const zigbeeDevice = z.object({
  address: z.string().describe('What the other functions take, such as 0x00158d0001a2b3c4'),
  name: z.string().optional().describe('The name given with renameDevice'),
  vendor: z.string().optional(),
  model: z.string().optional(),
  description: z.string().optional().describe('What it is, such as "TRADFRI bulb E27"'),
  known: z.boolean().describe('Whether this kind of device is known. One that is not may still work in part'),
  ready: z.boolean().describe('Whether pairing has finished'),
  battery: z.boolean().describe('Runs on a battery: it sleeps, so it can only be reached just after it was used'),
  lastSeen: z.string().optional().describe('When it was last heard'),
})

export const ListDevicesInput = z.object({})
export const ListDevicesOutput = z.object({ devices: z.array(zigbeeDevice) })

export const listDevices = pikkuSessionlessFunc({
  title: 'List Zigbee devices',
  description: 'Every device paired with the radio, with its name and what it is',
  input: ListDevicesInput,
  output: ListDevicesOutput,
  func: async ({ zigbee }) => ({ devices: await zigbee.listDevices() }),
})
