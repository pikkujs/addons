import { pikkuFunc } from '#pikku/addon/function'
import { ListTemplatesOutput } from '../../lib/broadcast.schemas.js'
import { requireEmails } from '../../lib/config.js'
import { broadcastTemplate, inspectTemplate, templateVersion } from '../../lib/email-templates.js'

export const listBroadcastTemplates = pikkuFunc({
  description:
    "List the application's deployed email templates named broadcast-*, each with its content version and what stops it from being sent",
  node: { displayName: 'List Broadcast Templates', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  output: ListTemplatesOutput,
  tags: ['addon'],
  func: async ({ subscribersEmails }) => {
    const emails = requireEmails({ subscribersEmails })
    const templates = []
    for (const name of Object.keys(emails.templates).sort()) {
      const asset = broadcastTemplate(emails, name)
      if (!asset) continue
      templates.push({
        name,
        version: await templateVersion(asset),
        subject: asset.subject.trim(),
        locales: Object.keys(asset.hashes).sort(),
        problems: inspectTemplate(emails, name, asset),
      })
    }
    return { templates }
  },
})
