import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const AllowPairingInput = z.object({
  seconds: z.number().int().min(0).max(254).default(120).describe('How long new devices may join. 0 closes the network again'),
})
export const AllowPairingOutput = z.void()

export const allowPairing = pikkuSessionlessFunc({
  title: 'Pair new Zigbee devices',
  description: 'Opens the network to new devices for a short time. Reset the device meanwhile, and it joins; devicePairing says when it is ready',
  input: AllowPairingInput,
  output: AllowPairingOutput,
  func: async ({ zigbee }, { seconds }) => zigbee.allowPairing(seconds),
})
