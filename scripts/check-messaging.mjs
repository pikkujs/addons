import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { z } from 'zod'
import { SlackService } from '../packages/communication/slack/dist/src/slack-api.service.js'
import { DiscordService } from '../packages/communication/discord/dist/src/discord-api.service.js'
import { WhatsappService } from '../packages/communication/whatsapp/dist/src/whatsapp-api.service.js'
import { MicrosoftTeamsService } from '../packages/communication/microsoft-teams/dist/src/microsoft-teams-api.service.js'

const core = process.argv[2]
  ? resolve(process.argv[2], 'packages/core/dist/messaging/index.js')
  : fileURLToPath(import.meta.resolve('@pikku/core/messaging'))
const { createMessaging, createTextProvider, defineMessage } = await import(
  pathToFileURL(core).href
)
const variables = { get: () => 'https://test.invalid' }
const auth = { accessToken: 'test' }
const text = 'Timeout <!everyone> @everyone'
const notice = defineMessage({
  name: 'Incident',
  description: 'Status',
  schema: z.object({}),
  render: () => ({ text: 'checkout', error: text }),
})
const registry = createMessaging({ messages: { notice } })
const checks = [
  'import { createMessaging,createTextProvider } from ' + JSON.stringify(core),
]
const calls = []
const original = globalThis.fetch
let response
globalThis.fetch = async (url, options) => {
  assert.equal(options.method, 'POST')
  calls.push({ url, body: JSON.parse(options.body) })
  return Response.json(response)
}
try {
  for (const [id, factory, client, to, receipt, path] of [
    [
      'slack',
      'createSlackConnector',
      new SlackService(auth, variables),
      'C123',
      { ok: true, ts: 'ref' },
      '/chat.postMessage',
    ],
    [
      'discord',
      'createDiscordConnector',
      new DiscordService('test'),
      '123',
      { id: 'ref' },
      '/channels/123/messages',
    ],
    [
      'whatsapp',
      'createWhatsAppConnector',
      new WhatsappService({ ...auth, phoneNumberId: '123' }),
      '12025550123',
      { messages: [{ id: 'ref' }] },
      '/123/messages',
    ],
    [
      'microsoft-teams',
      'createTeamsConnector',
      new MicrosoftTeamsService(auth, variables),
      { teamId: 'group', channelId: '19:ops@thread.tacv2' },
      { id: 'ref' },
      '/teams/group/channels/19:ops@thread.tacv2/messages',
    ],
  ]) {
    const url = import.meta.resolve('@pikku/addon-' + id + '/messaging')
    const connector = (await import(url))[factory](client)
    checks.push(
      'import { ' + factory + ' } from ' + JSON.stringify(fileURLToPath(url)),
      'createMessaging().add("provider",createTextProvider(' +
        factory +
        '({} as Parameters<typeof ' +
        factory +
        '>[0]))).provider.send({to:' +
        JSON.stringify(to) +
        ',text:"ok"})',
    )
    const provider = createTextProvider(connector)
    registry.add(id, provider)
    assert.throws(() => provider.destination('../other'))
    const context = {
      credentialId: 'default',
      scope: 'shop',
      deliveryId: 'delivery',
      connectionId: id,
    }
    response = receipt
    const content = provider.content(notice, {})
    const result = await provider.deliver(to, content, context)
    assert.equal(result.reference, 'ref')
    const { url: request, body } = calls.at(-1)
    assert.ok(request.endsWith(path))
    if (id === 'slack') {
      assert.equal(body.channel, to)
      assert.equal(body.mrkdwn, false)
      assert.ok(body.text.includes('&lt;!everyone&gt;'))
      assert.equal(body.unfurl_links, false)
    } else if (id === 'discord') {
      assert.deepEqual(body.allowed_mentions, { parse: [] })
      assert.equal(body.content, content.text)
    } else if (id === 'whatsapp') {
      assert.equal(body.to, to)
      assert.equal(body.text.body, content.text)
      assert.equal(body.text.preview_url, false)
    } else {
      assert.deepEqual(body, {
        body: { contentType: 'text', content: content.text },
      })
    }
    response = { ok: false }
    await assert.rejects(
      provider.deliver(to, content, context),
      /did not confirm/,
    )
  }
} finally {
  globalThis.fetch = original
}
assert.equal(calls.length, 8)
const directory = mkdtempSync(join(tmpdir(), 'pikku-connectors-'))
writeFileSync(join(directory, 'contracts.mts'), checks.join('\n'))
const config = join(directory, 'tsconfig.json')
writeFileSync(
  config,
  JSON.stringify({
    compilerOptions: {
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      module: 'NodeNext',
      target: 'ES2022',
    },
    files: ['contracts.mts'],
  }),
)
execFileSync(resolve('node_modules/.bin/tsc'), ['-p', config], {
  stdio: 'inherit',
})
console.log('Verified four connector contracts, requests and missing receipts')
