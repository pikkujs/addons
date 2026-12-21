import { defineTables } from '#pikku/addon/db'

const key = { type: 'key', required: true } as const
const optionalKey = { type: 'key' } as const
const text = { type: 'text', required: true } as const
const optionalText = { type: 'text' } as const
const integer = { type: 'integer', required: true } as const
const count = { type: 'bigint', required: true } as const
const optionalCount = { type: 'bigint' } as const
const tenantId = { ...key, references: 'aiTenant.id' } as const
const primaryKey = ['tenantId', 'id'] as const

/** The local host owns migrations. All times are Unix milliseconds, amounts are USD micros. */
export const tables = defineTables({
  aiTenant: {
    columns: {
      id: { type: 'key', primaryKey: true },
      installationId: key,
      writerId: key,
      schemaVersion: integer,
      state: key,
      revision: count,
      position: count,
      activePriceVersion: optionalKey,
      createdAt: count,
    },
  },
  aiSubject: { columns: { tenantId, id: key, createdAt: count }, primaryKey },
  aiKey: {
    unique: [['tenantId', 'externalId']],
    columns: {
      issuerId: optionalKey,
      externalId: key,
      tenantId,
      id: key,
      subjectId: key,
      revision: integer,
      leaseId: key,
      grants: text,
      state: key,
      expiresAt: optionalCount,
      createdAt: count,
    },
    primaryKey,
    indexes: [{ columns: ['tenantId', 'subjectId'] }],
  },
  // The verifier belongs only to a high entropy virtual key. No provider credential is stored here.
  aiLease: {
    columns: {
      tenantId,
      id: key,
      keyId: key,
      subjectId: key,
      issuedAt: count,
      revokedAt: optionalCount,
      verifier: { ...key, security: 'secret', unique: true, form: 'hashed' },
    },
    primaryKey,
    indexes: [{ columns: ['tenantId', 'keyId'] }],
  },
  aiMember: {
    columns: { tenantId, keyId: key, subjectId: key },
    primaryKey: ['tenantId', 'keyId', 'subjectId'],
    indexes: [{ columns: ['tenantId', 'subjectId', 'keyId'] }],
  },
  aiPrice: {
    columns: {
      tenantId,
      id: key,
      snapshot: text,
      digest: key,
      createdAt: count,
    },
    primaryKey,
  },
  aiRoute: {
    columns: { tenantId, id: key, revision: integer, config: text },
    primaryKey,
  },
  // Retain every billing target a model name has selected, including after a remap.
  aiRouteTarget: {
    columns: { tenantId, model: key, targetId: key },
    primaryKey: ['tenantId', 'model', 'targetId'],
    indexes: [{ columns: ['tenantId', 'targetId'] }],
  },
  aiPolicy: {
    columns: {
      tenantId,
      id: key,
      subjectId: key,
      revision: integer,
      allowModels: optionalText,
    },
    primaryKey,
    indexes: [{ columns: ['tenantId', 'subjectId'] }],
  },
  aiBudget: {
    columns: {
      tenantId,
      id: key,
      policyId: optionalKey,
      revision: integer,
      rule: text,
      state: key,
    },
    primaryKey,
  },
  // Commands contain the redacted result. Identity and request digests survive retries.
  aiCommand: {
    columns: {
      tenantId,
      keyId: key,
      leaseId: key,
      actorId: key,
      operation: key,
      dedupe: key,
      digest: key,
      result: text,
      reason: optionalText,
      change: optionalText,
      revision: count,
      occurredAt: count,
    },
    primaryKey: ['tenantId', 'keyId', 'dedupe'],
    indexes: [{ columns: ['tenantId', 'revision'] }],
  },
  aiAttempt: {
    columns: {
      tenantId,
      id: key,
      keyId: key,
      subjectId: key,
      leaseId: key,
      keyRevision: integer,
      agentId: optionalKey,
      runId: optionalKey,
      requestId: key,
      dedupe: key,
      fingerprint: key,
      model: key,
      provider: key,
      upstreamModel: key,
      targetId: key,
      priceLock: text,
      routeRevision: integer,
      policyRevision: count,
      state: key,
      admittedAt: count,
      dispatchedAt: optionalCount,
      leaseUntil: count,
      fence: integer,
      revision: integer,
      inputBound: integer,
      maxOutputTokens: integer,
      ceilingMicros: count,
      heldMicros: count,
      settledMicros: optionalCount,
      terminalHash: optionalKey,
      evidence: optionalText,
      decision: optionalText,
      inputTokens: optionalCount,
      outputTokens: optionalCount,
      providerRequestId: optionalText,
    },
    primaryKey,
    unique: [['tenantId', 'keyId', 'dedupe']],
    indexes: [
      { columns: ['tenantId', 'admittedAt'] },
      { columns: ['tenantId', 'keyId', 'admittedAt'] },
      { columns: ['tenantId', 'model', 'admittedAt'] },
      { columns: ['tenantId', 'state', 'leaseUntil'] },
      { columns: ['tenantId', 'subjectId', 'admittedAt'] },
    ],
  },
  // Matched policy revisions remain immutable even when a budget is subsequently edited.
  aiAllocation: {
    columns: {
      tenantId,
      attemptId: key,
      budgetId: key,
      revision: integer,
      heldMicros: count,
    },
    primaryKey: ['tenantId', 'attemptId', 'budgetId'],
    indexes: [{ columns: ['tenantId', 'budgetId'] }],
  },
  aiEvidence: {
    columns: {
      tenantId,
      id: key,
      kind: key,
      attemptId: key,
      revision: integer,
      recordedAt: count,
    },
    primaryKey,
    indexes: [{ columns: ['tenantId', 'attemptId'] }],
  },
  aiEvent: {
    columns: {
      tenantId,
      id: key,
      position: count,
      attemptId: key,
      revision: integer,
      type: key,
      subjectId: key,
      keyId: key,
      model: key,
      provider: key,
      occurredAt: count,
      admittedAt: count,
      payload: text,
    },
    primaryKey,
    unique: [
      ['tenantId', 'position'],
      ['tenantId', 'attemptId', 'revision'],
    ],
    indexes: [
      { columns: ['tenantId', 'keyId', 'position'] },
      { columns: ['tenantId', 'admittedAt'] },
    ],
  },
  // Checkpoints carry no credentials. Keep a fixed upper bound through a multi-page read.
  aiCursor: {
    columns: {
      tenantId,
      id: key,
      binding: key,
      position: count,
      through: count,
      expiresAt: count,
    },
    primaryKey,
    indexes: [{ columns: ['tenantId', 'expiresAt'] }],
  },
  aiSubscription: {
    columns: {
      tenantId,
      id: key,
      revision: integer,
      destinationRef: key,
      events: text,
      state: key,
    },
    primaryKey,
  },
  // A durable handoff to Pikku's WebhookService, which owns delivery and attempt history.
  aiPublication: {
    columns: {
      id: key,
      failures: integer,
      tenantId,
      eventId: key,
      subscriptionId: key,
      subscriptionRevision: integer,
      destinationRef: key,
      deliveryId: optionalKey,
      jobId: optionalKey,
      state: key,
      availableAt: count,
      fence: integer,
    },
    primaryKey,
    unique: [['tenantId', 'eventId', 'subscriptionId']],
    indexes: [{ columns: ['tenantId', 'state', 'availableAt'] }],
  },
})

type Value<C> = C extends { type: 'bigint' | 'integer' } ? number : string
type Row<C> = {
  -readonly [K in keyof C]: C[K] extends
    { required: true } | { primaryKey: true }
    ? Value<C[K]>
    : Value<C[K]> | null
}
/** Infer the addon slice of a host connection from its declaration. */
export type GatewayTables = {
  -readonly [K in keyof typeof tables]: Row<(typeof tables)[K]['columns']>
}
