import { defineStore } from 'pinia'
import { ROLE_PERMISSIONS, type Permission } from '~/constants/roles'
import type { SessionUser } from '~/types/user'

/**
 * Holds only the signed-in user and access token. Server data stays in useAsyncData caches.
 * Populated by plugins/auth.client.ts (Supabase in live mode, demo accounts in mock mode).
 */
export const useSessionStore = defineStore('session', () => {
  const user = ref<SessionUser | null>(null)
  const accessToken = ref<string | null>(null)
  /** Last sign-in or session problem, shown on the login page. */
  const authNotice = ref<string | null>(null)

  const isAuthenticated = computed(() => user.value !== null)

  const permissions = computed<readonly Permission[]>(() =>
    user.value ? ROLE_PERMISSIONS[user.value.role] : [],
  )

  function setSession(sessionUser: SessionUser, token: string | null) {
    user.value = sessionUser
    accessToken.value = token
  }

  function setAccessToken(token: string | null) {
    accessToken.value = token
  }

  function clearSession() {
    user.value = null
    accessToken.value = null
  }

  function setAuthNotice(message: string | null) {
    authNotice.value = message
  }

  return {
    user,
    accessToken,
    authNotice,
    isAuthenticated,
    permissions,
    setSession,
    setAccessToken,
    clearSession,
    setAuthNotice,
  }
})
