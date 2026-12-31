import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const RenameDeviceInput = z.object({
  address: z.string().describe('The address of a device, from listDevices'),
  name: z.string().trim().max(100).describe('What to call it, such as "Hall light". Empty takes the name away'),
})
export const RenameDeviceOutput = z.void()

export const renameDevice = pikkuSessionlessFunc({
  title: 'Name a Zigbee device',
  description: 'Gives a device a name of your own. Its address stays what it was',
  input: RenameDeviceInput,
  output: RenameDeviceOutput,
  func: async ({ zigbee }, { address, name }) => zigbee.renameDevice(address, name),
})
