import type { Conversation, Message, OrderDraft } from '~/types/inbox'
import type { Customer } from '~/types/customer'
import type { Order } from '~/types/order'
import type { Product } from '~/types/product'
import { createDraftFixtures, createInboxFixtures } from './fixtures/conversations'
import { createCustomerFixtures } from './fixtures/customers'
import { createOrderFixtures } from './fixtures/orders'
import { createProductFixtures } from './fixtures/products'

export interface MockDatabase {
  products: Product[]
  customers: Customer[]
  orders: Order[]
  conversations: Conversation[]
  messages: Message[]
  /** Active order draft per conversation id */
  drafts: Record<string, OrderDraft | null>
}

/** Order count and latest order per customer, derived the way the backend would at query time. */
export function withCustomerOrderStats(customers: Customer[], orders: Order[]): Customer[] {
  return customers.map((customer) => {
    const customerOrders = orders.filter(order => order.customerId === customer.id)
    const latestOrderAt = customerOrders
      .map(order => order.createdAt)
      .sort()
      .at(-1) ?? null
    return { ...customer, totalOrders: customerOrders.length, lastOrderAt: latestOrderAt }
  })
}

function createMockDatabase(): MockDatabase {
  const products = createProductFixtures()
  const baseCustomers = createCustomerFixtures()
  const orders = createOrderFixtures(products, baseCustomers)
  const { conversations, messages } = createInboxFixtures(orders)

  return {
    products,
    customers: withCustomerOrderStats(baseCustomers, orders),
    orders,
    conversations,
    messages,
    drafts: createDraftFixtures(orders),
  }
}

/** In-memory store; resets on page reload. Write handlers mutate it to mimic the backend. */
export const mockDb: MockDatabase = createMockDatabase()
