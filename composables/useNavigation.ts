import { NAVIGATION_ITEMS, type NavigationItem } from '~/constants/navigation'

/** Navigation items with active state and live counts, shared by the top bar and mobile drawer. */
export function useNavigation() {
  const route = useRoute()
  const { data: conversations } = useConversations()

  const unreadConversationCount = computed(() =>
    (conversations.value ?? []).filter(conversation => conversation.unreadCount > 0).length,
  )

  function isActive(item: NavigationItem): boolean {
    if (item.to === '/') return route.path === '/'
    return route.path === item.to || route.path.startsWith(`${item.to}/`)
  }

  function getCount(item: NavigationItem): number {
    if (item.countSource === 'unreadConversations') return unreadConversationCount.value
    return 0
  }

  return { items: NAVIGATION_ITEMS, isActive, getCount }
}
