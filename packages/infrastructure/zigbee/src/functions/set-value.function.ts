import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { zigbeeValue } from './get-device.function.js'

export const SetValueInput = z.object({
  address: z.string().describe('The address of a device, from listDevices'),
  key: z.string().describe('What to set, such as state, brightness or color. getDevice says what there is'),
  value: zigbeeValue.describe('For a switch, true or false works as well as its own words'),
  transition: z.number().min(0).optional().describe('For a light: how many seconds to take'),
})
export const SetValueOutput = z.void()

export const setValue = pikkuSessionlessFunc({
  title: 'Set a Zigbee value',
  description: 'Switches, dims, colours, heats or moves something: sets one value of a device',
  input: SetValueInput,
  output: SetValueOutput,
  func: async ({ zigbee }, { address, key, value, transition }) => zigbee.setValue(address, key, value, transition),
})
