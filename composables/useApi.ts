import type { ApiRequestOptions, HttpMethod, QueryParams } from '~/types/api'
import { toApiError } from '~/utils/apiError'

/**
 * Single entry point for backend calls. Feature composables use this and never call
 * $fetch directly, so switching NUXT_PUBLIC_API_MODE from "mock" to "live" needs no UI changes.
 */
export function useApi() {
  const { $api } = useNuxtApp()
  const config = useRuntimeConfig()
  const isMockMode = config.public.apiMode === 'mock'

  async function sendRequest<TResponse>(
    method: HttpMethod,
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<TResponse> {
    if (isMockMode) {
      // Lazy import keeps mock fixtures out of the live bundle's initial chunk.
      const { handleMockRequest } = await import('~/mocks/handlers')
      return await handleMockRequest(method, path, options) as TResponse
    }
    return await $api<TResponse>(path, {
      method,
      query: options.query,
      body: options.body,
      responseType: options.responseType,
    })
  }

  async function request<TResponse>(
    method: HttpMethod,
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<TResponse> {
    try {
      return await sendRequest<TResponse>(method, path, options)
    }
    catch (error) {
      throw toApiError(error)
    }
  }

  async function download(path: string, fileName: string): Promise<void> {
    const blob = await request<Blob>('GET', path, { responseType: 'blob' })
    triggerBrowserDownload(blob, fileName)
  }

  return {
    isMockMode,
    get: <TResponse>(path: string, query?: QueryParams) => request<TResponse>('GET', path, { query }),
    post: <TResponse>(path: string, body?: ApiRequestOptions['body']) => request<TResponse>('POST', path, { body }),
    patch: <TResponse>(path: string, body?: ApiRequestOptions['body']) => request<TResponse>('PATCH', path, { body }),
    remove: <TResponse>(path: string) => request<TResponse>('DELETE', path),
    download,
  }
}

function triggerBrowserDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = fileName
  anchor.click()
  URL.revokeObjectURL(objectUrl)
}
