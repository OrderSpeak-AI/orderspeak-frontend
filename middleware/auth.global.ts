import { useSessionStore } from '~/stores/session'

/**
 * UX-only route guard: keeps signed-out users on the login page.
 * FastAPI still authorises every request with the Supabase access token.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  const { $auth } = useNuxtApp()
  await $auth.ready

  const sessionStore = useSessionStore()
  if (to.meta.isPublic) {
    if (sessionStore.isAuthenticated && to.path === '/login') return navigateTo(getSafeRedirect(to.query.redirect))
    return
  }
  if (!sessionStore.isAuthenticated) {
    return navigateTo({ path: '/login', query: to.fullPath === '/' ? undefined : { redirect: to.fullPath } })
  }
})
