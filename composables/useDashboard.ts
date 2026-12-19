import { API_ROUTES } from '~/constants/apiRoutes'
import type { DashboardSummary } from '~/types/dashboard'

/** Dashboard data: one summary request plus the conversation list for the request queue. */
export function useDashboard() {
  const api = useApi()

  const summary = useAsyncData('dashboard:summary', () =>
    api.get<DashboardSummary>(API_ROUTES.dashboardSummary),
  )

  const conversations = useConversations()

  const isRefreshing = computed(() => summary.status.value === 'pending' || conversations.status.value === 'pending')

  async function refreshAll() {
    await Promise.all([summary.refresh(), conversations.refresh()])
  }

  return { summary, conversations, isRefreshing, refreshAll }
}
