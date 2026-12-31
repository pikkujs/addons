import { z } from 'zod'
import { defineSecret } from '@pikku/core/secret'

export const homematicLoginSchema = z.object({
  username: z.string().describe('A user of the CCU'),
  password: z.string().describe('The password of that user'),
}).optional().describe('Needed for the names and rooms of devices, and when the CCU asks for a sign-in on its interfaces')

export type HomematicLogin = z.infer<typeof homematicLoginSchema>

defineSecret({
  name: 'homematicLogin',
  displayName: 'Homematic CCU sign-in',
  description: 'A user of the CCU. Without it devices have no names or rooms, only their addresses',
  secretId: 'HOMEMATIC_LOGIN',
  docsUrl: 'https://github.com/pikkujs/addons/tree/main/packages/infrastructure/homematic#setup',
  schema: homematicLoginSchema,
})
