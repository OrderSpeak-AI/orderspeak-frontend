/**
 * Mock-only stand-ins for the backend's order state changes.
 * Eligibility and stock release are decided by FastAPI in production.
 */
import { CANCELLABLE_STATUSES, FULFILLABLE_STATUSES, ORDER_STATUSES } from '~/constants/orderStatus'
import type { Order } from '~/types/order'
import { ApiError } from '~/utils/apiError'
import { mockDb } from './db'
import { LOW_STOCK_THRESHOLD_UNITS } from './fixtures/products'
import { buildInvoicePdf } from './invoicePdf'

function findOrder(orderId: string): Order {
  const order = mockDb.orders.find(item => item.id === orderId)
  if (!order) throw new ApiError('Order not found.', 404, 'not_found')
  return order
}

function syncConversation(order: Order) {
  const conversation = mockDb.conversations.find(item => item.activeOrder?.orderId === order.id)
  if (conversation) conversation.activeDraftStatus = order.status
  const draft = conversation ? mockDb.drafts[conversation.id] : null
  if (draft) draft.status = order.status
}

function releaseReservedStock(order: Order) {
  for (const item of order.items) {
    const product = mockDb.products.find(candidate => candidate.id === item.productId)
    if (!product) continue
    const units = item.unit === 'carton' ? item.quantity * product.unitsPerCarton : item.quantity
    product.stockUnits += units
    product.isLowStock = product.stockUnits < LOW_STOCK_THRESHOLD_UNITS
    product.updatedAt = new Date().toISOString()
  }
}

export function fulfilOrder(orderId: string): Order {
  const order = findOrder(orderId)
  if (!FULFILLABLE_STATUSES.includes(order.status)) {
    throw new ApiError('Only confirmed orders can be marked as fulfilled.', 409, 'invalid_status')
  }
  order.status = ORDER_STATUSES.Fulfilled
  order.updatedAt = new Date().toISOString()
  syncConversation(order)
  return order
}

export function cancelOrder(orderId: string): Order {
  const order = findOrder(orderId)
  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw new ApiError(`Orders that are ${order.status} cannot be cancelled.`, 409, 'invalid_status')
  }
  // Stock is reserved only on confirmation, so only confirmed orders release it (exactly once).
  if (order.status === ORDER_STATUSES.Confirmed) releaseReservedStock(order)
  order.status = ORDER_STATUSES.Cancelled
  order.updatedAt = new Date().toISOString()
  syncConversation(order)
  return order
}

export function getInvoice(orderId: string): Blob {
  const order = findOrder(orderId)
  if (!order.hasInvoice) throw new ApiError('No invoice exists for this order yet.', 404, 'not_found')
  const customer = mockDb.customers.find(item => item.id === order.customerId) ?? null
  return buildInvoicePdf(order, customer)
}
