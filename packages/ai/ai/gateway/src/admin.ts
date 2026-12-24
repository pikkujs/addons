import { readFile, link, unlink, writeFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { ForbiddenError } from '#pikku/error'
import type { Gateway } from '@pikku/addon-ai/database'
async function keep(path: string, candidate?: string) {
  if (candidate) {
    const temp = path + '.' + crypto.randomUUID()
    await writeFile(temp, candidate, { mode: 0o600, flag: 'wx' })
    try {
      await link(temp, path)
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
    } finally {
      await unlink(temp)
    }
  }
  const file = await stat(path)
  if (!file.isFile() || (file.mode & 0o077) !== 0) throw new ForbiddenError()
  return (await readFile(path, 'utf8')).trim()
}

function ownerPath(directory: string, tenant: string) {
  return join(
    directory,
    new Bun.CryptoHasher('sha256').update(tenant).digest('hex') + '.owner'
  )
}

export async function provision(
  gateway: Gateway,
  directory: string,
  tenantId: string
) {
  const account = await gateway.ensureOwner(
    { tenantId, subjectId: 'owner' },
    (candidate) => keep(ownerPath(directory, tenantId), candidate)
  )
  return { tenantId, keyId: account.session.ai.keyId }
}

export async function owner(
  gateway: Gateway,
  directory: string,
  tenantId: string
) {
  const secret = await keep(ownerPath(directory, tenantId))
  const account = await gateway.connect(secret)
  if (
    account.session.ai.tenantId !== tenantId ||
    !gateway.isProvisioner(account.session)
  )
    throw new ForbiddenError()
  return { secret, account }
}
