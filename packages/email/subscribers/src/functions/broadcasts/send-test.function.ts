import { pikkuFunc } from '#pikku/addon/function'
import { TestSendInput, TestSendOutput } from '../../lib/broadcast.schemas.js'
import { optionalAddress, RECIPIENT_PATTERN, requireEmails, requireEmailService, withToken } from '../../lib/config.js'
import { loadMailSettings, unsubscribeHeaders } from '../../lib/delivery.js'
import { pickLocale, renderBroadcast } from '../../lib/email-templates.js'
import { refuse } from '../../lib/errors.js'
import { requireName } from '../../lib/input.js'
import { requireSendableTemplate } from '../../lib/templates-for-send.js'

export const sendTestEmail = pikkuFunc({
  description: 'Send a deployed broadcast template to SUBSCRIBERS_TEST_RECIPIENT, and to nobody else',
  node: { displayName: 'Send Test Email', category: 'Broadcasts', type: 'action' },
  expose: true,
  scopes: ['subscribers:manage'],
  input: TestSendInput,
  output: TestSendOutput,
  tags: ['addon'],
  func: async ({ subscribersLinks, variables, emailService: mailer, subscribersEmails }, data) => {
    const emails = requireEmails({ subscribersEmails })
    const emailService = requireEmailService({ emailService: mailer })
    const to = await optionalAddress({ variables }, 'SUBSCRIBERS_TEST_RECIPIENT', RECIPIENT_PATTERN)
    if (!to) throw refuse('TEST_RECIPIENT_NOT_SET')
    const { asset } = await requireSendableTemplate(emails, data.templateName, data.templateVersion)
    const settings = await loadMailSettings({ subscribersLinks, variables })
    // An unsigned token: the link in a test unsubscribes nobody.
    const unsubscribeUrl = withToken(settings.unsubscribeUrl, 'test')
    const rendered = renderBroadcast(emails, data.templateName, pickLocale(asset, data.locale), {
      name: requireName(data.sampleName ?? ''),
      unsubscribeUrl,
    })
    await emailService.send({
      to,
      ...(settings.from && { from: settings.from }),
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      headers: unsubscribeHeaders(unsubscribeUrl, settings.oneClickUrl && withToken(settings.oneClickUrl, 'test')),
    })
    return { to }
  },
})
