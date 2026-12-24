import { z } from 'zod'
import { defineVariable } from '@pikku/core/variable'

export const jiraBaseUrlSchema = z
  .string()
  .url()
  .regex(
    /^https:\/(?:\/[a-zA-Z0-9-]+\.atlassian\.net|\/api\.atlassian\.com\/ex\/jira\/[a-fA-F0-9-]+)$/
  )
  .default('https://your-domain.atlassian.net')

defineVariable({
  name: 'JIRA_BASE_URL',
  displayName: 'Jira Base URL',
  description: 'The base URL for the Jira API.',
  variableId: 'JIRA_BASE_URL',
  schema: jiraBaseUrlSchema,
})
