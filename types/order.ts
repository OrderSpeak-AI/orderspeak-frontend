import type { OrderStatus } from '~/constants/orderStatus'
import type { EntityId, IsoDateTime, PaginationParams } from './api'

export type { OrderStatus }

/** PROVISIONAL: confirm against the FastAPI order schema. */
export interface OrderItem {
  id: EntityId
  productId: EntityId
  sku: string
  productName: string
  packSize: string
  quantity: number
  unit: 'unit' | 'carton'
  unitPrice: number
  lineTotal: number
}

export interface Order {
  id: EntityId
  orderNumber: string
  customerId: EntityId
  customerName: string
  status: OrderStatus
  items: OrderItem[]
  /** Null while the order is still a draft or needs clarification (not yet priced for approval). */
  subtotal: number | null
  total: number | null
  conversationId: EntityId | null
  hasInvoice: boolean
  createdAt: IsoDateTime
  confirmedAt: IsoDateTime | null
  updatedAt: IsoDateTime
}

export type OrderSummary = Omit<Order, 'items'> & { itemCount: number }

export interface OrderListParams extends PaginationParams {
  search?: string
  status?: OrderStatus
  customerId?: EntityId
}
