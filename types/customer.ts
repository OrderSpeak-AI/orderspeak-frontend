import type { EntityId, IsoDateTime, PaginationParams } from './api'

/** PROVISIONAL: confirm whether the backend exposes a customer listing endpoint. */
export interface Customer {
  id: EntityId
  shopName: string
  ownerName: string
  phone: string
  area: string
  city: string
  totalOrders: number
  lastOrderAt: IsoDateTime | null
}

export interface CustomerListParams extends PaginationParams {
  search?: string
}
