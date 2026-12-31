import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { zigbeeDevice } from './list-devices.function.js'

const plain = z.union([z.boolean(), z.number(), z.string(), z.null()])
/** Most are plain. A color is an object, such as { x: 0.4, y: 0.4 }, and a few are lists. */
export const zigbeeValue = z.union([
  z.boolean(),
  z.number(),
  z.string(),
  z.record(z.string(), plain),
  z.array(z.union([plain, z.record(z.string(), plain)])),
])

export const GetDeviceInput = z.object({
  address: z.string().describe('The address of a device, from listDevices'),
  refresh: z.boolean().optional().describe('Ask the device itself, instead of giving what it last reported. One on a battery is asleep and does not answer'),
})
export const GetDeviceOutput = z.object({
  device: zigbeeDevice,
  values: z.array(z.object({
    key: z.string().describe('What it is called, such as state, brightness, temperature or action'),
    label: z.string(),
    description: z.string().optional(),
    value: zigbeeValue.optional().describe('What it last reported. Missing when it has not yet, or for something that only happens, such as a button press'),
    type: z.string().describe('binary, numeric, enum, text, composite or list'),
    writable: z.boolean().describe('Whether setValue can change it'),
    min: z.number().optional(),
    max: z.number().optional(),
    unit: z.string().optional(),
    options: z.array(z.union([z.boolean(), z.number(), z.string()])).optional().describe('What it can be'),
    fields: z.array(z.string()).optional().describe('For a composite: what its value is made of, such as x and y for a color'),
  })),
})

export const getDevice = pikkuSessionlessFunc({
  title: 'Read a Zigbee device',
  description: 'What a device last reported, and which of its values can be set to what',
  input: GetDeviceInput,
  output: GetDeviceOutput,
  func: async ({ zigbee }, { address, refresh }) => zigbee.getDevice(address, refresh),
})
