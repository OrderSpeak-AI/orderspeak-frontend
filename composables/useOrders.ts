import { API_ROUTES } from '~/constants/apiRoutes'
import type { PaginatedResponse } from '~/types/api'
import type { OrderListParams, OrderSummary } from '~/types/order'

/** Server-side filtered and paginated order list; refetches whenever the params change. */
export function useOrders(params: Ref<OrderListParams>, cacheKey = 'orders:list') {
  const api = useApi()
  return useAsyncData(
    cacheKey,
    () => api.get<PaginatedResponse<OrderSummary>>(API_ROUTES.orders, { ...params.value }),
    {
      // Compare by value: route objects are replaced during navigation even when the filters are unchanged.
      watch: [() => JSON.stringify(params.value)],
      dedupe: 'defer',
    },
  )
}
