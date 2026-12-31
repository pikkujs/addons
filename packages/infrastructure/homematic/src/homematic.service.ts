import { randomUUID } from 'node:crypto'
import { createServer, request as httpRequest, type Server } from 'node:http'
import { request as httpsRequest } from 'node:https'
import type { AddressInfo } from 'node:net'
import { Readable } from 'node:stream'
import { BadRequestError, NotFoundError, UnauthorizedError } from '@pikku/core/errors'
import type { Logger } from '@pikku/core/services'
import Deserializer from 'homematic-xmlrpc/lib/deserializer.js'
import serializer from 'homematic-xmlrpc/lib/serializer.js'
import type { z } from 'zod'
import type { HomematicLogin } from './homematic.secret.js'
import type { homematicInterface, homematicSchema } from './homematic.variable.js'

export type HomematicInterface = z.infer<typeof homematicInterface>
export type HomematicValue = boolean | number | string
export type HomematicEvent = { interface: HomematicInterface; address: string; key: string; value: HomematicValue }
export type HomematicChannel = { address: string; type: string; name?: string; rooms: string[] }
export type HomematicDevice = HomematicChannel & { interface: HomematicInterface; firmware?: string; channels: HomematicChannel[] }
export type HomematicValueDescription = {
  key: string
  type: string
  readable: boolean
  writable: boolean
  min?: HomematicValue
  max?: HomematicValue
  unit?: string
  options?: string[]
}

type DeviceDescription = { ADDRESS: string; TYPE: string; PARENT?: string; FIRMWARE?: string; PARAMSETS?: string[] }
type ParameterDescription = {
  TYPE: string
  OPERATIONS: number
  MIN?: HomematicValue
  MAX?: HomematicValue
  UNIT?: string
  VALUE_LIST?: string[]
  /** Values with a meaning outside the range. The specification says a list; many devices send them by name instead. */
  SPECIAL?: { ID: string; VALUE: number }[] | Record<string, number>
}
type Names = Map<string, { name: string; rooms: string[] }>
type Subscription = { id: string; up: boolean; heard: number; reported: boolean; pongs: boolean }

/** Where each interface of a CCU listens (HomeMatic XML-RPC specification, 2.1). The encrypted port is 40000 higher. */
const INTERFACES: Record<HomematicInterface, { port: number; path: string }> = {
  'BidCos-Wired': { port: 2000, path: '/' },
  'BidCos-RF': { port: 2001, path: '/' },
  'HmIP-RF': { port: 2010, path: '/' },
  VirtualDevices: { port: 9292, path: '/groups' },
}
const READ = 1
const WRITE = 2
const TIMEOUT = 15_000

/** The CCU answers in ISO-8859-1 in some places and UTF-8 in others, and does not always say which. */
const text = (body: Buffer) => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(body)
  } catch {
    return body.toString('latin1')
  }
}
const stream = (body: Buffer) => Readable.from([Buffer.from(text(body))])
const collect = async (from: AsyncIterable<Buffer>) => {
  const parts: Buffer[] = []
  for await (const part of from) parts.push(part)
  return Buffer.concat(parts)
}

/** The CCU said no to a call: it is there, but the address, key or value is not right. */
class Refused extends BadRequestError {}

/** The CCU is there, but this interface is off: it has no radio module for it, or nothing wired. */
class NotRunning extends BadRequestError {}

/** The rooms a CCU comes with are stored as keys, such as roomLivingRoom, which its own pages translate. */
const roomName = (name: string) => {
  const words = /^room([A-Z]\w*)$/.exec(name)?.[1]?.replace(/([a-z])([A-Z0-9])/g, '$1 $2')
  return words ? words[0] + (words === words.toUpperCase() ? words.slice(1) : words.slice(1).toLowerCase()) : name
}

/**
 * Talks to a Homematic CCU over its XML-RPC interfaces, and lets it deliver events to a small server of its own.
 * The CCU forgets who listens when it restarts, so a subscription is checked every `checkEvery` milliseconds.
 */
export class HomematicService {
  private listeners = new Set<(event: HomematicEvent) => void>()
  private subscriptions = new Map<HomematicInterface, Subscription>()
  private starting?: Promise<void>
  private server?: Server
  private timer?: ReturnType<typeof setInterval>
  private checking = false
  private places = new Map<string, { name: HomematicInterface; values: boolean }>()
  private descriptions = new Map<string, Promise<Record<string, ParameterDescription>>>()

  constructor(
    private config: z.infer<typeof homematicSchema>,
    private login: HomematicLogin,
    private logger: Logger,
    private checkEvery = 30_000
  ) {}

