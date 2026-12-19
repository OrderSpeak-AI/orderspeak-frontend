import { API_ROUTES } from '~/constants/apiRoutes'
import { ORDER_STATUSES } from '~/constants/orderStatus'
import type { PaginatedResponse, QueryParams } from '~/types/api'
import type { DashboardSummary, OrderActivityPoint } from '~/types/dashboard'
import type { Order, OrderSummary } from '~/types/order'
import { mockDb, withCustomerOrderStats } from './db'
import { cancelOrder, fulfilOrder, getInvoice } from './orderActions'
import { importProducts, updateProduct } from './productActions'
import { markConversationRead, postStaffReply, simulateIncomingVoiceNote } from './inboxSimulation'
import { MOCK_TODAY } from './fixtures/orders'
import { createMockRouter, notFound, type MockRoute } from './router'

const DEFAULT_PAGE_SIZE = 20
const PENDING_STATUSES: Order['status'][] = [
  ORDER_STATUSES.Draft,
  ORDER_STATUSES.NeedsClarification,
  ORDER_STATUSES.Ready,
]
const VALUE_STATUSES: Order['status'][] = [ORDER_STATUSES.Confirmed, ORDER_STATUSES.Fulfilled]

function paginate<TItem>(items: TItem[], query: QueryParams): PaginatedResponse<TItem> {
  const page = Number(query.page ?? 1)
  const pageSize = Number(query.pageSize ?? DEFAULT_PAGE_SIZE)
  const start = (page - 1) * pageSize
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize }
}

function matchesSearch(search: QueryParams[string], ...fields: string[]): boolean {
  if (typeof search !== 'string' || !search.trim()) return true
  const needle = search.trim().toLowerCase()
  return fields.some(field => field.toLowerCase().includes(needle))
}

function toOrderSummary({ items, ...order }: Order): OrderSummary {
  return { ...order, itemCount: items.length }
}

function sortByNewest<TItem extends { createdAt: string }>(items: TItem[]): TItem[] {
  return [...items].sort((first, second) => second.createdAt.localeCompare(first.createdAt))
}

const ACTIVITY_DAYS = 7

function buildOrderActivity(orders: Order[]): OrderActivityPoint[] {
  const today = new Date(`${MOCK_TODAY}T00:00:00.000Z`)
  return Array.from({ length: ACTIVITY_DAYS }, (_, index) => {
    const day = new Date(today)
    day.setUTCDate(today.getUTCDate() - (ACTIVITY_DAYS - 1 - index))
    const date = day.toISOString().slice(0, 10)
    const dayOrders = orders.filter(order => order.createdAt.startsWith(date))
    return {
      date,
      orderCount: dayOrders.length,
      confirmedValue: dayOrders
        .filter(order => VALUE_STATUSES.includes(order.status))
        .reduce((sum, order) => sum + (order.total ?? 0), 0),
    }
  })
}

function buildDashboardSummary(): DashboardSummary {
  const { orders, products } = mockDb
  const newestOrders = sortByNewest(orders)
  return {
    totalOrders: orders.length,
    confirmedOrderValue: orders
      .filter(order => VALUE_STATUSES.includes(order.status))
      .reduce((sum, order) => sum + (order.total ?? 0), 0),
    pendingRequests: orders.filter(order => PENDING_STATUSES.includes(order.status)).length,
    needsClarificationCount: orders.filter(order => order.status === ORDER_STATUSES.NeedsClarification).length,
    recentOrders: newestOrders.slice(0, 7).map(toOrderSummary),
    clarificationOrders: newestOrders
      .filter(order => order.status === ORDER_STATUSES.NeedsClarification)
      .map(toOrderSummary),
    lowStockProducts: products.filter(product => product.isLowStock),
    orderActivity: buildOrderActivity(orders),
  }
}

