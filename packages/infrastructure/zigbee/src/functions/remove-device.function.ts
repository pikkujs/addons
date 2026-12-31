import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const RemoveDeviceInput = z.object({
  address: z.string().describe('The address of a device, from listDevices'),
  force: z.boolean().optional().describe('Forget it without telling it, for a device that is broken or gone'),
})
export const RemoveDeviceOutput = z.void()

export const removeDevice = pikkuSessionlessFunc({
  title: 'Remove a Zigbee device',
  description: 'Tells a device to leave the network and forgets it. To use it again it has to be paired again',
  input: RemoveDeviceInput,
  output: RemoveDeviceOutput,
  func: async ({ zigbee }, { address, force }) => zigbee.removeDevice(address, force),
})