  async listDevices(): Promise<HomematicDevice[]> {
    const [names, ...found] = await Promise.all([
      this.names(),
      ...this.config.interfaces.map(async (name) => ({ name, all: await this.descriptionsOf(name) })),
    ])
    return found.flatMap(({ name, all }) => {
      const channel = (d: DeviceDescription): HomematicChannel => ({
        address: d.ADDRESS,
        type: d.TYPE,
        name: names.get(d.ADDRESS)?.name,
        rooms: names.get(d.ADDRESS)?.rooms ?? [],
      })
      return all.filter((d) => !d.PARENT).map((d) => {
        const channels = all.filter((c) => c.PARENT === d.ADDRESS).map(channel)
        return {
          ...channel(d),
          interface: name,
          firmware: d.FIRMWARE,
          rooms: [...new Set(channels.flatMap((c) => c.rooms))],
          channels,
        }
      })
    })
  }

  /** What a channel can report and what can be set on it. */
  async describeChannel(address: string): Promise<HomematicValueDescription[]> {
    return Object.entries(await this.parameters(address)).map(([key, d]) => ({
      key,
      type: d.TYPE,
      readable: !!(d.OPERATIONS & READ),
      writable: !!(d.OPERATIONS & WRITE),
      min: d.MIN,
      max: d.MAX,
      unit: d.UNIT || undefined,
      options: d.VALUE_LIST,
    }))
  }

  /** Every current value of a channel, by its key. */
  async getValues(address: string) {
    const { name, values } = await this.placeOf(address)
    return (values ? await this.call(name, 'getParamset', [address, 'VALUES']) : {}) as Record<string, HomematicValue>
  }

  async setValue(address: string, key: string, value: HomematicValue) {
    const description = (await this.parameters(address))[key]
    if (!description) throw new NotFoundError(`${address} has no value ${key}`)
    if (!(description.OPERATIONS & WRITE)) throw new BadRequestError(`${key} of ${address} can only be read`)
    await this.call((await this.placeOf(address)).name, 'setValue', [address, key, wireValue(key, value, description)])
  }

  /** Calls `listener` for everything the CCU reports, until the returned function is called. */
  async subscribe(listener: (event: HomematicEvent) => void): Promise<() => Promise<void>> {
    this.listeners.add(listener)
    this.starting ??= this.listen()
    try {
      await this.starting
    } catch (error) {
      this.listeners.delete(listener)
      this.starting = undefined
      throw error
    }
    return async () => {
      this.listeners.delete(listener)
      if (!this.listeners.size) await this.stop()
    }
  }

  async stop() {
    clearInterval(this.timer)
    this.starting = undefined
    this.listeners.clear()
    const subscribed = [...this.subscriptions]
    this.subscriptions.clear()
    const url = this.server && this.callbackUrl
    await Promise.allSettled(
      subscribed.filter(([, s]) => s.up).map(async ([name]) => this.call(name, 'init', [await url, '']))
    )
    const server = this.server
    this.server = undefined
    if (server) {
      await new Promise((done) => {
        server.close(done)
        server.closeAllConnections()
      })
    }
  }

  private callbackUrl?: Promise<string>

