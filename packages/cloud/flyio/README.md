# @pikku/addon-flyio

Fly.io integration for Pikku.

## Use it

```bash
bun add @pikku/addon-flyio
```

```ts
import { wireAddon } from '#pikku/addon'

wireAddon({ name: 'flyio', package: '@pikku/addon-flyio' })
```

## Secrets

- `FLYIO_CREDENTIALS` — Fly.io integration for Pikku.

## Variables

- `FLYIO_BASE_URL` — The base URL for the Fly.io API.

## Functions

<details>
<summary>All 72 functions</summary>

- `appCertificatesAcmeCreate`
- `appCertificatesAcmeDelete`
- `appCertificatesCheck`
- `appCertificatesCustomCreate`
- `appCertificatesCustomDelete`
- `appCertificatesDelete`
- `appCertificatesList`
- `appCertificatesShow`
- `appCreateDeployToken`
- `appIPAssignmentsCreate`
- `appIPAssignmentsDelete`
- `appIPAssignmentsList`
- `appsCreate` — Create an app with the specified details in the request body.
- `appsDelete` — Delete an app by its name.
- `appsList` — List all apps with the ability to filter by organization slug.
- `appsShow` — Retrieve details about a specific app by its name.
- `createVolumeSnapshot` — Create a snapshot for a specific volume within an app.
- `currentTokenShow` — Get information about the current macaroon token(s), including organizations, apps, and whether each token is from a user or machine.
- `machinesCordon` — “Cordoning” a Machine refers to disabling its services, so the Fly Proxy won’t route requests to it. In flyctl this is used by blue/green deployments; one set of Machines is started up with services disabled, and when they are all healthy, the services are enabled on the new Machines and disabled on the old ones.
- `machinesCreateLease` — Create a lease for a specific Machine within an app using the details provided in the request body. Machine leases can be used to obtain an exclusive lock on modifying a Machine.
- `machinesCreate` — Create a Machine within a specific app using the details provided in the request body. **Important**: This request can fail, and you’re responsible for handling that failure. If you ask for a large Machine, or a Machine in a region we happen to be at capacity for, you might need to retry the request, or to fall back to another region. If you’re working directly with the Machines API, you’re taking some responsibility for your own orchestration!
- `machinesDeleteMetadata` — Delete metadata for a specific Machine within an app by providing a metadata key.
- `machinesDelete` — Delete a specific Machine within an app by Machine ID, with an optional force parameter to force kill the Machine if it's running.
- `machinesExec` — Execute a command on a specific Machine and return the raw command output bytes.
- `machinesGetMemory` — Get current memory limit and available capacity for a machine.
- `machinesGetMetadataKey` — Get the value of a specific metadata key.
- `machinesListEvents` — List all events associated with a specific Machine within an app.
- `machinesListProcesses` — List all processes running on a specific Machine within an app, with optional sorting parameters.
- `machinesListVersions` — List all versions of the configuration for a specific Machine within an app.
- `machinesList` — List all Machines associated with a specific app, with optional filters for including deleted Machines and filtering by region.
- `machinesOrgList` — List all Machines associated with a specific organization. Machines are sorted by their `updated_at` timestamps, oldest to newest. This API call represents "a point in time". Recent machine changes, including creations and destructions, may take time to propagate. When polling with `updated_after`, offset your timestamps to catch late-arriving events.
- `machinesReclaimMemory` — Trigger the balloon device to reclaim memory from a machine.
- `machinesReleaseLease` — Release the lease of a specific Machine within an app. Machine leases can be used to obtain an exclusive lock on modifying a Machine.
- `machinesRestart` — Restart a specific Machine within an app, with an optional timeout parameter.
- `machinesSetMemoryLimit` — Set the memory limit for a machine using the balloon device.
- `machinesShowLease` — Retrieve the current lease of a specific Machine within an app. Machine leases can be used to obtain an exclusive lock on modifying a Machine.
- `machinesShowMetadata` — Retrieve metadata for a specific Machine within an app.
- `machinesShow` — Get details of a specific Machine within an app by the Machine ID.
- `machinesSignal` — Send a signal to a specific Machine within an app using the details provided in the request body.
- `machinesStart` — Start a specific Machine within an app.
- `machinesStop` — Stop a specific Machine within an app, with an optional request body to specify signal and timeout.
- `machinesSuspend` — Suspend a specific Machine within an app. The next start operation will attempt (but is not guaranteed) to resume the Machine from a snapshot taken at suspension time, rather than performing a cold boot.
- `machinesUncordon` — “Cordoning” a Machine refers to disabling its services, so the Fly Proxy won’t route requests to it. In flyctl this is used by blue/green deployments; one set of Machines is started up with services disabled, and when they are all healthy, the services are enabled on the new Machines and disabled on the old ones.
- `machinesUpdateMetadata` — Update multiple metadata keys at once. Null values and empty strings remove keys. + If `machine_version` is provided and no longer matches the current machine version, returns 412 Precondition Failed.
- `machinesUpdate` — Update a Machine's configuration using the details provided in the request body.
- `machinesUpsertMetadata` — Update metadata for a specific machine within an app by providing a metadata key.
- `machinesWait` — Wait for a Machine to reach a specific state. Specify the desired state with the state parameter. See the [Machine states table](https://fly.io/docs/machines/working-with-machines/#machine-states) for a list of possible states. The default for this parameter is `started`. This request will block for up to 60 seconds. Set a shorter timeout with the timeout parameter.
- `platformPlacementsPost` — Simulates placing the specified number of machines into regions, depending on available capacity and limits.
- `platformRegionsGet` — List all regions on the platform with their current Machine capacity.
- `secretCreate`
- `secretDelete`
- `secretGet`
- `secretkeyDecrypt`
- `secretkeyDelete`
- `secretkeyEncrypt`
- `secretkeyGenerate`
- `secretkeyGet`
- `secretkeySet`
- `secretkeySign`
- `secretkeyVerify`
- `secretkeysList`
- `secretsList`
- `secretsUpdate`
- `tokensRequestKms` — This site hosts documentation generated from the Fly.io Machines API OpenAPI specification. Visit our complete [Machines API docs](https://fly.io/docs/machines/api/apps-resource/) for details about using the Apps resource.
- `tokensRequestOIDC` — Request an Open ID Connect token for your machine. Customize the audience claim with the `aud` parameter. This returns a JWT token. Learn more about [using OpenID Connect](/docs/reference/openid-connect/) on Fly.io.
- `volumeDelete` — Delete a specific volume within an app by volume ID.
- `volumesCreate` — Create a volume for a specific app using the details provided in the request body.
- `volumesExtend` — Extend a volume's size within an app using the details provided in the request body.
- `volumesGetById` — Retrieve details about a specific volume by its ID within an app.
- `volumesListSnapshots` — List all snapshots for a specific volume within an app.
- `volumesList` — List all volumes associated with a specific app.
- `volumesUpdate` — Update a volume's configuration using the details provided in the request body.

</details>
