# @pikku/addon-copper

Consume the Copper CRM API.

## Use it

```bash
bun add @pikku/addon-copper
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'copper', package: '@pikku/addon-copper' })
```

## Variables

- `COPPER_BASE_URL` — The base URL for the Copper API.

## Credentials

Each user connects their own.

- `copper` — Consume the Copper CRM API.

## Functions

- `companyCreate` — Create a company.
- `companyDelete` — Delete a company.
- `companyGetAll` — List companies.
- `companyGet` — Get a company.
- `companyUpdate` — Update a company.
- `customerSourceGetAll` — List customer sources.
- `leadCreate` — Create a lead.
- `leadDelete` — Delete a lead.
- `leadGetAll` — List leads.
- `leadGet` — Get a lead.
- `leadUpdate` — Update a lead.
- `opportunityCreate` — Create an opportunity.
- `opportunityDelete` — Delete an opportunity.
- `opportunityGetAll` — List opportunities.
- `opportunityGet` — Get an opportunity.
- `opportunityUpdate` — Update an opportunity.
- `personCreate` — Create a person.
- `personDelete` — Delete a person.
- `personGetAll` — List people.
- `personGet` — Get a person.
- `personUpdate` — Update a person.
- `projectCreate` — Create a project.
- `projectDelete` — Delete a project.
- `projectGetAll` — List projects.
- `projectGet` — Get a project.
- `projectUpdate` — Update a project.
- `taskCreate` — Create a task.
- `taskDelete` — Delete a task.
- `taskGetAll` — List tasks.
- `taskGet` — Get a task.
- `taskUpdate` — Update a task.
- `userGetAll` — List users.
