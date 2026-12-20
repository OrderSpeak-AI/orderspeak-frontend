import type { AuthChangeEvent, Session, SupabaseClient } from '@supabase/supabase-js'
import { API_ROUTES } from '~/constants/apiRoutes'
import { MOCK_USERS } from '~/mocks/fixtures/users'
import { useSessionStore } from '~/stores/session'
import type { AuthService, SignOutReason } from '~/types/auth'
import type { SessionUser } from '~/types/user'
import { toApiError } from '~/utils/apiError'

/** Translation keys; translated when the notice is set. */
const SIGN_OUT_NOTICE_KEYS: Record<SignOutReason, string | null> = {
  manual: null,
  expired: 'auth.notice.expired',
  no_access: 'auth.notice.noAccess',
}

function getSignOutNotice(reason: SignOutReason): string | null {
  const key = SIGN_OUT_NOTICE_KEYS[reason]
  return key ? translate(key) : null
}

const DEMO_USER_STORAGE_KEY = 'orderspeak:demo-user-id'

/**
 * Authentication for the whole app, exposed as `$auth`.
 * Live mode: Supabase Auth issues the session; FastAPI's GET /me returns the staff profile and role.
 * Mock mode: the demo staff accounts sign in locally so the UI works without credentials.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig()
  const sessionStore = useSessionStore()
  const api = useApi()

  const auth = config.public.apiMode === 'mock'
    ? createDemoAuth(sessionStore)
    : createSupabaseAuth({
        url: String(config.public.supabaseUrl ?? ''),
        anonKey: String(config.public.supabaseAnonKey ?? ''),
        sessionStore,
        fetchProfile: () => api.get<SessionUser>(API_ROUTES.me),
      })

  nuxtApp.hook('auth:unauthorized', () => auth.signOut('expired'))

  return { provide: { auth } }
})

type SessionStore = ReturnType<typeof useSessionStore>

async function goToLogin() {
  const route = useRouter().currentRoute.value
  if (route.meta.isPublic) return
  await navigateTo({ path: '/login', query: { redirect: route.fullPath } })
}

function createDemoAuth(sessionStore: SessionStore): AuthService {
  const savedUserId = localStorage.getItem(DEMO_USER_STORAGE_KEY)
  const savedUser = MOCK_USERS.find(user => user.id === savedUserId)
  if (savedUser) sessionStore.setSession(savedUser, null)

  // Keeps the demo role switcher's choice across reloads.
  watch(() => sessionStore.user?.id, (userId) => {
    if (userId) localStorage.setItem(DEMO_USER_STORAGE_KEY, userId)
    else localStorage.removeItem(DEMO_USER_STORAGE_KEY)
  })

  return {
    ready: Promise.resolve(),
    async signIn(email) {
      const user = MOCK_USERS.find(candidate => candidate.email.toLowerCase() === email.trim().toLowerCase())
      if (!user) throw new Error(translate('auth.useDemoAccount'))
      sessionStore.setAuthNotice(null)
      sessionStore.setSession(user, null)
    },
    async signOut(reason = 'manual') {
      sessionStore.clearSession()
      sessionStore.setAuthNotice(getSignOutNotice(reason))
      await goToLogin()
    },
  }
}

interface SupabaseAuthOptions {
  url: string
  anonKey: string
  sessionStore: SessionStore
  fetchProfile: () => Promise<SessionUser>
}

function toSignInMessage(error: { status?: number, message: string }): string {
  if (error.status === 400) return translate('auth.wrongCredentials')
  if (error.status === 429) return translate('auth.tooManyAttempts')
  if (!error.status) return translate('auth.serviceUnreachable')
  return error.message
}

function createSupabaseAuth({ url, anonKey, sessionStore, fetchProfile }: SupabaseAuthOptions): AuthService {
  if (!url || !anonKey) {
    sessionStore.setAuthNotice('Sign-in is not configured. Set NUXT_PUBLIC_SUPABASE_URL and NUXT_PUBLIC_SUPABASE_ANON_KEY.')
    return {
      ready: Promise.resolve(),
      signIn: () => Promise.reject(new Error(translate('auth.notConfigured'))),
      signOut: async () => {},
    }
  }

  let client: SupabaseClient | null = null
  /** Supabase user whose staff profile is loaded (or loading); avoids refetching on token refresh. */
  let profileUserId: string | null = null
  let profileRequest: Promise<void> | null = null

  async function getClient(): Promise<SupabaseClient> {
    if (client) return client
    // Loaded on demand so mock builds never ship the Supabase client.
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
    return client
  }

  async function signOut(reason: SignOutReason = 'manual') {
    profileUserId = null
    profileRequest = null
    sessionStore.clearSession()
    sessionStore.setAuthNotice(getSignOutNotice(reason))
    const supabase = await getClient()
    // Local scope: ends this browser's session even if the network call fails.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined)
    await goToLogin()
  }

  /** Loads the staff profile from FastAPI, which is the authority on role and access. */
  function loadProfile(session: Session): Promise<void> {
    sessionStore.setAccessToken(session.access_token)
    if (profileUserId === session.user.id && profileRequest) return profileRequest

    profileUserId = session.user.id
    profileRequest = fetchProfile()
      .then((profile) => {
        sessionStore.setSession(profile, session.access_token)
        sessionStore.setAuthNotice(null)
      })
      .catch(async (error: unknown) => {
        const apiError = toApiError(error)
        const reason: SignOutReason = apiError.isUnauthorized ? 'expired' : 'no_access'
        if (apiError.isUnauthorized || apiError.isForbidden || apiError.status === 404) {
          await signOut(reason)
          throw new Error(getSignOutNotice(reason) ?? apiError.message)
        }
        // Backend unreachable: keep the Supabase session so a retry can succeed.
        profileUserId = null
        profileRequest = null
        sessionStore.clearSession()
        const message = `Signed in, but your profile could not be loaded: ${apiError.message}`
        sessionStore.setAuthNotice(message)
        throw new Error(message)
      })
    return profileRequest
  }

  function handleAuthChange(event: AuthChangeEvent, session: Session | null) {
    if (event === 'SIGNED_OUT' || !session) {
      if (!sessionStore.isAuthenticated) return
      // Signed out elsewhere (another tab, revoked session).
      profileUserId = null
      profileRequest = null
      sessionStore.clearSession()
      void goToLogin()
      return
    }
    if (event === 'TOKEN_REFRESHED') {
      sessionStore.setAccessToken(session.access_token)
      return
    }
    void loadProfile(session).catch(() => undefined)
  }

  const ready = (async () => {
    const supabase = await getClient()
    const { data } = await supabase.auth.getSession()
    if (data.session) await loadProfile(data.session).catch(() => undefined)
    // Supabase advises against awaiting its own calls inside this callback; defer the work.
    supabase.auth.onAuthStateChange((event, session) => {
      setTimeout(() => handleAuthChange(event, session), 0)
    })
  })()

  return {
    ready,
    async signIn(email, password) {
      const supabase = await getClient()
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) throw new Error(toSignInMessage(error))
      await loadProfile(data.session)
    },
    signOut,
  }
}
