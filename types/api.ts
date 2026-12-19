/**
 * Shared API types.
 * PROVISIONAL: shapes are assumptions until the FastAPI contract is shared.
 */

export type EntityId = string

/** ISO-8601 timestamp as returned by the backend */
export type IsoDateTime = string

export interface PaginatedResponse<TItem> {
  items: TItem[]
  total: number
  page: number
  pageSize: number
}

export interface PaginationParams {
  page?: number
  pageSize?: number
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type QueryValue = string | number | boolean | null | undefined

export type QueryParams = Record<string, QueryValue>

export interface ApiRequestOptions {
  query?: QueryParams
  body?: Record<string, unknown> | FormData
  responseType?: 'json' | 'blob'
}
