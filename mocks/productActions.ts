/**
 * Mock-only stand-ins for the backend's catalogue updates and CSV import.
 * Validation here only imitates the kind of errors FastAPI would return.
 */
import { PRODUCT_IMPORT_COLUMNS, type ProductImportColumn } from '~/constants/productImport'
import type { Product, ProductImportResult, ProductImportRowError, ProductUpdatePayload } from '~/types/product'
import { ApiError } from '~/utils/apiError'
import { mockDb } from './db'
import { LOW_STOCK_THRESHOLD_UNITS } from './fixtures/products'

const EDITABLE_FIELDS = ['wholesaleUnitPrice', 'wholesaleCartonPrice', 'retailUnitPrice', 'stockUnits'] as const

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function refreshDerivedFields(product: Product) {
  product.isLowStock = product.stockUnits < LOW_STOCK_THRESHOLD_UNITS
  product.updatedAt = new Date().toISOString()
}

export function updateProduct(productId: string, body: unknown): Product {
  const product = mockDb.products.find(item => item.id === productId)
  if (!product) throw new ApiError('Product not found.', 404, 'not_found')
  if (!body || typeof body !== 'object' || body instanceof FormData) {
    throw new ApiError('Invalid request body.', 422, 'validation_error')
  }

  const payload = body as Record<string, unknown>
  const changes: ProductUpdatePayload = {}
  for (const field of EDITABLE_FIELDS) {
    if (!(field in payload)) continue
    const value = payload[field]
    if (!isNonNegativeNumber(value)) throw new ApiError(`${field} must be a number of 0 or more.`, 422, 'validation_error')
    if (field === 'stockUnits' && !Number.isInteger(value)) {
      throw new ApiError('Stock must be a whole number of units.', 422, 'validation_error')
    }
    changes[field] = value
  }

  Object.assign(product, changes)
  refreshDerivedFields(product)
  return product
}

/** Minimal RFC 4180 parser: quoted fields, escaped quotes, CRLF or LF. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let isQuoted = false

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index]!
    if (isQuoted) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"'
        index += 1
      }
      else if (character === '"') {
        isQuoted = false
      }
      else {
        field += character
      }
      continue
    }
    if (character === '"') isQuoted = true
    else if (character === ',') {
      row.push(field)
      field = ''
    }
    else if (character === '\n' || character === '\r') {
      if (character === '\r' && text[index + 1] === '\n') index += 1
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    }
    else field += character
  }
  if (field || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter(cells => cells.some(cell => cell.trim() !== ''))
}

const NUMERIC_COLUMNS: ProductImportColumn[] = [
  'units_per_carton',
  'wholesale_unit_price',
  'wholesale_carton_price',
  'retail_unit_price',
  'stock_units',
]

export async function importProducts(body: unknown): Promise<ProductImportResult> {
  const file = body instanceof FormData ? body.get('file') : null
  if (!(file instanceof Blob)) throw new ApiError('Attach a CSV file in the "file" field.', 422, 'validation_error')

  const [headerRow, ...dataRows] = parseCsv(await file.text())
  const header = (headerRow ?? []).map(cell => cell.trim().toLowerCase())
  const missingColumns = PRODUCT_IMPORT_COLUMNS.filter(column => !header.includes(column))
  if (missingColumns.length > 0) {
    throw new ApiError(`Missing columns: ${missingColumns.join(', ')}.`, 422, 'invalid_csv')
  }
  if (dataRows.length === 0) throw new ApiError('The file has a header but no product rows.', 422, 'invalid_csv')

  const result: ProductImportResult = { createdCount: 0, updatedCount: 0, skippedCount: 0, errors: [] }
  const seenSkus = new Set<string>()

  dataRows.forEach((cells, rowIndex) => {
    const row = rowIndex + 1
    const record = Object.fromEntries(header.map((column, cellIndex) => [column, (cells[cellIndex] ?? '').trim()])) as Record<ProductImportColumn, string>
    const sku = record.sku.toUpperCase() || null
    const fail = (message: string) => {
      result.skippedCount += 1
      result.errors.push({ row, sku, message } satisfies ProductImportRowError)
    }

    if (!sku) return fail('SKU is required.')
    if (seenSkus.has(sku)) return fail('Duplicate SKU in this file.')
    seenSkus.add(sku)
    for (const column of ['name', 'brand', 'category', 'pack_size'] as const) {
      if (!record[column]) return fail(`${column} is required.`)
    }

    const numbers = {} as Record<ProductImportColumn, number>
    for (const column of NUMERIC_COLUMNS) {
      const value = Number(record[column])
      if (record[column] === '' || !Number.isFinite(value) || value < 0) return fail(`${column} must be a number of 0 or more.`)
      numbers[column] = value
    }
    if (!Number.isInteger(numbers.stock_units)) return fail('stock_units must be a whole number.')
    if (!Number.isInteger(numbers.units_per_carton) || numbers.units_per_carton < 1) return fail('units_per_carton must be a whole number of 1 or more.')

    const fields = {
      sku,
      name: record.name,
      brand: record.brand,
      category: record.category,
      packSize: record.pack_size,
      unitsPerCarton: numbers.units_per_carton,
      wholesaleUnitPrice: numbers.wholesale_unit_price,
      wholesaleCartonPrice: numbers.wholesale_carton_price,
      retailUnitPrice: numbers.retail_unit_price,
      stockUnits: numbers.stock_units,
    }

    const existing = mockDb.products.find(product => product.sku === sku)
    if (existing) {
      Object.assign(existing, fields)
      refreshDerivedFields(existing)
      result.updatedCount += 1
      return
    }
    const created: Product = { id: `prd_imp_${sku.toLowerCase()}`, ...fields, isLowStock: false, updatedAt: '' }
    refreshDerivedFields(created)
    mockDb.products.push(created)
    result.createdCount += 1
  })

  return result
}
