import { InternalServerError } from '@pikku/core/errors'
import { hmacDigest, verifyHmacSignature } from '@pikku/core/hmac'
import type { SecretService } from '@pikku/core/services'
import type { Kysely } from 'kysely'
import type { SubscribersDatabase } from '../../types/application-types.d.js'

const MIN_SECRET_LENGTH = 32

/** The id and the address are both signed, so a link works for one subscriber only. */
const signedPayload = (subscriberId: string, email: string): string =>
  `subscribers.unsubscribe.v1\n${subscriberId}\n${email}`

/** Signs and verifies the tokens of unsubscribe links. The secret never leaves it. */
export class UnsubscribeLinks {
  constructor(private secrets: Pick<SecretService, 'getSecret'>) {}

  private async secret(): Promise<string> {
    const value: unknown = (await this.secrets.getSecret('SUBSCRIBERS_LINK_SECRET')).reveal()
    if (typeof value !== 'string' || value.length < MIN_SECRET_LENGTH) {
      throw new InternalServerError(`SUBSCRIBERS_LINK_SECRET must be at least ${MIN_SECRET_LENGTH} characters`)
    }
    return value
  }

  /** Throws unless links can be signed. */
  async assertReady(): Promise<void> {
    await this.secret()
  }

  async sign(subscriber: { id: string; email: string }): Promise<string> {
    const signature = await hmacDigest(await this.secret(), 'sha256', signedPayload(subscriber.id, subscriber.email), 'hex')
    return `${subscriber.id}.${signature}`
  }

  /** The id of the subscriber the token was signed for, or undefined. */
  async verify(kysely: Kysely<SubscribersDatabase>, token: string): Promise<string | undefined> {
    const secret = await this.secret()
    const [id, signature, ...rest] = token.split('.')
    if (!id || !signature || rest.length) return undefined
    const subscriber = await kysely
      .selectFrom('subscribersSubscriber')
      .select(['id', 'email'])
      .where('id', '=', id)
      .executeTakeFirst()
    if (!subscriber) return undefined
    const payload = signedPayload(subscriber.id, subscriber.email)
    return (await verifyHmacSignature(secret, signature, 'sha256', payload, 'hex')) ? subscriber.id : undefined
  }
}
