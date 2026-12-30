# @pikku/addon-security-scorecard

SecurityScorecard addon.

## Use it

```bash
bun add @pikku/addon-security-scorecard
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'security-scorecard', package: '@pikku/addon-security-scorecard' })
```

## Variables

- `SECURITY_SCORECARD_BASE_URL` — The base URL for the SecurityScorecard API.

## Credentials

Each user connects their own.

- `securityScorecard` — SecurityScorecard addon.

## Functions

- `companyGetFactorHistorical` — Get historical company factor scores.
- `companyGetFactor` — Get company factor scores.
- `companyGetHistoricalScore` — Get historical company score.
- `companyGetScorePlan` — Get a company score plan by target.
- `companyGetScorecard` — Get a company scorecard.
- `industryGetFactorHistorical` — Get historical industry factor scores.
- `industryGetFactor` — Get industry factor scores.
- `industryGetScore` — Get an industry score.
- `inviteCreate` — Create an invitation.
- `portfolioCompanyAdd` — Add a company to a portfolio.
- `portfolioCompanyGetAll` — Get all companies in a portfolio.
- `portfolioCompanyRemove` — Remove a company from a portfolio.
- `portfolioCreate` — Create a portfolio.
- `portfolioDelete` — Delete a portfolio.
- `portfolioGetAll` — Get all portfolios.
- `portfolioUpdate` — Update a portfolio.
- `reportDownload` — Download a generated report file.
- `reportGenerate` — Generate a report.
- `reportGetAll` — Get recent reports.
