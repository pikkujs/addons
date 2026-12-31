import { FsomeService } from './fsome-api.service.js'
import { pikkuAddonWireServices } from '#pikku/addon/setup'

export const createWireServices = pikkuAddonWireServices(async (_services, wire) => {
  if (!wire.getCredential) {
    throw new Error('Credential resolution is not available in this runtime')
  }
  const cred = await wire.getCredential<{ apiKey: string }>('fsome')
  if (!cred?.apiKey) {
    throw new Error('Missing fsome credential')
  }
  return { fsome: new FsomeService(cred) }
})
