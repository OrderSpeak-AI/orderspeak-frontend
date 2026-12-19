import { API_ROUTES } from '~/constants/apiRoutes'
import { useSessionStore } from '~/stores/session'

/**
 * Configured $fetch instance for the FastAPI backend.
 * Handles base URL, bearer token and unauthorized responses in one place.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  const sessionStore = useSessionStore()
  let isHandlingUnauthorized = false

  const api = $fetch.create({
    baseURL: config.public.apiBaseUrl,
    onRequest({ options }) {
      if (!sessionStore.accessToken) return
      options.headers.set('Authorization', `Bearer ${sessionStore.accessToken}`)
    },
    async onResponseError({ request, response }) {
      if (response.status !== 401 || !sessionStore.isAuthenticated) return
      // The profile request reports its own failures during sign-in.
      if (String(request).endsWith(API_ROUTES.me)) return
      // Several polling requests can fail at once; sign out only once.
      if (isHandlingUnauthorized) return
      isHandlingUnauthorized = true
      try {
        await nuxtApp.callHook('auth:unauthorized')
      }
      finally {
        isHandlingUnauthorized = false
      }
    },
  })

  return { provide: { api } }
})
