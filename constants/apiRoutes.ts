import type { EntityId } from '~/types/api'

/**
 * Single source of truth for backend paths.
 * PROVISIONAL: rename here once the FastAPI routes are confirmed.
 */
export const API_ROUTES = {
  me: '/me',
  dashboardSummary: '/dashboard/summary',
  conversations: '/conversations',
  conversation: (id: EntityId) => `/conversations/${id}`,
  conversationMessages: (id: EntityId) => `/conversations/${id}/messages`,
  conversationDraft: (id: EntityId) => `/conversations/${id}/draft`,
  conversationRead: (id: EntityId) => `/conversations/${id}/read`,
  /** Mock mode only: simulates a retailer voice note arriving */
  mockSimulateIncoming: '/__mock/simulate-incoming',
  orders: '/orders',
  order: (id: EntityId) => `/orders/${id}`,
  orderInvoice: (id: EntityId) => `/orders/${id}/invoice`,
  orderFulfil: (id: EntityId) => `/orders/${id}/fulfil`,
  orderCancel: (id: EntityId) => `/orders/${id}/cancel`,
  products: '/products',
  product: (id: EntityId) => `/products/${id}`,
  productImport: '/products/import',
  customers: '/customers',
  customer: (id: EntityId) => `/customers/${id}`,
} as const