  private async listen() {
    const server = createServer(async (request, response) => {
      try {
        const body = await collect(request)
        const [method, params] = await new Promise<[string, unknown[]]>((resolve, reject) =>
          new Deserializer().deserializeMethodCall(stream(body), (error, name, values) =>
            error ? reject(error) : resolve([name ?? '', values ?? []])
          )
        )
        const xml = serializer.serializeMethodResponse(this.answer(method, params))
        response.writeHead(200, { 'Content-Type': 'text/xml', 'Content-Length': Buffer.byteLength(xml) }).end(xml)
      } catch {
        response.writeHead(400).end()
      }
    })
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(this.config.callbackPort, () => {
        server.off('error', reject)
        resolve()
      })
    })
    this.server = server
    this.callbackUrl = undefined
    for (const name of this.config.interfaces) {
      // The id is what proves that a delivery comes from the CCU: only the CCU was told it.
      this.subscriptions.set(name, { id: `pikku-${name}-${randomUUID()}`, up: false, heard: 0, reported: false, pongs: false })
    }
    await this.check()
    this.timer = setInterval(() => void this.check(), this.checkEvery)
    this.timer.unref()
  }

  /** Signs on where that has not happened yet, or where the CCU stopped delivering. */
  private async check() {
    if (this.checking) return
    this.checking = true
    try {
      await Promise.all(
        [...this.subscriptions].map(async ([name, subscription]) => {
          try {
            if (subscription.up) {
              // The CCU answers a ping with an event of its own, which shows that deliveries arrive. Heating groups accept a
              // ping but never send that event, so silence only means something where it was seen before.
              const answered = await this.call(name, 'ping', [subscription.id]).then(() => true, (error) => {
                if (error instanceof Refused) return false
                throw error
              })
              if (!answered || !subscription.pongs || Date.now() - subscription.heard < this.checkEvery * 3) return
              this.logger.warn(`Homematic: ${name} stopped delivering events, signing on again`)
            }
            const url = await this.ownUrl(name)
            if (!this.subscriptions.has(name)) return
            subscription.heard = Date.now()
            await this.call(name, 'init', [url, subscription.id])
            subscription.up = true
            subscription.reported = false
            this.logger.info(`Homematic: listening to ${name}`)
          } catch (error) {
            if (!subscription.reported) {
              this.logger.error(`Homematic: ${name} of ${this.config.host} cannot be used, trying again: ${(error as Error).message}`)
            }
            subscription.up = false
            subscription.reported = true
          }
        })
      )
    } finally {
      this.checking = false
    }
  }

  private answer(method: string, params: unknown[]): unknown {
    if (method === 'system.multicall') {
      const calls = (params[0] ?? []) as { methodName: string; params: unknown[] }[]
      return calls.map((call) => [this.answer(call.methodName, call.params ?? [])])
    }
    if (method === 'system.listMethods') return ['system.multicall', 'event', 'listDevices', 'newDevices', 'deleteDevices', 'updateDevice']
    const known = [...this.subscriptions].find(([, s]) => s.id === params[0])
    if (!known) return ''
    const [name, subscription] = known
    subscription.heard = Date.now()
    if (method === 'listDevices') return []
    if (method === 'newDevices' || method === 'deleteDevices' || method === 'updateDevice') {
      this.places.clear()
      this.descriptions.clear()
    }
    if (method === 'event') {
      const [, address, key, value] = params as [string, string, string, HomematicValue]
      if (key === 'PONG') subscription.pongs = true
      if (address !== 'CENTRAL' && !address.startsWith('CENTRAL:')) {
        for (const listener of this.listeners) listener({ interface: name, address, key, value })
      }
    }
    return ''
  }

  /** This computer as the CCU sees it: the address the connection to the CCU goes out from. */
  private ownUrl(name: HomematicInterface) {
    this.callbackUrl ??= (async () => {
      const { port } = this.server!.address() as AddressInfo
      const host = this.config.callbackHost ?? (await this.send(this.port(name), INTERFACES[name].path, '', 'text/xml')).from
      return `http://${host.includes(':') ? `[${host}]` : host}:${port}`
    })()
    this.callbackUrl.catch(() => (this.callbackUrl = undefined))
    return this.callbackUrl
  }

  private async descriptionsOf(name: HomematicInterface) {
    const all = (await this.call(name, 'listDevices', []).catch((error) => {
      if (error instanceof NotRunning) return []
      throw error
    })) as DeviceDescription[]
    for (const d of all) this.places.set(d.ADDRESS, { name, values: d.PARAMSETS?.includes('VALUES') ?? true })
    return all
  }

  private async placeOf(address: string) {
    if (!this.places.has(address)) {
      const tried = await Promise.allSettled(this.config.interfaces.map((name) => this.descriptionsOf(name)))
      const failed = tried.find((t) => t.status === 'rejected')
      if (!this.places.has(address) && failed) throw failed.reason
    }
    const place = this.places.get(address)
    if (!place) throw new NotFoundError(`The CCU has no device ${address}`)
    return place
  }

  private async parameters(address: string) {
    const { name, values } = await this.placeOf(address)
    if (!values) return {}
    let description = this.descriptions.get(address)
    if (!description) {
      description = this.call(name, 'getParamsetDescription', [address, 'VALUES']) as Promise<Record<string, ParameterDescription>>
      this.descriptions.set(address, description)
      description.catch(() => this.descriptions.delete(address))
    }
    return description
  }

  /** Names and rooms are not part of the interfaces: only the web side of the CCU has them, behind a sign-in. */
  private async names(): Promise<Names> {
    const names: Names = new Map()
    if (!this.login) return names
    const session = await this.web<string>('Session.login', this.login).catch((error) => {
      if (error instanceof Refused) return undefined
      throw error
    })
    if (!session) throw new UnauthorizedError('The CCU did not accept this username and password, or has too many people signed in')
    try {
      type Named = { id: string; name: string; address: string }
      const [devices, rooms] = await Promise.all([
        this.web<(Named & { channels: Named[] })[]>('Device.listAllDetail', { _session_id_: session }),
        this.web<{ name: string; channelIds: string[] }[]>('Room.getAll', { _session_id_: session }),
      ])
      for (const device of devices) {
        for (const { id, name, address } of [device, ...device.channels]) {
          names.set(address, { name, rooms: rooms.filter((r) => r.channelIds.includes(id)).map((r) => roomName(r.name)) })
        }
      }
    } finally {
      // The CCU allows only a few sessions at a time.
      await this.web('Session.logout', { _session_id_: session }).catch(() => {})
    }
    return names
  }

  private async web<T>(method: string, params: object): Promise<T> {
    const port = this.config.ports?.web ?? (this.config.tls ? 443 : 80)
    const { body } = await this.send(port, '/api/homematic.cgi', JSON.stringify({ version: '1.1', jsonrpc: '1.1', id: 1, method, params }), 'application/json')
    const { result, error } = JSON.parse(text(body)) as { result: T; error?: { message: string } | null }
    if (error) throw new Refused(`The CCU refused ${method}: ${error.message}`)
    return result
  }

  private port(name: HomematicInterface) {
    return this.config.ports?.[name] ?? INTERFACES[name].port + (this.config.tls ? 40_000 : 0)
  }

  private async call(name: HomematicInterface, method: string, params: unknown[]): Promise<unknown> {
    const { body, status } = await this.send(this.port(name), INTERFACES[name].path, serializer.serializeMethodCall(method, params), 'text/xml')
    if (status === 401) {
      throw new UnauthorizedError(
        this.login ? 'The CCU did not accept this username and password' : 'The CCU asks for a sign-in: set HOMEMATIC_LOGIN'
      )
    }
    if (status === 403) {
      throw new UnauthorizedError(`The CCU does not let this computer use ${name}. Allow it under Settings, Control panel, Configure firewall`)
    }
    if (status !== 200) throw new NotRunning(`${name} is not running on the CCU (it answered ${status})`)
    return new Promise((resolve, reject) =>
      new Deserializer().deserializeMethodResponse(stream(body), (error, value) => {
        if (!error) return resolve(value)
        const fault = error as Error & { faultString?: string }
        reject(fault.faultString === undefined ? error : new Refused(`The CCU refused ${method}: ${fault.faultString}`))
      })
    )
  }

  private send(port: number, path: string, body: string, type: string) {
    const { host, tls, certificate } = this.config
    return new Promise<{ body: Buffer; status: number; from: string }>((resolve, reject) => {
      const request = (tls ? httpsRequest : httpRequest)(
        {
          host,
          port,
          path,
          method: 'POST',
          signal: AbortSignal.timeout(TIMEOUT),
          headers: { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body) },
          auth: this.login && `${this.login.username}:${this.login.password}`,
          // Its own certificate is the only one accepted then, and it rarely carries the address it is reached by.
          ...(certificate && { ca: certificate, checkServerIdentity: () => undefined }),
        },
        (response) => {
          const from = (response.socket.localAddress ?? '').replace(/^::ffff:/, '')
          collect(response).then((all) => resolve({ body: all, status: response.statusCode ?? 0, from }), reject)
        }
      )
      request.on('error', reject)
      request.end(body)
    })
  }
}

