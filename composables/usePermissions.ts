import type { Permission } from '~/constants/roles'
import { useSessionStore } from '~/stores/session'

/** UX-only guard for hiding/disabling actions. FastAPI enforces the real permissions. */
export function usePermissions() {
  const sessionStore = useSessionStore()

  function can(permission: Permission): boolean {
    return sessionStore.permissions.includes(permission)
  }

  return { can }
}
