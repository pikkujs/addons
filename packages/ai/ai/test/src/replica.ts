import {
  createGateway,
  type Gateway,
  type GatewayAccount,
} from '@pikku/addon-ai/database'
import type { Attempt } from '@pikku/addon-ai'
import {
  installation,
  openFixture,
  request,
  terminal,
  type SharedDatabase,
} from './fixture.js'

export const phases = [
  'admitted',
  'dispatched',
  'accepted',
  'before_commit',
  'after_commit',
] as const
export type Phase = (typeof phases)[number]
export type Message =
  | { op: 'start'; info: SharedDatabase }
  | { op: 'issue'; token: string; name: string }
  | {
      op: 'rotate' | 'block' | 'revoke'
      token: string
      id: string
      revision: number
    }
  | { op: 'login'; token: string }
  | { op: 'admit' }
  | { op: 'finish' }
  | { op: 'crash'; token: string; phase: Phase }
export type Reply = {
  error?: string
  id?: string
  secret?: string
  phase?: Phase
  count?: number
}
let gateway: Gateway
let account: GatewayAccount
let interrupted: Phase | undefined
let current: Attempt
const held: Attempt[] = []
const respond = (reply: Reply) => process.send!(reply)
async function pause(phase: Phase) {
  if (interrupted !== phase) return
  respond({ phase, id: current.id })
  // The parent kills this process while execution is stopped here.
  await new Promise<void>(() => {})
}
async function handle(command: Message): Promise<Reply> {
  switch (command.op) {
    case 'start': {
      const inserts = new WeakSet<object>()
      const db = await openFixture(command.info)
      gateway = createGateway(
        db.withPlugin({
          transformQuery({ node, queryId }) {
            if (
              node.kind === 'InsertQueryNode' &&
              node.into?.table.identifier.name === 'ai_event'
            )
              inserts.add(queryId)
            return node
          },
          async transformResult({ result, queryId }) {
            if (inserts.has(queryId)) await pause('before_commit')
            return result
          },
        }),
        installation
      )
      return {}
    }
    case 'login':
      account = await gateway.connect(command.token)
      return {}
    case 'issue':
      return (await gateway.connect(command.token)).createKey({
        externalId: command.name,
        idempotencyKey: 'issue-' + command.name,
        scopes: ['gateway:inference:invoke'],
        allowModels: [request.model],
        subjects: ['pool'],
        maxConcurrent: 16,
      })
    case 'rotate':
    case 'block':
    case 'revoke': {
      const owner = await gateway.connect(command.token)
      const input = {
        id: command.id,
        idempotencyKey: command.op + '-' + command.id,
        expectedRevision: command.revision,
      }
      if (command.op === 'block')
        return owner.updateKey({ ...input, state: 'blocked' })
      if (command.op === 'rotate') return owner.rotateKey(input)
      return owner.revokeKey({ ...input, reason: 'fixture complete' })
    }
    case 'admit': {
      const attempt = await account.admit(request, { inputTokenBound: 80 })
      held.push(attempt)
      return { id: attempt.id }
    }
    case 'finish': {
      const tasks = held.splice(0)
      for (const attempt of tasks) {
        await account.beforeDispatch(attempt, 80)
        await account.commit(attempt, {
          ...terminal,
          providerRequestId: attempt.id,
          usage: {
            inputTokens: 80,
            cacheReadTokens: 0,
            cacheWriteTokens: 80,
            outputTokens: 12,
          },
        })
      }
      return { count: tasks.length }
    }
    case 'crash': {
      interrupted = command.phase
      const caller = await gateway.connect(command.token)
      current = await caller.admit(request, {
        idempotencyKey: command.phase,
        fingerprint: 'b'.repeat(64),
      })
      await pause('admitted')
      await caller.beforeDispatch(current, 100)
      await pause('dispatched')
      // The parent models a separate provider. It records acceptance before
      // sending the response, which remains lost at the accepted checkpoint.
      const evidence = await new Promise<typeof terminal>((resolve) => {
        process.once('message', resolve)
        process.send!({ provider: current.id, phase: command.phase })
      })
      await caller.commit(current, evidence)
      await pause('after_commit')
      throw new Error('Crash checkpoint was not reached')
    }
  }
}

if (process.send) {
  process.on('message', (message: Message) => {
    if (!message.op) return
    void handle(message).then(respond, (error) =>
      respond({ error: error.code ?? error.message })
    )
  })
}