const routes: MockRoute[] = [
  { method: 'GET', path: API_ROUTES.dashboardSummary, handler: buildDashboardSummary },

  {
    method: 'GET',
    path: API_ROUTES.conversations,
    handler: () => [...mockDb.conversations].sort((first, second) => second.lastMessageAt.localeCompare(first.lastMessageAt)),
  },
  {
    method: 'GET',
    path: API_ROUTES.conversationMessages(':id'),
    handler: ({ params, query }) => {
      const since = typeof query.since === 'string' ? query.since : null
      return mockDb.messages
        .filter(message => message.conversationId === params.id)
        .filter(message => !since || message.updatedAt > since)
        .sort((first, second) => first.createdAt.localeCompare(second.createdAt))
    },
  },
  {
    method: 'POST',
    path: API_ROUTES.conversationMessages(':id'),
    handler: ({ params, body }) => {
      const text = body instanceof FormData ? null : body?.text
      return postStaffReply(params.id!, typeof text === 'string' ? text : '')
    },
  },
  {
    method: 'GET',
    path: API_ROUTES.conversationDraft(':id'),
    handler: ({ params }) => mockDb.drafts[params.id!] ?? null,
  },
  {
    method: 'POST',
    path: API_ROUTES.conversationRead(':id'),
    handler: ({ params }) => {
      markConversationRead(params.id!)
      return null
    },
  },
  { method: 'POST', path: API_ROUTES.mockSimulateIncoming, handler: simulateIncomingVoiceNote },

  {
    method: 'GET',
    path: API_ROUTES.orders,
    handler: ({ query }) => {
      const filtered = sortByNewest(mockDb.orders).filter(order =>
        (!query.status || order.status === query.status)
        && (!query.customerId || order.customerId === query.customerId)
        && matchesSearch(query.search, order.orderNumber, order.customerName),
      )
      return paginate(filtered.map(toOrderSummary), query)
    },
  },
  {
    method: 'GET',
    path: API_ROUTES.order(':id'),
    handler: ({ params }) => mockDb.orders.find(order => order.id === params.id) ?? notFound('Order'),
  },
  { method: 'POST', path: API_ROUTES.orderFulfil(':id'), handler: ({ params }) => fulfilOrder(params.id!) },
  { method: 'POST', path: API_ROUTES.orderCancel(':id'), handler: ({ params }) => cancelOrder(params.id!) },
  { method: 'GET', path: API_ROUTES.orderInvoice(':id'), handler: ({ params }) => getInvoice(params.id!) },

  {
    method: 'GET',
    path: API_ROUTES.products,
    handler: ({ query }) => {
      const filtered = mockDb.products.filter(product =>
        (!query.brand || product.brand === query.brand)
        && (!query.category || product.category === query.category)
        && (query.isLowStock === undefined || product.isLowStock === query.isLowStock)
        && matchesSearch(query.search, product.name, product.sku, product.brand, product.category),
      )
      const sorted = [...filtered].sort((first, second) =>
        first.name.localeCompare(second.name) || first.packSize.localeCompare(second.packSize, undefined, { numeric: true }),
      )
      return paginate(sorted, query)
    },
  },
  { method: 'PATCH', path: API_ROUTES.product(':id'), handler: ({ params, body }) => updateProduct(params.id!, body) },
  { method: 'POST', path: API_ROUTES.productImport, handler: ({ body }) => importProducts(body) },

  {
    method: 'GET',
    path: API_ROUTES.customers,
    handler: ({ query }) => {
      const filtered = withCustomerOrderStats(mockDb.customers, mockDb.orders)
        .filter(customer =>
          matchesSearch(query.search, customer.shopName, customer.ownerName, customer.phone, customer.area, customer.city),
        )
        // Most recently active retailers first; retailers without orders last.
        .sort((first, second) => (second.lastOrderAt ?? '').localeCompare(first.lastOrderAt ?? '') || first.shopName.localeCompare(second.shopName))
      return paginate(filtered, query)
    },
  },
  {
    method: 'GET',
    path: API_ROUTES.customer(':id'),
    handler: ({ params }) =>
      withCustomerOrderStats(mockDb.customers, mockDb.orders).find(customer => customer.id === params.id) ?? notFound('Customer'),
  },
]

export const handleMockRequest = createMockRouter(routes)
