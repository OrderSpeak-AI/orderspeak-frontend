import type { Customer } from '~/types/customer'

export function createCustomerFixtures(): Customer[] {
  return [
    { id: 'cus_001', shopName: 'Ayesha General Store', ownerName: 'Ayesha Khan', phone: '+92 300 1234567', area: 'Gulshan-e-Iqbal', city: 'Karachi', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_002', shopName: 'Hassan Mart', ownerName: 'Hassan Raza', phone: '+92 321 7654321', area: 'Johar Town', city: 'Lahore', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_003', shopName: 'Al-Noor Grocery', ownerName: 'Imran Ali', phone: '+92 333 4567890', area: 'Saddar', city: 'Rawalpindi', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_004', shopName: 'Madina Kiryana', ownerName: 'Usman Tariq', phone: '+92 345 1122334', area: 'Satellite Town', city: 'Gujranwala', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_005', shopName: 'Bismillah Traders', ownerName: 'Kashif Mehmood', phone: '+92 301 9988776', area: 'Model Town', city: 'Lahore', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_006', shopName: 'City Super Store', ownerName: 'Farah Siddiqui', phone: '+92 322 4433221', area: 'North Nazimabad', city: 'Karachi', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_007', shopName: 'Rehman Kiryana', ownerName: 'Abdul Rehman', phone: '+92 334 5566778', area: 'G-9 Markaz', city: 'Islamabad', totalOrders: 0, lastOrderAt: null },
    { id: 'cus_008', shopName: 'Pak Grocers', ownerName: 'Naveed Akhtar', phone: '+92 346 2211009', area: 'Peoples Colony', city: 'Faisalabad', totalOrders: 0, lastOrderAt: null },
  ]
}
