import { pikkuPermission } from '#pikku/addon/auth'

export const canInspectCurrentKey = pikkuPermission<{ model: string }>(
  async ({ aiGateway }, { model }, { session }) =>
    aiGateway.canInspectModel(session, model)
)
