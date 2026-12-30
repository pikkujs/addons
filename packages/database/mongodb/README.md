# @pikku/addon-mongodb

Two separate things. Use either one alone.

- [Keep Pikku's own data in MongoDB](#keep-pikkus-own-data-in-mongodb): agent
  runs, sessions, workflow runs, secrets
- [Query a MongoDB database](#query-a-mongodb-database) from your functions

## Keep Pikku's own data in MongoDB

Name the module where you start or deploy the app. You do not need to wire the
add-on, and the app needs no code.

```bash
MONGODB_URL=mongodb://localhost:27017 MONGODB_DATABASE=my-app \
  pikku dev --platform-services @pikku/addon-mongodb/platform-services
```

The app then has `agentStorage`, `agentRunState`, `agentRunService` and
`sessionStore` on MongoDB. Without `MONGODB_URL` it keeps the storage it has.

**Workflow runs** also need a `leaseService`, which stops two processes from
running the same step. This package has none, so an earlier platform services
module has to return one, such as `RedisLeaseService` from `@pikku/redis`.
Without it, workflow runs stay where they were and the log says so.

### From your own platform services module

`@pikku/addon-mongodb/services` has every service as a class, including the ones
the module does not set up: `MongoDBSecretService`, `MongoDBChannelStore`,
`MongoDBEventHubStore` and `MongoDBDeploymentService`.

```typescript
import { PikkuMongoDB, MongoDBWorkflowService } from '@pikku/addon-mongodb/services'
import { RedisLeaseService } from '@pikku/redis'

const mongo = new PikkuMongoDB(logger, 'mongodb://localhost:27017', 'my-app')
await mongo.init()

const leaseService = new RedisLeaseService('redis://localhost:6379')
const workflowService = new MongoDBWorkflowService(mongo.db, { leaseService })
await workflowService.init()
```

Await `init()` on every service that has one: it creates the collections and
indexes. `PikkuMongoDB` also takes an existing `MongoClient`, and then leaves
closing it to you.

### Moving from `@pikku/mongodb`

Import the same classes from `@pikku/addon-mongodb/services`. The collections are
the same, so the data stays where it is.

## Query a MongoDB database

```typescript
wireAddon({ name: 'mongodb', package: '@pikku/addon-mongodb' })
```

- `mongoFind` — query documents
- `mongoInsertOne` / `mongoInsertMany` — insert documents
- `mongoUpdateOne` / `mongoUpdateMany` — update documents
- `mongoFindOneAndUpdate` — find and update a document atomically
- `mongoDeleteOne` / `mongoDeleteMany` — delete documents
- `mongoAggregate` — run aggregation pipelines
- `mongoCount` — count documents
- `mongoListCollections` — list collections

### Secrets

`MONGODB_CREDENTIALS` — fields: connectionString, database, caCertificate, clientCertificate, clientPrivateKey
