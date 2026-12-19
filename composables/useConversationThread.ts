import { API_ROUTES } from '~/constants/apiRoutes'
import type { EntityId } from '~/types/api'
import type { Message, OrderDraft, StaffReplyPayload } from '~/types/inbox'
import { toApiError } from '~/utils/apiError'

function sortChronologically(messages: Message[]): Message[] {
  return [...messages].sort((first, second) => first.createdAt.localeCompare(second.createdAt))
}

function getLatestUpdate(messages: Message[]): string | null {
  return messages.reduce<string | null>(
    (latest, message) => (!latest || message.updatedAt > latest ? message.updatedAt : latest),
    null,
  )
}

/**
 * Messages and order draft for the selected conversation.
 * Incremental sync uses the latest `updatedAt` as a cursor and merges by id,
 * so polling never duplicates messages and picks up transcript/processing updates.
 */
export function useConversationThread(conversationId: Ref<EntityId | null>) {
  const api = useApi()

  const messages = ref<Message[]>([])
  const draft = ref<OrderDraft | null>(null)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)
  const isSending = ref(false)

  // Guards against responses for a conversation the user has already left.
  let activeRequestId = 0

  function mergeMessages(incoming: Message[]): boolean {
    if (incoming.length === 0) return false
    const byId = new Map(messages.value.map(message => [message.id, message]))
    for (const message of incoming) byId.set(message.id, message)
    messages.value = sortChronologically([...byId.values()])
    return true
  }

  async function fetchDraft(id: EntityId) {
    return await api.get<OrderDraft | null>(API_ROUTES.conversationDraft(id))
  }

  async function loadConversation(id: EntityId | null) {
    activeRequestId += 1
    const requestId = activeRequestId
    messages.value = []
    draft.value = null
    errorMessage.value = null
    if (!id) return

    isLoading.value = true
    try {
      const [loadedMessages, loadedDraft] = await Promise.all([
        api.get<Message[]>(API_ROUTES.conversationMessages(id)),
        fetchDraft(id),
      ])
      if (requestId !== activeRequestId) return
      messages.value = sortChronologically(loadedMessages)
      draft.value = loadedDraft
    }
    catch (error) {
      if (requestId === activeRequestId) errorMessage.value = toApiError(error).message
    }
    finally {
      if (requestId === activeRequestId) isLoading.value = false
    }
  }

  /** Fetches only new/updated messages; refreshes the draft when anything changed. */
  async function syncUpdates(): Promise<{ hasNewRetailerMessage: boolean }> {
    const id = conversationId.value
    if (!id || isLoading.value || errorMessage.value) return { hasNewRetailerMessage: false }

    const requestId = activeRequestId
    const since = getLatestUpdate(messages.value) ?? undefined
    const updates = await api.get<Message[]>(API_ROUTES.conversationMessages(id), { since })
    if (requestId !== activeRequestId) return { hasNewRetailerMessage: false }

    const knownIds = new Set(messages.value.map(message => message.id))
    const hasNewRetailerMessage = updates.some(message => message.sender === 'retailer' && !knownIds.has(message.id))
    const hasChanges = mergeMessages(updates)
    if (hasChanges) {
      const updatedDraft = await fetchDraft(id)
      if (requestId === activeRequestId) draft.value = updatedDraft
    }
    return { hasNewRetailerMessage }
  }

  async function sendReply(text: string): Promise<void> {
    const id = conversationId.value
    if (!id) return
    isSending.value = true
    try {
      const payload: StaffReplyPayload = { text }
      const sentMessage = await api.post<Message>(API_ROUTES.conversationMessages(id), { ...payload })
      mergeMessages([sentMessage])
    }
    finally {
      isSending.value = false
    }
  }

  async function markAsRead(id: EntityId) {
    await api.post<null>(API_ROUTES.conversationRead(id))
  }

  watch(conversationId, id => void loadConversation(id), { immediate: true })

  return {
    messages,
    draft,
    isLoading,
    errorMessage,
    isSending,
    reload: () => loadConversation(conversationId.value),
    syncUpdates,
    sendReply,
    markAsRead,
  }
}
