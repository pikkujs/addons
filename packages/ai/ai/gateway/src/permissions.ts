import { pikkuAuth } from '#pikku/auth'

export const canInfer = pikkuAuth(
  async ({ aiGateway }, session) =>
    aiGateway.isMember(session) && !aiGateway.isAdministrator(session)
)
export const canObserve = pikkuAuth(
  async ({ aiGateway }, session) =>
    aiGateway.isAdministrator(session) && !aiGateway.isProvisioner(session)
)
