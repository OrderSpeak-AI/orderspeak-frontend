import { API_ROUTES } from '~/constants/apiRoutes'
import type { EntityId } from '~/types/api'
import type { Customer } from '~/types/customer'

/** One retailer plus their latest conversation, taken from the shared inbox list. */
export function useCustomerDetail(customerId: Ref<EntityId>) {
  const api = useApi()

  const customerQuery = useAsyncData(
    'customers:detail',
    () => api.get<Customer>(API_ROUTES.customer(customerId.value)),
    { watch: [customerId] },
  )

  const { data: conversations } = useConversations()
  const conversation = computed(() =>
    (conversations.value ?? [])
      .filter(item => item.customerId === customerId.value)
      .sort((first, second) => second.lastMessageAt.localeCompare(first.lastMessageAt))[0] ?? null,
  )

  return { ...customerQuery, conversation }
}
