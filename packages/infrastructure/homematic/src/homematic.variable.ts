import { z } from 'zod'
import { defineVariable } from '@pikku/core/variable'

export const homematicInterface = z.enum(['HmIP-RF', 'BidCos-RF', 'BidCos-Wired', 'VirtualDevices'])

export const homematicSchema = z.object({
  host: z.string().describe('The address of the CCU on your network, such as 192.168.1.20 or homematic-ccu3.local'),
  interfaces: z.array(homematicInterface).default(['HmIP-RF', 'BidCos-RF']).describe('What to read: Homematic IP, classic Homematic, wired, and heating groups'),
  tls: z.boolean().default(false).describe('Use the encrypted ports of the CCU'),
  certificate: z.string().optional().describe('With tls: the certificate of the CCU as PEM, because it signs its own'),
  callbackPort: z.number().int().default(9125).describe('The port on this computer where the CCU delivers events. It must be reachable from the CCU'),
  callbackHost: z.string().optional().describe('The address of this computer as the CCU sees it. Found by itself, except in a container'),
  ports: z.record(z.string(), z.number().int()).optional().describe('Other ports than the usual ones, by interface name. "web" is the one of the web interface'),
})

export type HomematicConfig = z.input<typeof homematicSchema>

defineVariable({
  name: 'homematic',
  displayName: 'Homematic CCU',
  description: 'Where the CCU3, RaspberryMatic or OpenCCU is on the network',
  variableId: 'HOMEMATIC',
  schema: homematicSchema,
})
