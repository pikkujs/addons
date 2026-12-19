import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addConfirmed, confirmFor, createApp, makeList } from './harness.js'

const withAudience = async () => {
  const app = await createApp()
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'ada@example.com', { name: 'Ada', locale: 'de-AT', listIds: [list] })
  return { app, list }
}

test('only broadcast templates are listed, each with what stops it from being sent', async () => {
  const app = await createApp()
  const { templates } = await app.owner('subscribers:listBroadcastTemplates')
  const problems = Object.fromEntries(
    templates.map((template: { name: string; problems: { code: string }[] }) => [
      template.name,
      template.problems.map((problem) => problem.code).sort(),
    ])
  )
  assert.deepEqual(problems, {
    'broadcast-extra-variable': ['UNSUPPORTED_VARIABLES'],
    'broadcast-name-attribute': ['UNSAFE_NAME'],
    'broadcast-name-link': ['UNSAFE_NAME'],
    'broadcast-news': [],
    'broadcast-no-link': ['MISSING_UNSUBSCRIBE_LINK'],
    'broadcast-no-text': ['MISSING_UNSUBSCRIBE_TEXT'],
    'broadcast-raw-name': ['UNSAFE_NAME'],
    'broadcast-shadowed-link': ['MISSING_UNSUBSCRIBE_LINK'],
  })
})

test('a template with a problem can be neither previewed, tested nor sent', async () => {
  const { app, list } = await withAudience()
  const { templates } = await app.owner('subscribers:listBroadcastTemplates')
  const good = await confirmFor(app, { listIds: [list] })
  const bad = templates.filter((template: { problems: unknown[] }) => template.problems.length)
  assert.equal(bad.length, 7)
  for (const { name, version } of bad) {
    await assert.rejects(confirmFor(app, { templateName: name, listIds: [list] }), /TEMPLATE_NOT_SENDABLE/, name)
    await assert.rejects(app.owner('subscribers:sendTestEmail', { templateName: name, templateVersion: version }), /TEMPLATE_NOT_SENDABLE/, name)
    await assert.rejects(app.owner('subscribers:sendBroadcast', { ...good, templateName: name, templateVersion: version }), /TEMPLATE_NOT_SENDABLE/, name)
  }
  assert.equal(app.mail.sent.length, 0)
})

test('a template outside the convention, or an unknown or inherited name, is not found', async () => {
  const { app, list } = await withAudience()
  for (const templateName of ['subscribers-confirm', 'broadcast-missing', 'constructor', '__proto__']) {
    await assert.rejects(confirmFor(app, { templateName, listIds: [list] }), { name: 'UnprocessableContentError' }, templateName)
  }
})

test('preview renders the deployed template for the locale, escaped, and sends nothing', async () => {
  const { app, list } = await withAudience()
  const preview = await app.owner('subscribers:previewBroadcast', {
    templateName: 'broadcast-news',
    listIds: [list],
    tagIds: [],
    locale: 'de-CH',
    sampleName: 'A & "B" {{unsubscribeUrl}}',
  })
  assert.equal(preview.locale, 'de')
  assert.equal(preview.recipientCount, 1)
  assert.ok(preview.html.includes('Hello A &amp; &quot;B&quot; {{unsubscribeUrl}} (de)'), preview.html)
  assert.ok(preview.html.includes('>Abmelden</a>'))
  assert.ok(preview.html.includes('<h1>Acme</h1>'), 'the layout of the application')
  assert.ok(preview.text.includes('token=preview'))
  assert.equal(app.mail.sent.length, 0)
})

test('each recipient gets their own locale and name', async () => {
  const { app, list } = await withAudience()
  await addConfirmed(app, 'bob@example.com', { name: 'Bob', locale: 'fr', listIds: [list] })
  await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  assert.ok(app.mail.to('ada@example.com')[0]!.html!.includes('Hello Ada (de)'))
  assert.ok(app.mail.to('bob@example.com')[0]!.html!.includes('Hello Bob (en)'))
})

