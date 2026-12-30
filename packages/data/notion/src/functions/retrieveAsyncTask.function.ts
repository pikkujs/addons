// Async tasks — Async task endpoints

import { z } from 'zod'
import { pikkuSessionlessFunc } from '#pikku/addon/function'
import { BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError } from '@pikku/core/errors'

export const RetrieveAsyncTaskInput = z.object({
  task_id: z.string().min(1).describe("The ID of the async task to retrieve."),
  "Notion-Version": z.literal("2026-03-11").describe("The [API version](/reference/versioning) to use for this request. The latest version is `2026-03-11`."),
})

export const RetrieveAsyncTaskOutput = z.union([z.object({
  object: z.literal("async_task"),
  id: z.string().min(1),
  status_url: z.string().min(1),
  created_time: z.string().datetime(),
  operation: z.object({
    surface: z.enum(["rest", "mcp"]),
    name: z.string().min(1),
  }),
  status: z.enum(["queued", "running", "retrying"]),
  poll_after_seconds: z.number().int().min(0),
}), z.object({
  object: z.literal("async_task"),
  id: z.string().min(1),
  status_url: z.string().min(1),
  created_time: z.string().datetime(),
  operation: z.object({
    surface: z.enum(["rest", "mcp"]),
    name: z.string().min(1),
  }),
  status: z.literal("succeeded"),
  result: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.array(z.json().nullable()), z.record(z.string(), z.json().nullable())]).nullable().nullable()),
}), z.object({
  object: z.literal("async_task"),
  id: z.string().min(1),
  status_url: z.string().min(1),
  created_time: z.string().datetime(),
  operation: z.object({
    surface: z.enum(["rest", "mcp"]),
    name: z.string().min(1),
  }),
  status: z.literal("failed"),
  error: z.union([z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("invalid_json"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("invalid_request_url"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("invalid_request"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("missing_version"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("invalid_beta"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("validation_error"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(401),
    code: z.literal("unauthorized"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(403),
    code: z.literal("restricted_resource"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(404),
    code: z.literal("object_not_found"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(404),
    code: z.literal("directory_not_found"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(429),
    code: z.literal("rate_limited"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(529),
    code: z.literal("service_overload"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(500),
    code: z.literal("internal_server_error"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(503),
    code: z.literal("service_unavailable"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(504),
    code: z.literal("gateway_timeout"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(409),
    code: z.literal("conflict_error"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(409),
    code: z.literal("idempotency_key_reused"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(406),
    code: z.literal("row_limit_exceeded"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(403),
    code: z.literal("status_change_not_allowed"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(409),
    code: z.literal("agent_deleted"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(400),
    code: z.literal("invalid_credit_limit"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(403),
    code: z.literal("workspace_credits_exhausted"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  }), z.object({
    object: z.literal("error"),
    status: z.literal(403),
    code: z.literal("agent_credit_limit_reached"),
    message: z.string().min(1),
    additional_data: z.record(z.string(), z.union([z.string(), z.array(z.string())])).optional(),
  })]),
})])

export const retrieveAsyncTask = pikkuSessionlessFunc({
  description: "Retrieve an async task",
  input: RetrieveAsyncTaskInput,
  output: RetrieveAsyncTaskOutput,
  errors: [BadRequestError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, TooManyRequestsError, InternalServerError],
  func: async ({ notion }, data) => {
    return notion.call("GET", "/v1/async_tasks/{task_id}", data) as any
  },
})
