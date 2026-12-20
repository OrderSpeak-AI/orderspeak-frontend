export interface NavigationItem {
  readonly label: string
  /** Fits the five-column mobile tab bar */
  readonly shortLabel: string
  icon: string
  to: string
  /** Live count shown next to the label when greater than zero */
  countSource?: 'unreadConversations'
}

function defineNavigationItem(key: string, item: Omit<NavigationItem, 'label' | 'shortLabel'>): NavigationItem {
  return {
    get label() { return translate(`nav.${key}.label`) },
    get shortLabel() { return translate(`nav.${key}.short`) },
    ...item,
  }
}

export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  defineNavigationItem('dashboard', { icon: 'i-lucide-layout-dashboard', to: '/' }),
  defineNavigationItem('inbox', { icon: 'i-lucide-inbox', to: '/inbox', countSource: 'unreadConversations' }),
  defineNavigationItem('orders', { icon: 'i-lucide-clipboard-list', to: '/orders' }),
  defineNavigationItem('products', { icon: 'i-lucide-package', to: '/products' }),
  defineNavigationItem('customers', { icon: 'i-lucide-store', to: '/customers' }),
]

/**
 * App shell. "topbar" is the current design; "sidebar" is the previous one,
 * kept so the team can switch back by changing this value.
 */
export const APP_LAYOUT: 'default' | 'sidebar' = 'default'
