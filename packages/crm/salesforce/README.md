# @pikku/addon-salesforce

Salesforce CRM API.

## Use it

```bash
bun add @pikku/addon-salesforce
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'salesforce', package: '@pikku/addon-salesforce' })
```

## Secrets

- `SALESFORCE_OAUTH_APP` — OAuth2 app client id and secret for Salesforce.

## Variables

- `SALESFORCE_BASE_URL` — The base URL for the Salesforce API.

## Credentials

Each user connects their own.

- `salesforce` — Salesforce CRM API.

## Functions

<details>
<summary>All 65 functions</summary>

- `accountAddNote` — Add note to account.
- `accountCreate` — Create Account.
- `accountDelete` — Delete Account.
- `accountGetAll` — Get many Account.
- `accountGetSummary` — Get Account summary.
- `accountGet` — Get Account.
- `accountUpdate` — Update Account.
- `accountUpsert` — Create or update Account.
- `attachmentCreate` — Create Attachment.
- `attachmentDelete` — Delete Attachment.
- `attachmentGetAll` — Get many Attachment.
- `attachmentGetSummary` — Get Attachment summary.
- `attachmentGet` — Get Attachment.
- `attachmentUpdate` — Update Attachment.
- `caseAddComment` — Add comment to case.
- `caseCreate` — Create Case.
- `caseDelete` — Delete Case.
- `caseGetAll` — Get many Case.
- `caseGetSummary` — Get Case summary.
- `caseGet` — Get Case.
- `caseUpdate` — Update Case.
- `contactAddNote` — Add note to contact.
- `contactAddToCampaign` — Add contact to campaign.
- `contactCreate` — Create Contact.
- `contactDelete` — Delete Contact.
- `contactGetAll` — Get many Contact.
- `contactGetSummary` — Get Contact summary.
- `contactGet` — Get Contact.
- `contactUpdate` — Update Contact.
- `contactUpsert` — Create or update Contact.
- `customObjectCreate` — Create CustomObject.
- `customObjectDelete` — Delete CustomObject.
- `customObjectGetAll` — Get many CustomObject.
- `customObjectGet` — Get CustomObject.
- `customObjectUpdate` — Update CustomObject.
- `customObjectUpsert` — Create or update CustomObject.
- `documentUpload` — Upload document.
- `flowGetAll` — Get many flows.
- `flowInvoke` — Invoke flow.
- `leadAddNote` — Add note to lead.
- `leadAddToCampaign` — Add lead to campaign.
- `leadCreate` — Create Lead.
- `leadDelete` — Delete Lead.
- `leadGetAll` — Get many Lead.
- `leadGetSummary` — Get Lead summary.
- `leadGet` — Get Lead.
- `leadUpdate` — Update Lead.
- `leadUpsert` — Create or update Lead.
- `opportunityAddNote` — Add note to opportunity.
- `opportunityCreate` — Create Opportunity.
- `opportunityDelete` — Delete Opportunity.
- `opportunityGetAll` — Get many Opportunity.
- `opportunityGetSummary` — Get Opportunity summary.
- `opportunityGet` — Get Opportunity.
- `opportunityUpdate` — Update Opportunity.
- `opportunityUpsert` — Create or update Opportunity.
- `searchQuery` — Search records.
- `taskCreate` — Create Task.
- `taskDelete` — Delete Task.
- `taskGetAll` — Get many Task.
- `taskGetSummary` — Get Task summary.
- `taskGet` — Get Task.
- `taskUpdate` — Update Task.
- `userGetAll` — Get many User.
- `userGet` — Get user.

</details>
