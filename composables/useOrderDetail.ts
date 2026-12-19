import { API_ROUTES } from '~/constants/apiRoutes'
import type { EntityId } from '~/types/api'
import type { Customer } from '~/types/customer'
import type { Order } from '~/types/order'
import { toApiError } from '~/utils/apiError'

type OrderAction = 'fulfil' | 'cancel'

/** One order with its retailer, plus the state-changing actions FastAPI exposes for it. */
export function useOrderDetail(orderId: Ref<EntityId>) {
  const api = useApi()

  const orderQuery = useAsyncData(
    'orders:detail',
    () => api.get<Order>(API_ROUTES.order(orderId.value)),
    { watch: [orderId] },
  )

  // Retailer details are secondary: a failure here must not hide the order.
  const customerQuery = useAsyncData(
    'orders:detail-customer',
    async () => {
      const customerId = orderQuery.data.value?.customerId
      if (!customerId) return null
      try {
        return await api.get<Customer>(API_ROUTES.customer(customerId))
      }
      catch {
        return null
      }
    },
    { watch: [() => orderQuery.data.value?.customerId] },
  )

  const pendingAction = ref<OrderAction | null>(null)
  const isDownloadingInvoice = ref(false)

  async function runAction(action: OrderAction) {
    const path = action === 'fulfil' ? API_ROUTES.orderFulfil(orderId.value) : API_ROUTES.orderCancel(orderId.value)
    pendingAction.value = action
    try {
      orderQuery.data.value = await api.post<Order>(path)
    }
    catch (error) {
      // A 409 means the order changed elsewhere; reload so the screen shows its real state.
      if (toApiError(error).isConflict) await orderQuery.refresh()
      throw error
    }
    finally {
      pendingAction.value = null
    }
  }

  async function downloadInvoice() {
    const order = orderQuery.data.value
    if (!order) return
    isDownloadingInvoice.value = true
    try {
      await api.download(API_ROUTES.orderInvoice(order.id), `invoice-${order.orderNumber}.pdf`)
    }
    finally {
      isDownloadingInvoice.value = false
    }
  }

  return {
    order: orderQuery.data,
    customer: customerQuery.data,
    status: orderQuery.status,
    error: orderQuery.error,
    refresh: orderQuery.refresh,
    pendingAction,
    isDownloadingInvoice,
    fulfil: () => runAction('fulfil'),
    cancel: () => runAction('cancel'),
    downloadInvoice,
  }
}
