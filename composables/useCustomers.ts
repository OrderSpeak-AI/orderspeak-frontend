import { API_ROUTES } from '~/constants/apiRoutes'
import type { PaginatedResponse } from '~/types/api'
import type { Customer, CustomerListParams } from '~/types/customer'

/** Server-side searched, paginated retailer directory. */
export function useCustomers(params: Ref<CustomerListParams>) {
  const api = useApi()
  return useAsyncData(
    'customers:list',
    () => api.get<PaginatedResponse<Customer>>(API_ROUTES.customers, { ...params.value }),
    {
      // Compare by value: route objects are replaced during navigation even when the filters are unchanged.
      watch: [() => JSON.stringify(params.value)],
      dedupe: 'defer',
    },
  )
}