test('a name cannot carry markup or a line break, on any way in', async () => {
  const { app } = await withAudience()
  const names = ['<img src=x onerror=alert(1)>', 'Ada\r\nBcc: x@evil.example', 'Ada\nSubject: hi', 'Ada\u2028x', 'Ada\u0000', 'x href=https://evil.example', 'x'.repeat(500)]
  for (const name of names) {
    await assert.rejects(app.client().call('subscribers:subscribe', { email: 'new@example.com', name }), { name: 'UnprocessableContentError' }, JSON.stringify(name))
    await assert.rejects(app.owner('subscribers:addSubscriber', { email: 'new@example.com', name, source: 's' }), { name: 'UnprocessableContentError' }, JSON.stringify(name))
    await assert.rejects(
      app.owner('subscribers:previewBroadcast', { templateName: 'broadcast-news', listIds: [], tagIds: [], sampleName: name }),
      { name: 'UnprocessableContentError' },
      JSON.stringify(name)
    )
  }
  assert.equal(app.mail.sent.length, 0)
})

test('an address cannot add a header or a second recipient', async () => {
  const app = await createApp()
  for (const email of [
    'a@example.com\r\nBcc: x@evil.example',
    'a@example.com\n',
    'a@example.com,x@evil.example',
    'a@example.com;x@evil.example',
    'A <a@example.com>',
    'a@example.com x@evil.example',
    '<a@example.com>',
    'a@@example.com',
    'not-an-address',
    '',
    `${'a'.repeat(300)}@example.com`,
  ]) {
    await assert.rejects(app.client().call('subscribers:subscribe', { email }), { name: 'UnprocessableContentError' }, JSON.stringify(email))
  }
  assert.equal(app.mail.sent.length, 0)
})

test('a configured address that could inject a header, or a page that is not https, is refused', async () => {
  const cases: [string, string][] = [
    ['SUBSCRIBERS_FROM', 'news@site.example\r\nBcc: x@evil.example'],
    ['SUBSCRIBERS_FROM', 'a@site.example, x@evil.example'],
    ['SUBSCRIBERS_TEST_RECIPIENT', 'a@site.example,x@evil.example'],
    ['SUBSCRIBERS_UNSUBSCRIBE_URL', 'http://site.example/unsubscribe'],
    ['SUBSCRIBERS_UNSUBSCRIBE_URL', 'javascript:alert(1)'],
    ['SUBSCRIBERS_ONE_CLICK_URL', 'http://api.site.example/u'],
  ]
  for (const [variable, value] of cases) {
    const app = await createApp({ variables: { [variable]: value } })
    const list = await makeList(app, 'news')
    await addConfirmed(app, 'ada@example.com', { listIds: [list] })
    await assert.rejects(
      app.owner('subscribers:sendTestEmail', { templateName: 'broadcast-news', templateVersion: (await app.owner('subscribers:listBroadcastTemplates')).templates.find((t: { name: string }) => t.name === 'broadcast-news').version }),
      new RegExp(variable),
      `${variable}=${JSON.stringify(value)}`
    )
    assert.equal(app.mail.sent.length, 0)
  }
})

test('a header value cannot be broken by a configured page address', async () => {
  const app = await createApp({ variables: { SUBSCRIBERS_ONE_CLICK_URL: 'https://api.site.example/u>\r\nBcc: x@evil.example' } })
  const list = await makeList(app, 'news')
  await addConfirmed(app, 'ada@example.com', { listIds: [list] })
  await app.owner('subscribers:sendBroadcast', await confirmFor(app, { listIds: [list] }))
  assert.equal(app.mail.sent.length, 1)
  const value = app.mail.sent[0]!.headers!['List-Unsubscribe']!
  assert.doesNotMatch(value, /[\r\n ]/)
  assert.match(value, /^<https:\/\/api\.site\.example\/[^<>]*>$/)
})
