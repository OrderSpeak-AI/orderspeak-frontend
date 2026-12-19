export type SignOutReason = 'manual' | 'expired' | 'no_access'

export interface AuthService {
  /** Resolves once the stored session (if any) has been restored and its profile loaded. */
  ready: Promise<void>
  /** Signs in and loads the staff profile; throws an Error with a user-facing message on failure. */
  signIn: (email: string, password: string) => Promise<void>
  signOut: (reason?: SignOutReason) => Promise<void>
}
