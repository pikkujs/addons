import { createServer, request, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { Readable } from 'node:stream'
import Deserializer from 'homematic-xmlrpc/lib/deserializer.js'
import serializer from 'homematic-xmlrpc/lib/serializer.js'

const DEVICES = [
  { ADDRESS: 'PLUG1', TYPE: 'HmIP-PS', PARENT: '', FIRMWARE: '2.6.2', PARAMSETS: ['MASTER'] },
  { ADDRESS: 'PLUG1:3', TYPE: 'SWITCH_VIRTUAL_RECEIVER', PARENT: 'PLUG1' },
  { ADDRESS: 'HEAT1', TYPE: 'HmIP-eTRV-2', PARENT: '' },
  { ADDRESS: 'HEAT1:1', TYPE: 'HEATING_CLIMATECONTROL_TRANSCEIVER', PARENT: 'HEAT1' },
]
const VALUES: Record<string, Record<string, object>> = {
  'PLUG1:3': {
    STATE: { TYPE: 'BOOL', OPERATIONS: 7, MIN: false, MAX: true },
    PROCESS: { TYPE: 'ENUM', OPERATIONS: 5, VALUE_LIST: ['STABLE', 'NOT_STABLE'], MIN: 0, MAX: 1 },
  },
  'HEAT1:1': {
    SET_POINT_TEMPERATURE: { TYPE: 'FLOAT', OPERATIONS: 7, MIN: { explicitDouble: 4.5 }, MAX: { explicitDouble: 30.5 }, UNIT: '°C' },
    LEVEL: { TYPE: 'FLOAT', OPERATIONS: 7, MIN: 0, MAX: 1, SPECIAL: { LOCKED: { explicitDouble: -0.005 } } },
    RAMP: { TYPE: 'FLOAT', OPERATIONS: 7, MIN: 0, MAX: 1, SPECIAL: [{ ID: 'NOT_USED', VALUE: 111600 }] },
    WINDOW_STATE: { TYPE: 'ENUM', OPERATIONS: 7, VALUE_LIST: ['CLOSED', 'OPEN'], MIN: 0, MAX: 1 },
    PRESS_SHORT: { TYPE: 'ACTION', OPERATIONS: 6, MIN: false, MAX: true },
  },
}
type Raw = { method: string; params: any[]; xml: string }

/** Answers as a CCU3 does (HomeMatic XML-RPC specification 2.16): the HmIP interface and the web interface on one port. */
export class PretendCcu {
  calls: Raw[] = []
  subscriber?: { url: string; id: string }
  mute = false
  sessions = 0
  /** The radio module is missing: the CCU answers with a web page. */
  off = false
  private server?: Server
  port = 0

  async start() {
    this.server = createServer(async (req, res) => {
      const parts: Buffer[] = []
      for await (const part of req) parts.push(part)
      const body = Buffer.concat(parts).toString()
      if (req.url === '/api/homematic.cgi') {
        const result = this.web(JSON.parse(body))
        const error = result === null ? { name: 'JSONRPCError', code: 501, message: 'invalid credentials or too many sessions' } : null
        return res.end(Buffer.from(JSON.stringify({ version: '1.1', result, error }), 'latin1'))
      }
      if (this.off) return res.writeHead(503, { 'Content-Type': 'text/html' }).end('<!DOCTYPE html><html><title>HomeMatic</title></html>')
      if (!body) return res.end()
      const [method, params] = await new Promise<[string, any[]]>((resolve, reject) =>
        new Deserializer().deserializeMethodCall(Readable.from([Buffer.from(body)]), (e, m, p) => (e ? reject(e) : resolve([m!, p as any[]]))))
      this.calls.push({ method, params, xml: body })
      res.end(this.answer(method, params))
    })
    await new Promise<void>((done) => this.server!.listen(this.port, '127.0.0.1', done))
    this.port = (this.server.address() as AddressInfo).port
  }

  /** Like pulling the plug: it forgets who was listening. */
  async stop() {
    this.subscriber = undefined
    await new Promise((done) => { this.server!.close(done); this.server!.closeAllConnections() })
  }

  private web({ method, params }: { method: string; params: any }) {
    if (method === 'Session.login') return params.password === 'secret' ? (this.sessions++, 'abc') : null
    if (method === 'Session.logout') return (this.sessions--, true)
    if (method === 'Room.getAll') return [{ id: '10', name: 'Küche', channelIds: ['2'] }, { id: '11', name: 'roomLivingRoom', channelIds: ['2'] }]
    return [{ id: '1', name: 'Coffee machine', address: 'PLUG1', channels: [{ id: '2', name: 'Coffee machine:3', address: 'PLUG1:3' }] }]
  }

  private answer(method: string, params: any[]) {
    const ok = (value: unknown) => serializer.serializeMethodResponse(value)
    if (method === 'listDevices') return ok(DEVICES)
    if (method === 'getParamsetDescription') return ok(VALUES[params[0]] ?? {})
    if (method === 'getParamset') return ok(params[0] === 'PLUG1:3' ? { STATE: true, PROCESS: 0 } : { SET_POINT_TEMPERATURE: 21.5, WINDOW_STATE: 0 })
    if (method === 'init') {
      this.subscriber = params[1] ? { url: params[0], id: params[1] } : undefined
      if (this.subscriber) setTimeout(() => void this.deliver('listDevices', [this.subscriber?.id]).catch(() => {}), 5)
      return ok('')
    }
    if (method === 'ping') {
      if (!this.mute && this.subscriber) void this.event('CENTRAL', 'PONG', params[0]).catch(() => {})
      return ok(true)
    }
    if (method === 'setValue') return ok('')
    return '<?xml version="1.0"?><methodResponse><fault><value><struct><member><name>faultCode</name><value><i4>-1</i4></value></member><member><name>faultString</name><value>Unknown method</value></member></struct></value></fault></methodResponse>'
  }

  event(address: string, key: string, value: unknown, id = this.subscriber!.id) {
    return this.deliver('system.multicall', [[{ methodName: 'event', params: [id, address, key, value] }]])
  }

  deliver(method: string, params: unknown[]) {
    const xml = serializer.serializeMethodCall(method, params)
    return new Promise<string>((resolve, reject) => {
      const out = request(this.subscriber!.url, { method: 'POST', headers: { 'Content-Length': Buffer.byteLength(xml) } }, async (res) => {
        let body = ''
        for await (const part of res) body += part
        resolve(body)
      })
      out.on('error', reject)
      out.end(xml)
    })
  }
}

export const until = async (what: () => unknown, ms = 5000) => {
  for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 10))) if (what()) return
  throw new Error(`Never happened: ${what}`)
}