/** The value as this parameter wants it. A number without decimals would otherwise be sent as a whole number, which a FLOAT refuses. */
const wireValue = (key: string, value: HomematicValue, d: ParameterDescription): unknown => {
  const wrong = (wanted: string) => new BadRequestError(`${key} takes ${wanted}, not ${JSON.stringify(value)}`)
  switch (d.TYPE) {
    case 'BOOL':
    case 'ACTION':
      if (typeof value !== 'boolean') throw wrong('true or false')
      return value
    case 'ENUM': {
      const at = typeof value === 'number' ? value : (d.VALUE_LIST ?? []).indexOf(String(value))
      if (!Number.isInteger(at) || !d.VALUE_LIST?.[at]) throw wrong(`one of ${d.VALUE_LIST?.filter(Boolean).join(', ')}`)
      return at
    }
    case 'FLOAT':
    case 'INTEGER': {
      const special = (Array.isArray(d.SPECIAL) ? d.SPECIAL.map((s) => s.VALUE) : Object.values(d.SPECIAL ?? {})).includes(value as number)
      const inside = typeof value === 'number' && (d.TYPE === 'FLOAT' || Number.isInteger(value))
        && value >= Number(d.MIN ?? -Infinity) && value <= Number(d.MAX ?? Infinity)
      if (!special && !inside) throw wrong(`a ${d.TYPE === 'FLOAT' ? 'number' : 'whole number'} from ${d.MIN} to ${d.MAX}`)
      return d.TYPE === 'FLOAT' ? { explicitDouble: value } : value
    }
    default:
      return String(value)
  }
}
