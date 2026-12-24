import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'

export async function verifyListeners(
  binary: string,
  directory: string,
  config: object,
  client: string,
  observer: string
) {
  const reserve = () =>
    Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch: () => new Response(null, { status: 503 }),
    })
  const api = reserve()
  const control = reserve()
  const publicURL = api.url.origin
  const adminURL = control.url.origin
  await writeFile(
    join(directory, 'gateway.json'),
    JSON.stringify({ ...config, port: api.port, adminPort: control.port })
  )
  await Promise.all([api.stop(true), control.stop(true)])
  const child = Bun.spawn([binary, 'serve', directory], {
    env: { PATH: process.env.PATH, FIXTURE_KEY: 'fixture' },
    stdout: 'pipe',
    stderr: 'inherit',
  })
  const models = (base: string) =>
    fetch(base + '/v1/models', {
      headers: { authorization: 'Bearer ' + client },
      signal: AbortSignal.timeout(3000),
    })
  const rpc = (base: string) =>
    fetch(base + '/rpc/listModels%40v1', {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + observer,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ rpcName: 'listModels@v1', data: {} }),
      signal: AbortSignal.timeout(3000),
    })
  try {
    const ready = await Promise.race([
      child.stdout.getReader().read(),
      Bun.sleep(10000).then(() => {
        throw new Error('Gateway startup timed out')
      }),
    ])
    assert.match(new TextDecoder().decode(ready.value), /Gateway ready/)
    assert.equal((await models(publicURL)).status, 200)
    assert.equal((await rpc(adminURL)).status, 200)
    assert.equal((await rpc(publicURL)).status, 404)
    assert.equal((await models(adminURL)).status, 404)
  } finally {
    child.kill('SIGTERM')
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000)
    await child.exited
    clearTimeout(timer)
  }
  assert.equal(child.exitCode, 0)
  console.log('Verified compiled Pikku HTTP and RPC listener isolation')
}
