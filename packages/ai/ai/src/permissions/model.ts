import { pikkuPermission, pikkuAuth } from '#pikku/addon/auth'

export const canInspectCurrentKey = pikkuPermission<{ model: string }>(
  async ({ aiGateway }, { model }, { session }) =>
    aiGateway.canInspectModel(session, model)
)

export const canUseGateway = pikkuAuth(async ({ aiGateway }, session) =>
  aiGateway.isMember(session)
)
export const canManageTenant = pikkuAuth(async ({ aiGateway }, session) =>
  aiGateway.isAdministrator(session)
)
