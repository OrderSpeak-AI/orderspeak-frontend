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

/** One figure in a dashboard's stat strip. */
export interface DashboardStatCell {
  label: string
  /** Formatted figure, or null while its data is still loading */
  value: string | null
  unit?: string
  needsAttention?: boolean
  /** Optional link to the list behind the figure */
  to?: string | { path: string, query?: Record<string, string> }
}
