import type { Product } from '~/types/product'

/** Estimated demo values, mirroring the team's 250-product dataset shape. */
type ProductSeed = Omit<Product, 'wholesaleCartonPrice' | 'isLowStock' | 'updatedAt'>

/** Mock stand-in for the backend's low-stock rule; the UI only reads `isLowStock`. */
export const LOW_STOCK_THRESHOLD_UNITS = 20

const PRODUCT_SEEDS: ProductSeed[] = [
  { id: 'prd_001', sku: 'OLP-MLK-1L', name: 'Olpers Milk', brand: 'Olpers', category: 'Dairy', packSize: '1 L', unitsPerCarton: 12, wholesaleUnitPrice: 285, retailUnitPrice: 300, stockUnits: 480 },
  { id: 'prd_002', sku: 'OLP-MLK-250ML', name: 'Olpers Milk', brand: 'Olpers', category: 'Dairy', packSize: '250 ml', unitsPerCarton: 27, wholesaleUnitPrice: 82, retailUnitPrice: 90, stockUnits: 540 },
  { id: 'prd_003', sku: 'NES-MPK-1L', name: 'Nestle Milkpak', brand: 'Nestle', category: 'Dairy', packSize: '1 L', unitsPerCarton: 12, wholesaleUnitPrice: 290, retailUnitPrice: 310, stockUnits: 264 },
  { id: 'prd_004', sku: 'TAP-TEA-190G', name: 'Tapal Danedar', brand: 'Tapal', category: 'Tea', packSize: '190 g', unitsPerCarton: 48, wholesaleUnitPrice: 520, retailUnitPrice: 560, stockUnits: 9 },
  { id: 'prd_005', sku: 'TAP-TEA-475G', name: 'Tapal Danedar', brand: 'Tapal', category: 'Tea', packSize: '475 g', unitsPerCarton: 24, wholesaleUnitPrice: 1240, retailUnitPrice: 1320, stockUnits: 120 },
  { id: 'prd_006', sku: 'LIP-YL-190G', name: 'Lipton Yellow Label', brand: 'Lipton', category: 'Tea', packSize: '190 g', unitsPerCarton: 48, wholesaleUnitPrice: 545, retailUnitPrice: 590, stockUnits: 192 },
  { id: 'prd_007', sku: 'DAL-OIL-1L', name: 'Dalda Cooking Oil', brand: 'Dalda', category: 'Edible Oil', packSize: '1 L', unitsPerCarton: 12, wholesaleUnitPrice: 560, retailUnitPrice: 595, stockUnits: 300 },
  { id: 'prd_008', sku: 'DAL-OIL-5L', name: 'Dalda Cooking Oil', brand: 'Dalda', category: 'Edible Oil', packSize: '5 L', unitsPerCarton: 4, wholesaleUnitPrice: 2750, retailUnitPrice: 2900, stockUnits: 18 },
  { id: 'prd_009', sku: 'SFR-OIL-1L', name: 'Sufi Cooking Oil', brand: 'Sufi', category: 'Edible Oil', packSize: '1 L', unitsPerCarton: 12, wholesaleUnitPrice: 545, retailUnitPrice: 580, stockUnits: 156 },
  { id: 'prd_010', sku: 'SRF-EXL-1KG', name: 'Surf Excel', brand: 'Surf Excel', category: 'Detergent', packSize: '1 kg', unitsPerCarton: 12, wholesaleUnitPrice: 760, retailUnitPrice: 820, stockUnits: 12 },
  { id: 'prd_011', sku: 'SHN-BRY-50G', name: 'Shan Biryani Masala', brand: 'Shan', category: 'Spices', packSize: '50 g', unitsPerCarton: 144, wholesaleUnitPrice: 118, retailUnitPrice: 130, stockUnits: 864 },
  { id: 'prd_012', sku: 'NAT-SLT-800G', name: 'National Iodized Salt', brand: 'National', category: 'Spices', packSize: '800 g', unitsPerCarton: 24, wholesaleUnitPrice: 62, retailUnitPrice: 70, stockUnits: 360 },
  { id: 'prd_013', sku: 'LFB-SOP-98G', name: 'Lifebuoy Soap', brand: 'Lifebuoy', category: 'Personal Care', packSize: '98 g', unitsPerCarton: 72, wholesaleUnitPrice: 108, retailUnitPrice: 120, stockUnits: 432 },
  { id: 'prd_014', sku: 'KNR-NDL-66G', name: 'Knorr Noodles Chicken', brand: 'Knorr', category: 'Packaged Food', packSize: '66 g', unitsPerCarton: 96, wholesaleUnitPrice: 64, retailUnitPrice: 70, stockUnits: 576 },
]

export function createProductFixtures(): Product[] {
  return PRODUCT_SEEDS.map(seed => ({
    ...seed,
    wholesaleCartonPrice: seed.wholesaleUnitPrice * seed.unitsPerCarton,
    isLowStock: seed.stockUnits < LOW_STOCK_THRESHOLD_UNITS,
    updatedAt: '2026-12-18T09:00:00.000Z',
  }))
}
