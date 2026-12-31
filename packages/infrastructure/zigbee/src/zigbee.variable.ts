import { z } from 'zod'
import { defineVariable } from '@pikku/core/variable'

export const zigbeeSchema = z.object({
  port: z.string().describe('Where the radio is: a serial port such as /dev/ttyAMA0 or /dev/ttyUSB0, or tcp://192.168.1.30:6638 for one on the network'),
  adapter: z.enum(['zstack', 'ember', 'deconz', 'zigate', 'zboss']).default('zstack').describe('The kind of radio: zstack for Texas Instruments (CC2652), ember for Silicon Labs (EFR32), deconz for ConBee'),
  folder: z.string().describe('Where the network is remembered. Keep it: without it every device has to be paired again'),
  baudRate: z.number().int().optional().describe('Only when the radio needs another speed than the usual 115200'),
  rtscts: z.boolean().optional().describe('Hardware flow control, for radios that ask for it'),
  channel: z.number().int().min(11).max(26).default(15).describe('The radio channel of a new network. 15, 20 and 25 keep clear of most Wi-Fi'),
})

export type ZigbeeConfig = z.input<typeof zigbeeSchema>

defineVariable({
  name: 'zigbee',
  displayName: 'Zigbee radio',
  description: 'Which Zigbee radio to use, and where to remember its network',
  variableId: 'ZIGBEE',
  schema: zigbeeSchema,
})
