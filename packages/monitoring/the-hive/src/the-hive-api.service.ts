import { BadRequestError, ConflictError, ForbiddenError, InternalServerError, MethodNotAllowedError, NotFoundError, TooManyRequestsError, UnauthorizedError, UnprocessableContentError } from '@pikku/core/errors'
import type { TypedVariablesService } from '#pikku/addon/variables/pikku-variables.gen.js'

const ROUTES: Record<string, { path: string[], query: string[], headers: string[], errors?: Record<number, string> }> = {
  'POST /v1/alert': { path: [], query: [], headers: [] },
  "POST /alert/count": {
    "path": [],
    "query": [],
    "headers": []
  },
  "GET /alert": {
    "path": [],
    "query": [
      "range",
      "sort"
    ],
    "headers": []
  },
  "POST /alert": {
    "path": [],
    "query": [],
    "headers": []
  },
  "GET /alert/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "PATCH /alert/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /alert/{id}/responder": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /alert/{id}/markAsRead": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /alert/{id}/markAsUnread": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /alert/{id}/merge/{caseId}": {
    "path": [
      "id",
      "caseId"
    ],
    "query": [],
    "headers": []
  },
  "POST /alert/{id}/createCase": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/count": {
    "path": [],
    "query": [],
    "headers": []
  },
  "GET /case": {
    "path": [],
    "query": [
      "range",
      "sort"
    ],
    "headers": []
  },
  "POST /case": {
    "path": [],
    "query": [],
    "headers": []
  },
  "GET /case/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "PATCH /case/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/{id}/responder": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /observable/count": {
    "path": [],
    "query": [],
    "headers": []
  },
  "POST /case/{caseId}/artifact": {
    "path": [
      "caseId"
    ],
    "query": [],
    "headers": []
  },
  "GET /case/artifact": {
    "path": [],
    "query": [
      "range",
      "sort"
    ],
    "headers": []
  },
  "GET /case/artifact/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "PATCH /case/artifact/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/artifact/_search": {
    "path": [],
    "query": [],
    "headers": []
  },
  "POST /case/artifact/{id}/analyzer": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/artifact/{id}/responder": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /task/count": {
    "path": [],
    "query": [],
    "headers": []
  },
  "POST /case/{caseId}/task": {
    "path": [
      "caseId"
    ],
    "query": [],
    "headers": []
  },
  "GET /case/task": {
    "path": [],
    "query": [
      "range",
      "sort"
    ],
    "headers": []
  },
  "GET /case/task/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "PATCH /case/task/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/task/_search": {
    "path": [],
    "query": [],
    "headers": []
  },
  "POST /case/task/{id}/responder": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/task/{taskId}/log": {
    "path": [
      "taskId"
    ],
    "query": [],
    "headers": []
  },
  "GET /case/task/log": {
    "path": [],
    "query": [
      "taskId",
      "range"
    ],
    "headers": []
  },
  "GET /case/task/log/{id}": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  },
  "POST /case/task/log/{id}/responder": {
    "path": [
      "id"
    ],
    "query": [],
    "headers": []
  }
}

export class TheHiveService {
  private baseUrl: string

  constructor(private creds: { token: string }, variables: TypedVariablesService) {
    this.baseUrl = variables.get('THE_HIVE_BASE_URL') as string
  }

  async call<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
    path: string,
    data?: Record<string, unknown>
  ): Promise<T> {
    const route = ROUTES[`${method} ${path}`]
    let endpoint = path
    let body: Record<string, unknown> | undefined
    const query: Record<string, string> = {}
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    }

    if (data && route) {
      // Interpolate path params
      for (const param of route.path) {
        if (data[param] !== undefined) {
          endpoint = endpoint.replace(`{${param}}`, String(data[param]))
        }
      }
      // Extract query params
      for (const param of route.query) {
        if (data[param] !== undefined) {
          query[param] = String(data[param])
        }
      }
      // Extract header params
      for (const param of route.headers) {
        if (data[param] !== undefined) {
          headers[param] = String(data[param])
        }
      }
      // Everything else goes into body
      const pathQueryHeaders = new Set([...route.path, ...route.query, ...route.headers])
      const remaining = Object.fromEntries(
        Object.entries(data).filter(([k]) => !pathQueryHeaders.has(k))
      )
      if (Object.keys(remaining).length > 0) {
        body = remaining
      }
    }

    const url = new URL(`${this.baseUrl}${endpoint}`)
    for (const [key, value] of Object.entries(query)) {
      url.searchParams.set(key, value)
    }

    headers.Authorization = `Bearer ${this.creds.token}`

    const response = await fetch(url.toString(), {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })

    if (!response.ok) {
      const errorText = await response.text()
      const errorMessage = route?.errors?.[response.status] ?? errorText
      switch (response.status) {
        case 400: throw new BadRequestError(errorMessage)
        case 401: throw new UnauthorizedError(errorMessage)
        case 403: throw new ForbiddenError(errorMessage)
        case 404: throw new NotFoundError(errorMessage)
        case 405: throw new MethodNotAllowedError(errorMessage)
        case 409: throw new ConflictError(errorMessage)
        case 422: throw new UnprocessableContentError(errorMessage)
        case 429: throw new TooManyRequestsError(errorMessage)
        case 500: throw new InternalServerError(errorMessage)
        default: throw new Error(`TheHive API error (${response.status}): ${errorText}`)
      }
    }

    const text = await response.text()
    if (!text) return {} as T
    return JSON.parse(text) as T
  }
}
