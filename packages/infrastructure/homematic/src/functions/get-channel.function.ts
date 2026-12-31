import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'

export const homematicValue = z.union([z.boolean(), z.number(), z.string()])

export const GetChannelInput = z.object({
  address: z.string().describe('The address of a channel, from listDevices'),
})
export const GetChannelOutput = z.object({
  values: z.array(z.object({
    key: z.string().describe('What it is called on the CCU, such as STATE, LEVEL or ACTUAL_TEMPERATURE'),
    value: homematicValue.optional().describe('What it is now. Missing for something that only happens, such as a key press'),
    type: z.string(),
    writable: z.boolean().describe('Whether setValue can change it'),
    min: homematicValue.optional(),
    max: homematicValue.optional(),
    unit: z.string().optional().describe('"100%" means that 1 is 100%'),
    options: z.array(z.string()).optional().describe('What an ENUM can be'),
  })),
})

export const getChannel = pikkuSessionlessFunc({
  title: 'Read a Homematic channel',
  description: 'What a channel reports right now, and which of its values can be set to what',
  input: GetChannelInput,
  output: GetChannelOutput,
  func: async ({ homematic }, { address }) => {
    const [described, now] = await Promise.all([homematic.describeChannel(address), homematic.getValues(address)])
    return { values: described.map(({ readable, ...d }) => ({ ...d, value: readable ? now[d.key] : undefined })) }
  },
})
