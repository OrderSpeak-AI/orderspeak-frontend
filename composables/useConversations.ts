import { API_ROUTES } from '~/constants/apiRoutes'
import type { Conversation } from '~/types/inbox'

/** Single cached conversation list shared by the navigation badge, dashboard queue and Inbox. */
export function useConversations() {
  const api = useApi()
  // Several components (top bar, tab bar, page) share this key; reuse an in-flight request.
  return useAsyncData('inbox:conversations', () => api.get<Conversation[]>(API_ROUTES.conversations), {
    dedupe: 'defer',
  })
}
