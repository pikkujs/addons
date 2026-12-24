import type {
  MessagingAdapter,
  InboundMessage,
  OutboundMessage,
  WebhookVerificationResult,
} from '@pikku/core/messaging'
import type { PikkuHTTPRequest } from '@pikku/core/http'
import { UnauthorizedError } from '@pikku/core/errors'
import type { WhatsappService } from './whatsapp-api.service.js'
import { verifyWhatsAppSignature } from './whatsapp-signature.js'
import type { z } from 'zod'
import type { componentSchema } from './functions/messages/send-template.function.js'

/** Delivery context for an incoming Cloud API message. */
export interface WhatsAppInboundMessage extends InboundMessage {
  metadata: {
    messageId: string
    messageType: string
    timestamp?: string
    contactName?: string
    phoneNumberId?: string
  }
}

type Media = ({ id: string } | { link: string }) & { caption?: string }

type WhatsAppContent =
  | {
      type: 'template'
      template: {
        name: string
        language: { code: string }
        components?: z.infer<typeof componentSchema>[]
      }
    }
  | { type: 'text'; text: { body: string; preview_url?: boolean } }
  | {
      type: 'interactive'
      interactive: {
        type: string
        action: Record<string, unknown>
        body?: { text: string }
        header?: Record<string, unknown>
        footer?: { text: string }
      }
    }
  | { type: 'image'; image: Media }
  | { type: 'document'; document: Media & { filename?: string } }
  | { type: 'audio'; audio: Media }
  | { type: 'video'; video: Media }
  | { type: 'sticker'; sticker: Media }
  | {
      type: 'location'
      location: {
        latitude: number
        longitude: number
        name?: string
        address?: string
      }
    }
  | { type: 'contacts'; contacts: Record<string, unknown>[] }
  | { type: 'reaction'; reaction: { message_id: string; emoji: string } }

/** The adapter supplies the recipient and transport fields for a Cloud API reply. */
export type WhatsAppOutboundMessage = OutboundMessage<WhatsAppContent>

const optionalString = (value: unknown) =>
  typeof value === 'string' ? value : undefined

/**
 * WhatsApp Cloud API messaging adapter.
 *
 * Handles:
 * - Parsing Meta webhook payloads into normalized inbound messages
 * - Sending messages back via the WhatsApp Cloud API
 * - GET webhook verification challenges
 */
export class WhatsAppMessagingAdapter implements MessagingAdapter<
  WhatsAppInboundMessage,
  WhatsAppOutboundMessage
> {
  readonly name = 'whatsapp'

  constructor(
    private whatsapp: WhatsappService,
    private verifyToken: string,
    private appSecret: string
  ) {}

  async init(_onMessage: (data: unknown) => Promise<void>): Promise<void> {
    // Webhook adapters don't manage their own connection
  }

  async close(): Promise<void> {
    // Webhook adapters have no connection to close
  }

  /**
   * Parse a Meta webhook payload into an InboundMessage.
   * Returns null for non-message events (delivery receipts, status updates, etc.)
   */
  parse(data: unknown): WhatsAppInboundMessage | null {
    const payload = data as Record<string, any>

    if (payload?.object !== 'whatsapp_business_account') {
      return null
    }

    const entry = payload.entry?.[0]
    const change = entry?.changes?.[0]
    if (change?.field !== 'messages') {
      return null
    }

    const value = change.value
    const message = value?.messages?.[0]
    if (
      typeof message?.from !== 'string' ||
      !message.from ||
      typeof message.id !== 'string' ||
      !message.id ||
      typeof message.type !== 'string'
    ) {
      return null
    }

    const senderId = message.from
    const contact = value.contacts?.[0]

    // Extract text content based on message type
    let text = ''
    switch (message.type) {
      case 'text':
        text = message.text?.body ?? ''
        break
      case 'interactive':
        text =
          message.interactive?.button_reply?.title ??
          message.interactive?.list_reply?.title ??
          ''
        break
      case 'button':
        text = message.button?.text ?? ''
        break
      default:
        text = `[${message.type}]`
        break
    }

    return {
      senderId,
      text: typeof text === 'string' ? text : '',
      raw: payload,
      metadata: {
        messageId: message.id,
        timestamp: optionalString(message.timestamp),
        messageType: message.type,
        contactName: optionalString(contact?.profile?.name),
        phoneNumberId: optionalString(value.metadata?.phone_number_id),
      },
    }
  }

  /**
   * Send a message to a WhatsApp user via the Cloud API.
   */
  async send(
    senderId: string,
    message: WhatsAppOutboundMessage
  ): Promise<void> {
    if (message.text) {
      await this.whatsapp.request(
        'POST',
        `${this.whatsapp.phoneNumberId}/messages`,
        {
          body: {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: senderId,
            type: 'text',
            text: { body: message.text },
          },
        }
      )
    }

    if (message.richContent) {
      await this.whatsapp.request(
        'POST',
        `${this.whatsapp.phoneNumberId}/messages`,
        {
          body: {
            ...message.richContent,
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: senderId,
          },
        }
      )
    }
  }

  /**
   * Handle WhatsApp webhook verification (GET challenge).
   *
   * Meta sends a GET with query params:
   *   hub.mode=subscribe
   *   hub.verify_token=<your_verify_token>
   *   hub.challenge=<challenge_string>
   *
   * We must echo back hub.challenge if the token matches.
   */
  async verifyWebhook(
    data: unknown,
    request?: PikkuHTTPRequest
  ): Promise<WebhookVerificationResult> {
    const query = (request?.query() ?? data ?? {}) as Record<string, any>
    // Pikku's query() dot-nests params (hub.mode -> { hub: { mode } }); raw
    // adapters may pass the flat shape — accept both.
    const hub = (query.hub ?? {}) as Record<string, any>
    const mode = query['hub.mode'] ?? hub.mode
    const token = query['hub.verify_token'] ?? hub.verify_token
    const challenge = query['hub.challenge'] ?? hub.challenge

    // The GET subscription handshake is not signed by Meta — there is no body
    // to sign, and hub.verify_token is itself the shared secret. Only message
    // deliveries carry X-Hub-Signature-256.
    if (mode === 'subscribe') {
      if (token === this.verifyToken) {
        return { verified: true, response: challenge }
      }
      return { verified: false }
    }

    await this.assertValidSignature(request)

    return { verified: false }
  }

  /**
   * Fail-closed signature check for message deliveries: no request access, a
   * missing header, or an HMAC mismatch all reject the request.
   *
   * The HMAC must be computed over the exact bytes Meta sent, so this reads the
   * raw body rather than re-serializing the parsed payload — key order and
   * whitespace would otherwise change the digest.
   */
  private async assertValidSignature(
    request?: PikkuHTTPRequest
  ): Promise<void> {
    if (!request) {
      throw new UnauthorizedError(
        'WhatsApp signature cannot be verified without HTTP request access'
      )
    }
    const signature = request.header('x-hub-signature-256')
    if (!signature) {
      throw new UnauthorizedError('Missing WhatsApp X-Hub-Signature-256 header')
    }
    const rawBody = new TextDecoder().decode(await request.arrayBuffer())
    if (!verifyWhatsAppSignature(this.appSecret, signature, rawBody)) {
      throw new UnauthorizedError('Invalid WhatsApp request signature')
    }
  }
}
