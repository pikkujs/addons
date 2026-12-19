import { conflict, refuse } from './errors.js'
import { broadcastTemplate, inspectTemplate, templateVersion, type SubscribersEmails } from './email-templates.js'

/** The deployed template, refused unless it can be sent. */
export const requireSendableTemplate = async (emails: SubscribersEmails, name: string, expectedVersion?: string) => {
  const asset = broadcastTemplate(emails, name)
  if (!asset) throw refuse('TEMPLATE_NOT_FOUND')
  const version = await templateVersion(asset)
  if (expectedVersion !== undefined && version !== expectedVersion) throw conflict('TEMPLATE_CHANGED')
  const problems = inspectTemplate(emails, name, asset)
  if (problems.length) {
    throw refuse(
      'TEMPLATE_NOT_SENDABLE',
      problems.map((problem) => `${problem.code} (${problem.values.join(', ')})`).join('; ')
    )
  }
  return { asset, version }
}
