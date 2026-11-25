import { pikkuFunc } from '#pikku/addon/function'
import { hashAudience, requireKnownIds, requireSelection, resolveRecipients } from '../../lib/audience.js'
import { PreviewInput, PreviewOutput } from '../../lib/broadcast.schemas.js'
import { requireEmails, requirePageUrl, withToken } from '../../lib/config.js'
import { pickLocale, renderBroadcast } from '../../lib/email-templates.js'
import { requireName } from '../../lib/input.js'
import { MAX_RECIPIENTS } from '../../lib/schemas.js'
import { requireSendableTemplate } from '../../lib/templates-for-send.js'

export const previewBroadcast = pikkuFunc({
  description:
    'Render a deployed broadcast template and count who a send to these lists and tags would reach. Returns the template version and audience hash a send has to name',
  node: { displayName: 'Preview Broadcast', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: PreviewInput,
  output: PreviewOutput,
  tags: ['addon'],
  func: async ({ kysely, variables, subscribersEmails }, data) => {
    const emails = requireEmails({ subscribersEmails })
    const { asset, version } = await requireSendableTemplate(emails, data.templateName)
    const selection = requireSelection(data.listIds, data.tagIds)
    await requireKnownIds(kysely, selection)
    const recipients = await resolveRecipients(kysely, selection)
    const locale = pickLocale(asset, data.locale)
    // An unsigned token: the link in a preview unsubscribes nobody.
    const unsubscribeUrl = withToken(await requirePageUrl({ variables }, 'SUBSCRIBERS_UNSUBSCRIBE_URL'), 'preview')
    const rendered = renderBroadcast(emails, data.templateName, locale, {
      name: requireName(data.sampleName ?? ''),
      unsubscribeUrl,
    })
    return {
      templateName: data.templateName,
      templateVersion: version,
      locale,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      recipientCount: Math.min(recipients.length, MAX_RECIPIENTS),
      tooManyRecipients: recipients.length > MAX_RECIPIENTS,
      audienceHash: await hashAudience(selection, recipients),
    }
  },
})
