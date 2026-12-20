import { API_ROUTES } from '~/constants/apiRoutes'
import type { EntityId } from '~/types/api'
import { toApiError } from '~/utils/apiError'

interface InvoiceTarget {
  id: EntityId
  orderNumber: string
}

/** Downloads an order's PDF invoice, tracking which order is in flight and reporting failures. */
export function useInvoiceDownload() {
  const api = useApi()
  const toast = useToast()
  const downloadingOrderId = ref<EntityId | null>(null)

  async function downloadInvoice(order: InvoiceTarget) {
    if (downloadingOrderId.value) return
    downloadingOrderId.value = order.id
    try {
      await api.download(API_ROUTES.orderInvoice(order.id), `invoice-${order.orderNumber}.pdf`)
    }
    catch (error) {
      toast.add({ title: translate('orders.invoiceFailed'), description: toApiError(error).message, color: 'error' })
    }
    finally {
      downloadingOrderId.value = null
    }
  }

  return { downloadingOrderId, downloadInvoice }
}
