import { defineSecret } from '@pikku/core/secret'
import { linkSecretSchema } from './lib/config.schemas.js'

defineSecret({
  name: 'subscribersLinkSecret',
  displayName: 'Subscribers link secret',
  description:
    'Signs unsubscribe links. At least 32 random characters. Changing it breaks the unsubscribe link in every email already sent.',
  secretId: 'SUBSCRIBERS_LINK_SECRET',
  schema: linkSecretSchema,
})
