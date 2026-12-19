export interface NavigationItem {
  label: string
  /** Fits the five-column mobile tab bar */
  shortLabel: string
  icon: string
  to: string
  /** Live count shown next to the label when greater than zero */
  countSource?: 'unreadConversations'
}

export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  { label: 'Dashboard', shortLabel: 'Home', icon: 'i-lucide-layout-dashboard', to: '/' },
  { label: 'Inbox', shortLabel: 'Inbox', icon: 'i-lucide-inbox', to: '/inbox', countSource: 'unreadConversations' },
  { label: 'Orders', shortLabel: 'Orders', icon: 'i-lucide-clipboard-list', to: '/orders' },
  { label: 'Products & Inventory', shortLabel: 'Products', icon: 'i-lucide-package', to: '/products' },
  { label: 'Customers', shortLabel: 'Customers', icon: 'i-lucide-store', to: '/customers' },
]

/**
 * App shell. "topbar" is the current design; "sidebar" is the previous one,
 * kept so the team can switch back by changing this value.
 */
export const APP_LAYOUT: 'default' | 'sidebar' = 'default'
