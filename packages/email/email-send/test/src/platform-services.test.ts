import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { createTransport } from 'nodemailer'
import { simpleParser } from 'mailparser'
import { SmtpEmailService } from '../../src/email-send-email.service.js'
import {
  createPlatformServices,
  serverLifecycle,
} from '../../src/platform-services.js'

const start = async (env: Record<string, string>) =>
  createPlatformServices(env, {}, { requiredServices: [] })

describe('SMTP platform services', () => {
  test('without SMTP_HOST the app keeps the email service it has', async () => {
    assert.deepEqual(await start({ EMAIL_FROM: 'a@example.com' }), {})
  })

  test('refuses half a configuration', async () => {
    await assert.rejects(
      start({ SMTP_HOST: 'smtp.example.com', SMTP_PASSWORD: 'very-secret' }),
      (e: Error) =>
        /SMTP_USER/.test(e.message) && !e.message.includes('very-secret')
    )
    await assert.rejects(
      start({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: 'mail' }),
      /SMTP_PORT/
    )
  })

  test('sets up the transport and closes it', async () => {
    const services = await start({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '465' })
    assert.ok(services.messaging?.email)
    assert.equal((services.emailTransport!.options as { secure?: boolean }).secure, true)
    await serverLifecycle.afterStop!(services as never)
  })

  test('sends with attachments', async () => {
    const transport = createTransport({ streamTransport: true, buffer: true })
    let message: Buffer | undefined
    const recording = {
      sendMail: async (mail: object) => {
        const info = await transport.sendMail(mail)
        message = info.message as Buffer
        return info
      },
    }
    await new SmtpEmailService(recording as never, 'app@example.com').send({
      to: 'ann@example.com',
      subject: 'Hello',
      html: '<img src="cid:logo">',
      attachments: [
        { filename: 'a.txt', content: Buffer.from('hi') },
        { filename: 'logo.png', content: 'cG5n', contentType: 'image/png', contentId: 'logo' },
      ],
    })
    const mail = await simpleParser(message!)
    const file = (name: string) =>
      mail.attachments.find((a) => a.filename === name)!
    assert.equal(file('a.txt').content.toString(), 'hi')
    assert.equal(file('logo.png').content.toString(), 'png')
    assert.equal(file('logo.png').cid, 'logo')
  })
})
