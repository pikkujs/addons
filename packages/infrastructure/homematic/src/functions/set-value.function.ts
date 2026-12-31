import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { homematicValue } from './get-channel.function.js'

export const SetValueInput = z.object({
  address: z.string().describe('The address of a channel, from listDevices'),
  key: z.string().describe('What to set, such as STATE, LEVEL or SET_POINT_TEMPERATURE. getChannel says what there is'),
  value: homematicValue.describe('For an ENUM, one of its options or its number'),
})

export const SetValueOutput = z.void()

export const setValue = pikkuSessionlessFunc({
  title: 'Set a Homematic value',
  description: 'Switches, dims, heats or moves something: sets one value of a channel',
  input: SetValueInput,
  output: SetValueOutput,
  func: async ({ homematic }, { address, key, value }) => homematic.setValue(address, key, value),
})
