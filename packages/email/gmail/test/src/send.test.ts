import { afterEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { simpleParser } from 'mailparser'
import { GmailService } from '../../src/gmail-api.service.js'

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

describe('GmailService.send', () => {
  test('keeps attachments, names and other alphabets', async () => {
    let raw = ''
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      raw = JSON.parse(init.body as string).raw
      return Response.json({ id: 'm1' })
    }) as typeof fetch
    const gmail = new GmailService({
      getCredential: async <T>() => ({ accessToken: 'token' }) as T,
    })
    const subject = 'Größe und Preis für das nächste Treffen: 東京 '.repeat(3).trim()
    await gmail.send({
      from: 'Jörg <joerg@example.com>',
      to: ['Ann <ann@example.com>', 'bob@example.com'],
      subject: `${subject}\r\nX-Injected: yes`,
      text: 'Grüße',
      html: '<p>Grüße</p>',
      attachments: [
        { filename: 'Übersicht.txt', content: Buffer.from('hi'), contentType: 'text/plain' },
        {
          filename: 'logo.png',
          content: 'cG5n',
          contentType: 'image/png',
          contentId: 'logo',
        },
      ],
    })

    const mail = await simpleParser(Buffer.from(raw, 'base64url'))
    assert.equal(mail.from!.value[0].name, 'Jörg')
    assert.equal([mail.to!].flat()[0].value.length, 2)
    assert.equal(mail.subject, `${subject} X-Injected: yes`)
    assert.equal(mail.headers.has('x-injected'), false)
    assert.equal(mail.text!.trim(), 'Grüße')
    assert.match(String(mail.html), /<p>Grüße<\/p>/)
    assert.equal(mail.attachments[0].filename, 'Übersicht.txt')
    assert.equal(mail.attachments[0].content.toString(), 'hi')
    assert.equal(mail.attachments[1].cid, 'logo')
    assert.equal(mail.attachments[1].content.toString(), 'png')
  })
})
