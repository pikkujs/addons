# Connecting incident destinations

Each package exports a factory from its `/incidents` entry point. The returned object implements Pikku’s `IncidentSink` contract structurally. Only the event fields that a provider needs appear in its write signature. An addon does not need a second copy of the core runtime. Native Pikku remains responsible for authorization, policy evaluation, acknowledgement, incident ownership and recovery.

## Register a destination

```ts
import { IncidentSinks, type IncidentSink } from '@pikku/core/incidents'
import { createPagerDutyIncidentSink } from '@pikku/addon-pagerduty/incidents'

export function checkoutDestinations(routingKey: string) {
  const sinks = new IncidentSinks()
  const onCall: IncidentSink = createPagerDutyIncidentSink({
    id: 'checkout-oncall',
    source: 'Checkout',
    routingKey,
  })
  sinks.add(onCall, {
    'runtime.degraded': [
      'incident.declared',
      'incident.acknowledged',
      'incident.escalated',
      'incident.resolved',
    ],
  })
  return sinks
}
```

Supply the registry to an `IncidentManager` bound to one authorized scope. Resolve credentials from that scope in trusted services. Use stable destination IDs and create a new destination ID when changing the account. Never copy a routing key into event metadata. For providers that use a client, inject the addon's authorized service or a compatible scoped client. Configure bounded timeouts, current grants and egress controls at the client boundary.

Issue events for runtime faults use `runtime.fault`. Automatic incident transitions use `runtime.degraded`. A manager with a custom type uses that type for its domain events. Select only supported transitions in the registration map.

| Package under `@pikku/addon-` | Factory | Supported behavior |
| --- | --- | --- |
| pagerduty | `createPagerDutyIncidentSink` | Declare and escalate via trigger, acknowledge and resolve. Supply an Events API routing key, source label and optional EU region. The [deduplication key](https://pagerduty.github.io/pdpyras/module_reference.html) is stable for an episode. |
| signl4 | `createSignl4IncidentSink` | Declare, acknowledge and resolve through a [team webhook](https://docs.signl4.com/integrations/webhook/). Supply a team secret and title. |
| servicenow | `createServiceNowIncidentSink` | Declare, escalate urgency, acknowledge and resolve an incident via the [Table API](https://developer.servicenow.com/print_page.do?category=null&identifier=c_TableAPI&module=api&release=zurich). Supply a client, title, acknowledgedState, resolvedState and closeCode from the instance. Multiple matches for the correlation ID stop delivery. |
| sentry | `createSentryIssueSink` | Open, reopen, ignore or resolve a [mapped issue](https://docs.sentry.io/api/events/update-an-issue/). Supply client, organization and a scoped resolveGroup function. Optional capture can submit a new event using the supplied event ID and fingerprint. Record the resulting group mapping separately. |
| elasticsearch | `createElasticsearchIncidentSink` | Store a redacted document for each transition in a normal index. Retries reuse the [document ID](https://www.elastic.co/docs/api/elasticsearch/operation/operation-index). Supply client and index. Set credential scheme to ApiKey for encoded keys or Bearer for tokens. |
| grafana | `createGrafanaIncidentSink` | Write [annotations](https://grafana.com/docs/grafana/latest/developer-resources/api-reference/http-api/annotations/) for declaration, escalation, acknowledgement and resolution through a configured client. |
| the-hive | `createTheHiveIncidentSink` | Create one [alert](https://docs.strangebee.com/thehive/user-guides/organization/configure-organization/manage-functions/functions-objects/) on declaration. Supply a client and source. No responder runs automatically. |
| jira | `createJiraIssueSink` | File a ticket on `issue.opened` or `fix.requested` using the configured client, projectId and issueTypeId. |
| linear | `createLinearIssueSink` | File a ticket on `issue.opened` or `fix.requested` using a [GraphQL](https://linear.app/developers/graphql) OAuth client and teamId. |

Register a tracker on a single event if one ticket per problem is required. Registering both issue opening and repair request deliberately produces two independent tasks. Tracker creation never approves or deploys a repair.

## Reconcile a failed delivery

PagerDuty and SIGNL4 set `paging: true`. With a Pikku core supporting this flag, an acknowledged or superseded page is skipped at dispatch, including on reviewed replay. Map both declaration and escalation for PagerDuty to receive the new severity. SIGNL4 supports declaration, acknowledgement and resolution only. Case and event sinks retain their ordinary lifecycle semantics.

The [PagerDuty Events API](https://docs.pagerduty.com/developer/events-api-v2-overview) documents HTTP 429 as retryable. The adapter reports a confirmed refusal to Pikku and waits at least two minutes, extending that delay for a longer Retry-After header. HTTP 400 is a permanent refusal. The adapter keeps timeouts, 5xx responses and malformed success receipts in the uncertain category because a second trigger can reopen a resolved page. Use a core version with `IncidentRejection` support.

Each successful write returns a provider reference. A provider receipt means the provider accepted the request. Human acknowledgement is a separate action. Elasticsearch uses a distinct document ID per delivery. Use a stable concrete index for replay. For all other sinks an uncertain send stops automatic retries. PagerDuty uses the same incident key for all transitions. [PagerDuty deduplicates alerts while the incident remains unresolved](https://docs.pagerduty.com/incident-management/incidents/alerts). Retrying a trigger after an operator resolves the provider incident can page the team again. Check the destination using its reference or correlation ID. Only replay after confirming the original operation did not succeed. Keep the reviewer identity and reason with the replay command.

Use a separate test account for vendor acceptance. Check permissions, instance-specific workflow states and an actual receipt before enabling a live route. No vendor account is needed for the local suite.

## Verify the contract locally

Build the nine packages first. Run `bun run test:incidents` to exercise their compiled entry points with intercepted requests. Run `node scripts/check-incident-sinks.mjs /path/to/built/pikku` to check every public factory against the core declaration and replay a two-destination incident across a manager restart. The explicit checkout path lets this run before the first core release containing incidents.
