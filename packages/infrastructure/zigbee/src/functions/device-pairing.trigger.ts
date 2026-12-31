import { z } from 'zod'
import { pikkuTriggerFunc } from '#pikku/addon/trigger'

export const DevicePairingInput = z.object({})
export const DevicePairingOutput = z.object({
  address: z.string(),
  status: z.enum(['found', 'ready', 'failed', 'left']).describe('found: it joined and is being asked what it is. failed: it did not answer, so reset it and try again'),
  vendor: z.string().optional(),
  model: z.string().optional(),
  description: z.string().optional(),
})

export const devicePairing = pikkuTriggerFunc({
  node: { displayName: 'Zigbee pairing', category: 'infrastructure', type: 'trigger' },
  title: 'Zigbee pairing',
  description: 'Fires when a device joins the Zigbee network, is ready to use, could not be read, or leaves',
  input: DevicePairingInput,
  output: DevicePairingOutput,
  func: async ({ zigbee }, _input, { trigger }) => zigbee.onPairing((event) => trigger.invoke(event)),
})
