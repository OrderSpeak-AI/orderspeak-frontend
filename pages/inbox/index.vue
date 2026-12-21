<script setup lang="ts">
import { API_ROUTES } from '~/constants/apiRoutes'
import { PERMISSIONS } from '~/constants/roles'
import { toApiError } from '~/utils/apiError'

const { t } = useI18n()
const route = useRoute()
const config = useRuntimeConfig()
const toast = useToast()
const api = useApi()
const { can } = usePermissions()

const conversationsQuery = useConversations()
const conversations = computed(() => conversationsQuery.data.value ?? null)

const selectedId = computed(() => {
  const value = route.query.conversation
  return typeof value === 'string' && value ? value : null
})
const selectedConversation = computed(() =>
  conversations.value?.find(conversation => conversation.id === selectedId.value) ?? null,
)
const isUnknownConversation = computed(() => Boolean(selectedId.value && conversations.value && !selectedConversation.value))

const thread = useConversationThread(selectedId)
const { messages, draft, isLoading: isThreadLoading, errorMessage: threadErrorMessage, isSending } = thread

const canReply = computed(() => can(PERMISSIONS.InboxReply))
const isDraftSheetOpen = ref(false)
const isSyncFailing = ref(false)
const isSimulating = ref(false)

// --- Read state -------------------------------------------------------------
let isMarkingRead = false

async function markSelectedAsRead() {
  const conversation = selectedConversation.value
  if (!conversation || conversation.unreadCount === 0 || isMarkingRead) return
  isMarkingRead = true
  try {
    await thread.markAsRead(conversation.id)
    await conversationsQuery.refresh()
  }
  catch {
    // Non-critical: the unread badge corrects itself on the next poll.
  }
  finally {
    isMarkingRead = false
  }
}

watch(() => selectedConversation.value?.unreadCount, () => void markSelectedAsRead(), { immediate: true })

// --- Live updates (polling fallback) -----------------------------------------
usePolling(async () => {
  try {
    await conversationsQuery.refresh()
    const { hasNewRetailerMessage } = await thread.syncUpdates()
    if (hasNewRetailerMessage) await markSelectedAsRead()
    isSyncFailing.value = Boolean(conversationsQuery.error.value)
  }
  catch {
    isSyncFailing.value = true
  }
}, Number(config.public.pollIntervalMs) || 4000)

// --- Actions -----------------------------------------------------------------
async function sendReply(text: string) {
  try {
    await thread.sendReply(text)
    await conversationsQuery.refresh()
  }
  catch (error) {
    toast.add({ title: t('inbox.replyNotSent'), description: toApiError(error).message, color: 'error', icon: 'i-lucide-circle-alert' })
    throw error
  }
}

async function simulateIncomingMessage() {
  isSimulating.value = true
  try {
    await api.post(API_ROUTES.mockSimulateIncoming)
    await conversationsQuery.refresh()
    toast.add({ title: t('inbox.simulatedTitle'), description: t('inbox.simulatedHint'), icon: 'i-lucide-mic' })
  }
  catch (error) {
    toast.add({ title: t('inbox.simulationUnavailable'), description: toApiError(error).message, color: 'warning' })
  }
  finally {
    isSimulating.value = false
  }
}

function openDraftSheet() {
  isDraftSheetOpen.value = true
}

const replySuggestions = computed(() => draft.value?.clarificationQuestions ?? [])
const conversationsErrorMessage = computed(() => conversationsQuery.error.value?.message ?? null)
</script>

