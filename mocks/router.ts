import type { ApiRequestOptions, HttpMethod } from '~/types/api'
import { ApiError } from '~/utils/apiError'

export interface MockRequestContext {
  params: Record<string, string>
  query: NonNullable<ApiRequestOptions['query']>
  body: ApiRequestOptions['body']
}

export type MockHandler = (context: MockRequestContext) => unknown

export interface MockRoute {
  method: HttpMethod
  /** Express-style pattern, e.g. "/orders/:id" */
  path: string
  handler: MockHandler
}

const MIN_LATENCY_MS = 250
const MAX_LATENCY_MS = 650

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternSegments = pattern.split('/').filter(Boolean)
  const pathSegments = path.split('?')[0]!.split('/').filter(Boolean)
  if (patternSegments.length !== pathSegments.length) return null

  const params: Record<string, string> = {}
  for (const [index, segment] of patternSegments.entries()) {
    const pathSegment = pathSegments[index]!
    if (segment.startsWith(':')) {
      params[segment.slice(1)] = decodeURIComponent(pathSegment)
      continue
    }
    if (segment !== pathSegment) return null
  }
  return params
}

function simulateLatency(): Promise<void> {
  const delay = MIN_LATENCY_MS + Math.random() * (MAX_LATENCY_MS - MIN_LATENCY_MS)
  return new Promise(resolve => setTimeout(resolve, delay))
}

export function createMockRouter(routes: MockRoute[]) {
  return async function handleMockRequest(
    method: HttpMethod,
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<unknown> {
    await simulateLatency()

    for (const route of routes) {
      if (route.method !== method) continue
      const params = matchPath(route.path, path)
      if (!params) continue
      // structuredClone keeps callers from mutating the mock database by reference
      const result = await route.handler({ params, query: options.query ?? {}, body: options.body })
      return structuredClone(result)
    }

    throw new ApiError(`Mock endpoint not implemented: ${method} ${path}`, 404, 'mock_not_found')
  }
}

export function notFound(entity: string): never {
  throw new ApiError(`${entity} not found.`, 404, 'not_found')
}
