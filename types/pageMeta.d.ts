declare module '#app' {
  interface PageMeta {
    /** Reachable without signing in (e.g. the login page). */
    isPublic?: boolean
  }

  interface RuntimeNuxtHooks {
    /** Fired by the API plugin when FastAPI rejects the access token. */
    'auth:unauthorized': () => void | Promise<void>
  }
}

export {}
