import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { toGmailRaw } from '../../gmail-mime.js'

export const EmailAddressSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
})

export const AttachmentSchema = z.object({
  filename: z.string(),
  content: z.string(),
  mimeType: z.string().optional().default('application/octet-stream'),
})

export const MessageSendInput = z.object({
  to: z.array(EmailAddressSchema),
  cc: z.array(EmailAddressSchema).optional(),
  bcc: z.array(EmailAddressSchema).optional(),
  subject: z.string(),
  body: z.string(),
  isHtml: z.boolean().optional().default(false),
  replyTo: EmailAddressSchema.optional(),
  threadId: z.string().optional(),
  attachments: z.array(AttachmentSchema).optional(),
})

export const MessageSendOutput = z.object({
  id: z.string(),
  threadId: z.string(),
  labelIds: z.array(z.string()),
})

function formatAddress(addr: { email: string; name?: string }): string {
  if (addr.name) {
    return `${addr.name} <${addr.email}>`
  }
  return addr.email
}

const addressList = (list?: { email: string; name?: string }[]) =>
  list?.length ? list.map(formatAddress).join(', ') : undefined

export const messageSend = pikkuSessionlessFunc({
  description: 'Sends an email through Gmail',
  node: { displayName: 'Send Email', category: 'Messages', type: 'action' },
  input: MessageSendInput,
  output: MessageSendOutput,
  func: async ({ gmail }, input) => {
    const raw = toGmailRaw({
      headers: {
        To: addressList(input.to),
        Cc: addressList(input.cc),
        Bcc: addressList(input.bcc),
        'Reply-To': input.replyTo && formatAddress(input.replyTo),
        Subject: input.subject,
      },
      ...(input.isHtml ? { html: input.body } : { text: input.body }),
      attachments: input.attachments?.map(({ mimeType, ...file }) => ({
        ...file,
        contentType: mimeType,
      })),
    })

    const body: { raw: string; threadId?: string } = { raw }
    if (input.threadId) {
      body.threadId = input.threadId
    }

    const result = await gmail.request<{
      id: string
      threadId: string
      labelIds: string[]
    }>('POST', '/users/me/messages/send', { body })

    return {
      id: result.id,
      threadId: result.threadId,
      labelIds: result.labelIds || [],
    }
  },
})