<template>
  <AppPage
    :title="$t('nav.inbox.label')"
    is-full-height
  >
    <template #actions>
      <span
        v-if="isSyncFailing"
        class="hidden items-center gap-1.5 text-xs text-brick-700 sm:flex"
        role="status"
      >
        <UIcon
          name="i-lucide-wifi-off"
          class="size-3.5"
        />
        {{ $t('inbox.syncPaused') }}
      </span>
      <UButton
        v-if="api.isMockMode"
        color="neutral"
        variant="outline"
        size="sm"
        icon="i-lucide-mic"
        :label="$t('inbox.simulate')"
        :loading="isSimulating"
        @click="simulateIncomingMessage"
      />
    </template>

    <div class="mb-4 flex min-h-0 flex-1 overflow-hidden rounded-lg border border-default bg-default lg:mb-6">
      <!-- Conversations -->
      <aside
        class="min-h-0 w-full shrink-0 border-default lg:flex lg:w-80 lg:border-e xl:w-[22rem]"
        :class="selectedId ? 'hidden' : 'flex'"
        :aria-label="$t('inbox.conversations')"
      >
        <ConversationList
          data-tour="inbox-list"
          :conversations="conversations"
          :selected-id="selectedId"
          :is-loading="conversationsQuery.status.value === 'pending'"
          :error-message="conversationsErrorMessage"
          @retry="conversationsQuery.refresh()"
        />
      </aside>

      <!-- Thread -->
      <section
        class="min-h-0 min-w-0 flex-1 flex-col lg:flex"
        :class="selectedId ? 'flex' : 'hidden'"
        :aria-label="$t('inbox.conversation')"
      >
        <EmptyState
          v-if="!selectedId"
          class="m-auto"
          icon="i-lucide-messages-square"
          :title="$t('inbox.selectConversation')"
          :description="$t('inbox.selectConversationHint')"
        />

        <EmptyState
          v-else-if="isUnknownConversation"
          class="m-auto"
          :title="$t('inbox.notFound')"
          :description="$t('inbox.notFoundHint')"
        >
          <template #actions>
            <UButton
              to="/inbox"
              size="sm"
              color="neutral"
              variant="outline"
              :label="$t('inbox.backToInbox')"
            />
          </template>
        </EmptyState>

        <template v-else>
          <header class="flex h-14 shrink-0 items-center gap-3 border-b border-default px-3 sm:px-4">
            <UButton
              to="/inbox"
              class="-ms-1 lg:hidden"
              icon="i-lucide-arrow-left"
              color="neutral"
              variant="ghost"
              size="sm"
              :aria-label="$t('inbox.backToConversations')"
            />
            <div class="min-w-0 flex-1">
              <h2 class="truncate text-sm font-semibold text-highlighted">
                {{ selectedConversation?.customerName ?? $t('common.loading') }}
              </h2>
              <p
                v-if="selectedConversation?.activeOrder"
                class="truncate text-xs text-muted"
              >
                Active order <span class="font-mono">{{ selectedConversation.activeOrder.orderNumber }}</span>
              </p>
            </div>
            <StatusBadge
              v-if="selectedConversation?.activeDraftStatus"
              class="hidden sm:inline-flex"
              :status="selectedConversation.activeDraftStatus"
            />
            <UButton
              class="xl:hidden"
              size="sm"
              color="neutral"
              variant="outline"
              icon="i-lucide-clipboard-list"
              :label="$t('draft.short')"
              @click="openDraftSheet"
            />
          </header>

          <ErrorState
            v-if="threadErrorMessage"
            class="m-auto"
            :message="threadErrorMessage"
            :is-retrying="isThreadLoading"
            @retry="thread.reload()"
          />

          <div
            v-else-if="isThreadLoading && messages.length === 0"
            class="min-h-0 flex-1 space-y-4 bg-ink-50 p-4"
            aria-busy="true"
          >
            <USkeleton class="h-14 w-64 bg-ink-100" />
            <USkeleton class="ms-auto h-16 w-72 bg-petrol-50" />
            <USkeleton class="h-10 w-48 bg-ink-100" />
          </div>

          <MessageList
            v-else
            :key="selectedId"
            data-tour="inbox-thread"
            :messages="messages"
          />

          <ReplyComposer
            :key="selectedId"
            data-tour="inbox-reply"
            :send-reply="sendReply"
            :is-sending="isSending"
            :can-reply="canReply"
            :suggestions="replySuggestions"
          />
        </template>
      </section>

      <!-- Order draft (wide screens) -->
      <aside
        v-if="selectedId && !isUnknownConversation"
        class="hidden min-h-0 w-[22rem] shrink-0 flex-col border-s border-default xl:flex"
        :aria-label="$t('draft.title')"
        data-tour="inbox-draft"
      >
        <div class="flex h-14 shrink-0 items-center border-b border-default px-4">
          <h2 class="text-sm font-semibold text-highlighted">
            {{ $t('draft.title') }}
          </h2>
        </div>
        <OrderDraftPanel
          :draft="draft"
          :is-loading="isThreadLoading"
        />
      </aside>
    </div>

    <!-- Order draft (narrow screens) -->
    <USlideover
      v-model:open="isDraftSheetOpen"
      side="right"
      :title="$t('draft.title')"
      :ui="{ body: 'p-0 sm:p-0 flex flex-col', content: 'max-w-md' }"
    >
      <template #body>
        <OrderDraftPanel
          :draft="draft"
          :is-loading="isThreadLoading"
        />
      </template>
    </USlideover>
  </AppPage>
</template>
