/**
 * PROVISIONAL CSV columns for catalogue import, mirroring the team dataset
 * (brand, pack size, wholesale/retail prices, units per carton, stock).
 * Rows are matched by SKU: existing SKUs are updated, new ones created.
 */
export const PRODUCT_IMPORT_COLUMNS = [
  'sku',
  'name',
  'brand',
  'category',
  'pack_size',
  'units_per_carton',
  'wholesale_unit_price',
  'wholesale_carton_price',
  'retail_unit_price',
  'stock_units',
] as const

export type ProductImportColumn = typeof PRODUCT_IMPORT_COLUMNS[number]

export const PRODUCT_IMPORT_EXAMPLE_ROW: Record<ProductImportColumn, string> = {
  sku: 'OLP-MLK-1L',
  name: 'Olpers Milk',
  brand: 'Olpers',
  category: 'Dairy',
  pack_size: '1 L',
  units_per_carton: '12',
  wholesale_unit_price: '285',
  wholesale_carton_price: '3420',
  retail_unit_price: '300',
  stock_units: '480',
}

export const PRODUCT_IMPORT_MAX_BYTES = 2 * 1024 * 1024
