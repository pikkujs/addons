import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { homematicInterface } from '../homematic.variable.js'

const channel = {
  address: z.string().describe('What the other functions take, such as 000A1B2C3D4E5F:3'),
  type: z.string().describe('What it is, such as SWITCH_VIRTUAL_RECEIVER or HmIP-PS'),
  name: z.string().optional().describe('The name given on the CCU, when a sign-in is set'),
  rooms: z.array(z.string()),
}

export const ListDevicesInput = z.object({})
export const ListDevicesOutput = z.object({
  devices: z.array(z.object({
    ...channel,
    interface: homematicInterface,
    firmware: z.string().optional(),
    channels: z.array(z.object(channel)),
  })),
})

export const listDevices = pikkuSessionlessFunc({
  title: 'List Homematic devices',
  description: 'Every device paired with the CCU, with its channels, names and rooms',
  input: ListDevicesInput,
  output: ListDevicesOutput,
  func: async ({ homematic }) => ({ devices: await homematic.listDevices() }),
})
