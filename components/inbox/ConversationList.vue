<script setup lang="ts">
import { CONVERSATION_FILTERS, type ConversationFilter } from '~/constants/inbox'
import type { EntityId } from '~/types/api'
import type { Conversation } from '~/types/inbox'

const { t } = useI18n()
const props = defineProps<{
  conversations: Conversation[] | null
  selectedId: EntityId | null
  isLoading: boolean
  errorMessage: string | null
}>()

defineEmits<{
  retry: []
}>()

const searchTerm = ref('')
const activeFilter = ref<ConversationFilter>('all')
const SKELETON_ROW_COUNT = 5

function matchesFilter(conversation: Conversation, filter: ConversationFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'unread') return conversation.unreadCount > 0
  return conversation.activeDraftStatus === filter
}

function matchesSearch(conversation: Conversation): boolean {
  const needle = searchTerm.value.trim().toLowerCase()
  if (!needle) return true
  return conversation.customerName.toLowerCase().includes(needle)
    || (conversation.activeOrder?.orderNumber.toLowerCase().includes(needle) ?? false)
}

const sortedConversations = computed(() =>
  [...(props.conversations ?? [])].sort((first, second) => second.lastMessageAt.localeCompare(first.lastMessageAt)),
)

const filterCounts = computed(() => {
  const counts = {} as Record<ConversationFilter, number>
  for (const filter of CONVERSATION_FILTERS) {
    counts[filter.value] = sortedConversations.value.filter(conversation => matchesFilter(conversation, filter.value)).length
  }
  return counts
})

const visibleConversations = computed(() =>
  sortedConversations.value.filter(conversation =>
    matchesFilter(conversation, activeFilter.value) && matchesSearch(conversation),
  ),
)

function getPreview(conversation: Conversation): string {
  if (conversation.pendingQuestion) return t('inbox.asked', { question: isolate(conversation.pendingQuestion) })
  // The backend sends this fixed preview for voice notes; show it in the app language.
  if (conversation.latestVoiceNote && conversation.lastMessagePreview === 'Voice note') return t('inbox.voiceNote')
  return conversation.lastMessagePreview
}
</script>

<template>
  <div class="flex min-h-0 w-full flex-col">
    <div class="shrink-0 space-y-2.5 border-b border-default p-3">
      <UInput
        v-model="searchTerm"
        icon="i-lucide-search"
        :placeholder="$t('inbox.searchPlaceholder')"
        size="sm"
        class="w-full"
        :aria-label="$t('inbox.searchLabel')"
      />
      <div
        role="group"
        :aria-label="$t('inbox.filterLabel')"
        class="flex gap-1"
      >
        <button
          v-for="filter in CONVERSATION_FILTERS"
          :key="filter.value"
          type="button"
          class="flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="activeFilter === filter.value
            ? 'bg-petrol-50 text-petrol-600'
            : 'text-muted hover:bg-elevated hover:text-highlighted'"
          :aria-pressed="activeFilter === filter.value"
          @click="activeFilter = filter.value"
        >
          {{ filter.label }}
          <span class="figure text-[11px] opacity-80">{{ filterCounts[filter.value] }}</span>
        </button>
      </div>
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto">
      <ErrorState
        v-if="errorMessage && !conversations"
        :message="errorMessage"
        :is-retrying="isLoading"
        @retry="$emit('retry')"
      />

      <ul
        v-else-if="!conversations"
        aria-busy="true"
      >
        <li
          v-for="index in SKELETON_ROW_COUNT"
          :key="index"
          class="flex gap-3 border-b border-(--ui-border-muted) px-3 py-3"
        >
          <USkeleton class="size-8 shrink-0" />
          <div class="flex-1 space-y-2">
            <USkeleton class="h-3.5 w-32" />
            <USkeleton class="h-3 w-full" />
          </div>
        </li>
      </ul>

      <EmptyState
        v-else-if="visibleConversations.length === 0"
        :title="sortedConversations.length === 0 ? $t('inbox.noConversations') : $t('inbox.noMatches')"
        :description="sortedConversations.length === 0 ? $t('inbox.noConversationsHint') : $t('inbox.noMatchesHint')"
      />

      <ul v-else>
        <li
          v-for="conversation in visibleConversations"
          :key="conversation.id"
        >
          <NuxtLink
            :to="{ path: '/inbox', query: { conversation: conversation.id } }"
            :aria-current="conversation.id === selectedId ? 'true' : undefined"
            class="relative flex gap-3 border-b border-(--ui-border-muted) px-3 py-3 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
            :class="conversation.id === selectedId ? 'bg-petrol-50' : 'hover:bg-[#fafaf7]'"
          >
            <span
              v-if="conversation.id === selectedId"
              class="absolute inset-y-0 start-0 w-0.5 bg-primary"
              aria-hidden="true"
            />
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-md text-xs font-semibold"
              :class="conversation.id === selectedId ? 'bg-petrol-100 text-petrol-600' : 'bg-ink-100 text-ink-700'"
              aria-hidden="true"
            >
              {{ getInitials(conversation.customerName) }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-2">
                <span
                  class="min-w-0 flex-1 truncate text-sm text-highlighted"
                  :class="conversation.unreadCount > 0 ? 'font-semibold' : 'font-medium'"
                >{{ conversation.customerName }}</span>
                <time
                  :datetime="conversation.lastMessageAt"
                  class="figure shrink-0 text-xs text-muted"
                >{{ formatShortRelativeTime(conversation.lastMessageAt) }}</time>
              </span>
              <span class="mt-0.5 flex items-center gap-2">
                <span
                  class="min-w-0 flex-1 truncate text-[13px]"
                  :class="conversation.unreadCount > 0 ? 'text-default' : 'text-muted'"
                  dir="auto"
                >
                  <UIcon
                    v-if="conversation.latestVoiceNote && conversation.lastMessagePreview === 'Voice note'"
                    name="i-lucide-mic"
                    class="me-0.5 size-3 align-[-1px]"
                  />{{ getPreview(conversation) }}
                </span>
                <span
                  v-if="conversation.unreadCount > 0"
                  class="figure flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-white"
                >{{ conversation.unreadCount }}<span class="sr-only"> {{ $t('inbox.unreadWord') }}</span></span>
              </span>
              <span
                v-if="conversation.activeDraftStatus"
                class="mt-1.5 flex items-center gap-2"
              >
                <StatusBadge :status="conversation.activeDraftStatus" />
                <span
                  v-if="conversation.activeOrder"
                  class="font-mono text-xs text-muted"
                >{{ conversation.activeOrder.orderNumber }}</span>
              </span>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </div>
</template>
