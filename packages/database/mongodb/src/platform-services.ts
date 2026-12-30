/**
 * @module @pikku/addon-mongodb/platform-services
 *
 * A host platform services module: name it with
 * `--platform-services @pikku/addon-mongodb/platform-services` and Pikku keeps
 * its agent runs, sessions and workflow runs in MongoDB. Without `MONGODB_URL`
 * in the environment it returns nothing, so the same build keeps the storage it
 * has.
 */
import { pikkuPlatformServices, pikkuServerLifecycle } from '@pikku/core/lifecycle'
import { ConsoleLogger } from '@pikku/core/services'
import type { CoreSingletonServices } from '@pikku/core/types'
import {
  MongoDBAgentRunService,
  MongoDBAgentStorageService,
  MongoDBSessionStore,
  MongoDBWorkflowRunService,
  MongoDBWorkflowService,
  PikkuMongoDB,
} from './services/index.js'

type MongoDBHostServices = CoreSingletonServices & {
  pikkuMongoDB?: PikkuMongoDB
}

export const createPlatformServices =
  pikkuPlatformServices<MongoDBHostServices>(
    async (env, services, { requiredServices }) => {
      if (!env.MONGODB_URL) return {}
      if (!env.MONGODB_DATABASE) {
        throw new Error('MONGODB_URL is set without MONGODB_DATABASE')
      }
      const logger = services.logger ?? new ConsoleLogger()
      const pikkuMongoDB = new PikkuMongoDB(
        logger,
        env.MONGODB_URL,
        env.MONGODB_DATABASE
      )
      try {
        await pikkuMongoDB.init()
        const { db } = pikkuMongoDB
        const agentStorage = new MongoDBAgentStorageService(db)
        await agentStorage.init()
        const sessionStore = new MongoDBSessionStore(db)
        await sessionStore.init()
        const hosted = {
          pikkuMongoDB,
          agentStorage,
          agentRunState: agentStorage,
          agentRunService: new MongoDBAgentRunService(db),
          sessionStore,
        }
        // Runs are locked on a lease, and MongoDB has no lease service here. An
        // in-memory one would let two processes run the same step.
        const { leaseService } = services
        if (!leaseService) {
          if (requiredServices.includes('workflowService')) {
            logger.warn(
              'Workflow runs are not kept in MongoDB: that needs a leaseService from an earlier platform services module.'
            )
          }
          return hosted
        }
        const workflowService = new MongoDBWorkflowService(db, { leaseService })
        await workflowService.init()
        return {
          ...hosted,
          workflowService,
          workflowRunService: new MongoDBWorkflowRunService(db),
        }
      } catch (error) {
        await pikkuMongoDB.close()
        throw error
      }
    }
  )

/** Closes the connection after the app's own services have stopped. */
export const serverLifecycle = pikkuServerLifecycle<MongoDBHostServices>({
  afterStop: async ({ pikkuMongoDB }) => {
    await pikkuMongoDB?.close()
  },
})
