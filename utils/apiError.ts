interface FastApiValidationIssue {
  msg: string
  loc?: Array<string | number>
}

interface FastApiErrorBody {
  detail?: string | FastApiValidationIssue[]
  code?: string
}

/** Normalized error thrown by the API layer, regardless of mock or live mode. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string | null

  constructor(message: string, status: number, code: string | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }

  get isUnauthorized(): boolean {
    return this.status === 401
  }

  get isForbidden(): boolean {
    return this.status === 403
  }

  get isConflict(): boolean {
    return this.status === 409
  }
}

/** Translation keys for errors the backend did not describe itself. */
const DEFAULT_MESSAGE_KEYS: Record<number, string> = {
  0: 'errors.network',
  401: 'errors.unauthorized',
  403: 'errors.forbidden',
  404: 'errors.notFound',
  409: 'errors.conflict',
  422: 'errors.invalid',
  500: 'errors.server',
}

function extractDetailMessage(body: FastApiErrorBody | undefined): string | null {
  const detail = body?.detail
  if (!detail) return null
  if (typeof detail === 'string') return detail
  return detail.map(issue => issue.msg).join(', ') || null
}

function getDefaultMessage(status: number): string {
  return translate(DEFAULT_MESSAGE_KEYS[status] ?? DEFAULT_MESSAGE_KEYS[500]!)
}

interface FetchErrorLike {
  statusCode?: number
  data?: FastApiErrorBody
}

/** Duck-typed so we don't depend on ofetch's FetchError class identity. */
function isFetchError(error: unknown): error is FetchErrorLike {
  return typeof error === 'object' && error !== null && 'statusCode' in error
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (isFetchError(error)) {
    const status = error.statusCode ?? 0
    const body = error.data
    const message = extractDetailMessage(body) ?? getDefaultMessage(status)
    return new ApiError(message, status, body?.code ?? null)
  }

  return new ApiError(getDefaultMessage(0), 0)
}
