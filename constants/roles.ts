export const ROLES = {
  OrderClerk: 'order_clerk',
  InventoryManager: 'inventory_manager',
} as const

export const PERMISSIONS = {
  InboxReply: 'inbox:reply',
  OrdersFulfil: 'orders:fulfil',
  OrdersCancel: 'orders:cancel',
  ProductsWrite: 'products:write',
  ProductsImport: 'products:import',
} as const

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS]

export type UserRole = typeof ROLES[keyof typeof ROLES]

export const ROLE_LABELS: Readonly<Record<UserRole, string>> = {
  get [ROLES.OrderClerk]() { return translate('roles.order_clerk') },
  get [ROLES.InventoryManager]() { return translate('roles.inventory_manager') },
}

/**
 * UX-only permission map. FastAPI enforces the real access rules.
 * Assumption: both roles can view every module and fulfil/cancel orders;
 * only inventory managers can change catalogue data.
 */
export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [ROLES.OrderClerk]: [
    PERMISSIONS.InboxReply,
    PERMISSIONS.OrdersFulfil,
    PERMISSIONS.OrdersCancel,
  ],
  [ROLES.InventoryManager]: [
    PERMISSIONS.InboxReply,
    PERMISSIONS.OrdersFulfil,
    PERMISSIONS.OrdersCancel,
    PERMISSIONS.ProductsWrite,
    PERMISSIONS.ProductsImport,
  ],
}
