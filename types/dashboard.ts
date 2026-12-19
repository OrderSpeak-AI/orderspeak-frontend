import type { OrderSummary } from './order'
import type { Product } from './product'

export interface OrderActivityPoint {
  /** Calendar day, YYYY-MM-DD */
  date: string
  orderCount: number
  confirmedValue: number
}

/** PROVISIONAL: assumes a single summary endpoint; confirm with backend. */
export interface DashboardSummary {
  totalOrders: number
  confirmedOrderValue: number
  pendingRequests: number
  needsClarificationCount: number
  recentOrders: OrderSummary[]
  clarificationOrders: OrderSummary[]
  lowStockProducts: Product[]
  /**
   * Daily order counts for the last 7 days, oldest first.
   * PROVISIONAL and optional: the activity chart is hidden if the backend omits it.
   */
  orderActivity?: OrderActivityPoint[]
}
