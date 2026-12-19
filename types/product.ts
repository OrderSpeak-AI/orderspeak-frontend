import type { EntityId, IsoDateTime, PaginationParams } from './api'

/** PROVISIONAL: confirm field names against the FastAPI product schema. */
export interface Product {
  id: EntityId
  sku: string
  name: string
  brand: string
  category: string
  /** Human-readable pack size, e.g. "1 L", "190 g" */
  packSize: string
  unitsPerCarton: number
  wholesaleUnitPrice: number
  wholesaleCartonPrice: number
  retailUnitPrice: number
  /** Available individual units (not cartons) */
  stockUnits: number
  isLowStock: boolean
  updatedAt: IsoDateTime
}

export interface ProductListParams extends PaginationParams {
  search?: string
  brand?: string
  category?: string
  isLowStock?: boolean
}

/**
 * PROVISIONAL: PATCH /products/:id body. Only changed fields are sent.
 * Stock is the absolute count on hand after a physical count, not a delta.
 */
export type ProductUpdatePayload = Partial<Pick<Product,
  'wholesaleUnitPrice' | 'wholesaleCartonPrice' | 'retailUnitPrice' | 'stockUnits'
>>

export interface ProductImportRowError {
  /** 1-based data row, excluding the header */
  row: number
  sku: string | null
  message: string
}

/** PROVISIONAL: response of POST /products/import (multipart field "file"). */
export interface ProductImportResult {
  createdCount: number
  updatedCount: number
  skippedCount: number
  errors: ProductImportRowError[]
}
