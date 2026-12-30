---
'@pikku/addon-github': minor
'@pikku/addon-slack': minor
'@pikku/addon-notion': minor
'@pikku/addon-jira': minor
---

Every input and result now has its type, taken from the service's own OpenAPI spec. Inputs that accepted anything are now checked, so a request that does not match the spec is refused before it is sent.
