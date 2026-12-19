import type { Customer } from '~/types/customer'
import type { Order, OrderItem, OrderStatus } from '~/types/order'
import type { Product } from '~/types/product'

/** All mock dates are relative to this fixed "today" so the demo is reproducible. */
export const MOCK_TODAY = '2026-12-19'

const ORDER_NUMBER_START = 1001

interface OrderLineSeed {
  sku: string
  quantity: number
  unit: OrderItem['unit']
}

interface OrderSeed {
  id: string
  customerId: string
  status: OrderStatus
  createdAt: string
  conversationId: string | null
  lines: OrderLineSeed[]
}

/** Hand-written orders referenced by the inbox conversations. */
const SCENARIO_ORDER_SEEDS: OrderSeed[] = [
  { id: 'ord_noor_milk', customerId: 'cus_003', status: 'fulfilled', createdAt: '2026-12-17T07:30:00.000Z', conversationId: 'cnv_003', lines: [{ sku: 'OLP-MLK-1L', quantity: 5, unit: 'carton' }, { sku: 'DAL-OIL-1L', quantity: 1, unit: 'carton' }] },
  { id: 'ord_noor_tea', customerId: 'cus_003', status: 'fulfilled', createdAt: '2026-12-17T10:15:00.000Z', conversationId: 'cnv_003', lines: [{ sku: 'TAP-TEA-475G', quantity: 6, unit: 'unit' }] },
  { id: 'ord_hassan_spices', customerId: 'cus_002', status: 'confirmed', createdAt: '2026-12-18T08:40:00.000Z', conversationId: 'cnv_002', lines: [{ sku: 'SHN-BRY-50G', quantity: 1, unit: 'carton' }, { sku: 'NAT-SLT-800G', quantity: 24, unit: 'unit' }] },
  { id: 'ord_madina_soap', customerId: 'cus_004', status: 'cancelled', createdAt: '2026-12-18T13:05:00.000Z', conversationId: null, lines: [{ sku: 'LFB-SOP-98G', quantity: 2, unit: 'carton' }] },
  { id: 'ord_madina_noodles', customerId: 'cus_004', status: 'ready', createdAt: '2026-12-19T06:10:00.000Z', conversationId: 'cnv_004', lines: [{ sku: 'KNR-NDL-66G', quantity: 1, unit: 'carton' }, { sku: 'SFR-OIL-1L', quantity: 6, unit: 'unit' }] },
  { id: 'ord_ayesha_milk_tea', customerId: 'cus_001', status: 'needs_clarification', createdAt: '2026-12-19T08:55:00.000Z', conversationId: 'cnv_001', lines: [{ sku: 'OLP-MLK-1L', quantity: 10, unit: 'carton' }, { sku: 'TAP-TEA-190G', quantity: 5, unit: 'unit' }] },
]

/** Generated orders per day, 4–18 Dec (oldest first). Scenario orders are added on top. */
const HISTORY_DAILY_COUNTS = [4, 6, 5, 7, 3, 2, 6, 5, 8, 6, 7, 5, 4, 5, 6]
const HISTORY_START_DATE = '2026-12-04'
const RECENT_CONFIRMED_DAYS = 2

/** Deterministic PRNG so generated history is identical on every reload. */
function createRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6D2B79F5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00.000Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

function pickHistoricStatus(dayIndex: number, random: () => number): OrderStatus {
  const isRecent = dayIndex >= HISTORY_DAILY_COUNTS.length - RECENT_CONFIRMED_DAYS
  if (isRecent) return random() < 0.7 ? 'confirmed' : 'fulfilled'
  return random() < 0.9 ? 'fulfilled' : 'cancelled'
}

function createHistoricLines(products: Product[], random: () => number): OrderLineSeed[] {
  const lineCount = 1 + Math.floor(random() * 4)
  const shuffled = [...products].sort(() => random() - 0.5)
  return shuffled.slice(0, lineCount).map((product) => {
    const isCarton = random() < 0.6
    return {
      sku: product.sku,
      unit: isCarton ? 'carton' : 'unit',
      quantity: isCarton ? 1 + Math.floor(random() * 5) : 6 + Math.floor(random() * 4) * 6,
    }
  })
}

function createHistoricSeeds(products: Product[], customers: Customer[]): OrderSeed[] {
  const random = createRandom(42)
  return HISTORY_DAILY_COUNTS.flatMap((orderCount, dayIndex) => {
    const day = addDays(HISTORY_START_DATE, dayIndex)
    return Array.from({ length: orderCount }, (_, orderIndex) => {
      const hour = 6 + Math.floor((orderIndex / orderCount) * 11)
      const minute = Math.floor(random() * 60)
      return {
        id: `ord_hist_${dayIndex}_${orderIndex}`,
        customerId: customers[Math.floor(random() * customers.length)]!.id,
        status: pickHistoricStatus(dayIndex, random),
        createdAt: `${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`,
        conversationId: null,
        lines: createHistoricLines(products, random),
      }
    })
  })
}

const STATUSES_WITH_INVOICE: OrderStatus[] = ['confirmed', 'fulfilled']
const UNPRICED_STATUSES: OrderStatus[] = ['draft', 'needs_clarification']
const STATUSES_AFTER_CONFIRMATION: OrderStatus[] = ['confirmed', 'fulfilled', 'cancelled']

function buildOrderItem(orderId: string, line: OrderLineSeed, index: number, product: Product): OrderItem {
  const unitPrice = line.unit === 'carton' ? product.wholesaleCartonPrice : product.wholesaleUnitPrice
  return {
    id: `${orderId}_item_${index + 1}`,
    productId: product.id,
    sku: product.sku,
    productName: product.name,
    packSize: product.packSize,
    quantity: line.quantity,
    unit: line.unit,
    unitPrice,
    lineTotal: unitPrice * line.quantity,
  }
}

function buildOrder(
  seed: OrderSeed,
  orderNumber: string,
  productBySku: Map<string, Product>,
  customerById: Map<string, Customer>,
): Order {
  const items = seed.lines.flatMap((line, index) => {
    const product = productBySku.get(line.sku)
    return product ? [buildOrderItem(seed.id, line, index, product)] : []
  })
  const isPriced = !UNPRICED_STATUSES.includes(seed.status)
  const subtotal = isPriced ? items.reduce((sum, item) => sum + item.lineTotal, 0) : null

  return {
    id: seed.id,
    orderNumber,
    customerId: seed.customerId,
    customerName: customerById.get(seed.customerId)?.shopName ?? 'Unknown retailer',
    status: seed.status,
    items,
    subtotal,
    total: subtotal,
    conversationId: seed.conversationId,
    hasInvoice: STATUSES_WITH_INVOICE.includes(seed.status),
    createdAt: seed.createdAt,
    confirmedAt: STATUSES_AFTER_CONFIRMATION.includes(seed.status) ? seed.createdAt : null,
    updatedAt: seed.createdAt,
  }
}

export function createOrderFixtures(products: Product[], customers: Customer[]): Order[] {
  const productBySku = new Map(products.map(product => [product.sku, product]))
  const customerById = new Map(customers.map(customer => [customer.id, customer]))

  const chronologicalSeeds = [...createHistoricSeeds(products, customers), ...SCENARIO_ORDER_SEEDS]
    .sort((first, second) => first.createdAt.localeCompare(second.createdAt))

  return chronologicalSeeds.map((seed, index) =>
    buildOrder(seed, `OS-${ORDER_NUMBER_START + index}`, productBySku, customerById),
  )
}
