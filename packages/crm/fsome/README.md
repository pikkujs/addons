# @pikku/addon-fsome

Search and enrich business contacts and companies, and find funding rounds, with the [FSOME](https://fsome.com) Data API. Every function only reads.

| Function | What it does | FSOME credits |
|---|---|---|
| `contactsSearch` | Contacts by title, level, department, company or place | 1 per record |
| `companiesSearch` | Companies by name, industry, country, size, revenue or funding | 1 per record |
| `fundingRoundsSearch` | Funding rounds by company, type, amount or date | 1 per record |
| `contactEnrich` | One person by email, LinkedIn profile, or name and domain | 1 when found |
| `companyEnrich` | One company by domain or LinkedIn page | 1 when found |
| `usageGet` | Credits used and left | free |

## Setup

Create a key with the `read` and `enrich` scopes in your account at https://fsome.com and store it as the `fsome` credential: `{ "apiKey": "..." }`.

```ts
wireAddon({ name: 'fsome', package: '@pikku/addon-fsome' })

await rpc.invoke('fsome:companiesSearch', { filters: { countries: ['Germany'] }, limit: 5 })
```

A search needs at least one filter. All filters are listed at https://fsome.com/api-docs.
