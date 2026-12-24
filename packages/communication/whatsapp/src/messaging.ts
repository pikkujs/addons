import type { WhatsappService } from './whatsapp-api.service.js'

function destination(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d{6,14}$/.test(value))
    throw Error('Expected a WhatsApp number with country code, digits only')
  return value
}

export function createWhatsAppConnector(
  client: Pick<WhatsappService, 'request' | 'phoneNumberId'>,
) {
  return {
    destination,
    async send({ to, text }: { to: string; text: string }) {
      if (!/^\d+$/.test(client.phoneNumberId))
        throw Error('Invalid WhatsApp phone number ID')
      const result = await client.request<{ messages: { id: string }[] }>(
        'POST',
        `${client.phoneNumberId}/messages`,
        {
          body: {
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: destination(to),
            type: 'text',
            text: { body: text, preview_url: false },
          },
        },
      )
      const reference = result.messages?.[0]?.id
      if (!reference) throw Error('WhatsApp did not confirm delivery')
      return { reference }
    },
  }
}
