/**
 * Display-only breakdown of a unit count into full cartons and loose units.
 * Stock decisions (availability, reservations) stay with the backend.
 */
export function formatStockBreakdown(stockUnits: number, unitsPerCarton: number): string {
  if (unitsPerCarton <= 1) return `${formatNumber(stockUnits)} units`
  const cartons = Math.floor(stockUnits / unitsPerCarton)
  const looseUnits = stockUnits % unitsPerCarton
  const parts: string[] = []
  if (cartons > 0) parts.push(`${formatNumber(cartons)} ctn`)
  if (looseUnits > 0 || cartons === 0) parts.push(`${formatNumber(looseUnits)} pcs`)
  return parts.join(' + ')
}
