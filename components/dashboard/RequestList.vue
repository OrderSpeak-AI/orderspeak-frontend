<script setup lang="ts">
import { ORDER_STATUSES } from '~/constants/orderStatus'
import type { EntityId } from '~/types/api'
import type { Conversation } from '~/types/inbox'
import type { OrderStatus } from '~/types/order'

/**
 * Order desk request queue. On wide screens a row selects the request for the preview
 * panel beside it; on narrow screens (no room for the panel) it opens the Inbox.
 */
const props = defineProps<{
  conversations: Conversation[] | null
  selectedId: EntityId | null
  isLoading: boolean
  errorMessage: string | null
  /** True when the preview panel is shown beside the list */
  isWide: boolean
}>()

const emit = defineEmits<{
  select: [conversationId: EntityId]
  retry: []
}>()

/** Lower number = shown first. Only pre-confirmation drafts belong in the queue. */
const QUEUE_PRIORITY: Partial<Record<OrderStatus, number>> = {
  [ORDER_STATUSES.NeedsClarification]: 0,
  [ORDER_STATUSES.Draft]: 1,
  [ORDER_STATUSES.Ready]: 2,
}

const SKELETON_ROW_COUNT = 2

function getPriority(conversation: Conversation): number | undefined {
  return conversation.activeDraftStatus ? QUEUE_PRIORITY[conversation.activeDraftStatus] : undefined
}

const queue = computed(() =>
  (props.conversations ?? [])
    .filter(conversation => getPriority(conversation) !== undefined)
    .sort((first, second) =>
      (getPriority(first)! - getPriority(second)!)
      || second.lastMessageAt.localeCompare(first.lastMessageAt),
    ),
)

defineExpose({ queue })

function getDetail(conversation: Conversation): string {
  const order = conversation.activeOrder
  const parts: string[] = []
  if (order) parts.push(order.orderNumber)
  if (conversation.activeDraftStatus === ORDER_STATUSES.NeedsClarification && conversation.pendingQuestion) {
    parts.push(conversation.pendingQuestion)
  }
  else if (order) {
    parts.push(translatePlural('units.item', order.itemCount))
    if (order.total !== null) parts.push(formatCurrency(order.total))
  }
  return parts.join(' · ')
}

function open(conversation: Conversation) {
  if (props.isWide) {
    emit('select', conversation.id)
    return
  }
  void navigateTo({ path: '/inbox', query: { conversation: conversation.id } })
}
</script>

<template>
  <SectionPanel
    :title="$t('dashboard.requests.title')"
    :meta="conversations ? $t('common.open', { n: queue.length }) : undefined"
    is-flush
  >
    <ErrorState
      v-if="errorMessage"
      :message="errorMessage"
      :is-retrying="isLoading"
      @retry="emit('retry')"
    />

    <ul
      v-else-if="isLoading && !conversations"
      aria-busy="true"
      class="divide-y divide-(--ui-border-muted)"
    >
      <li
        v-for="index in SKELETON_ROW_COUNT"
        :key="index"
        class="flex items-center gap-3 px-4 py-3.5"
      >
        <USkeleton class="size-9 rounded-full" />
        <div class="flex-1 space-y-2">
          <USkeleton class="h-3.5 w-48" />
          <USkeleton class="h-3 w-2/3" />
        </div>
      </li>
    </ul>

    <EmptyState
      v-else-if="queue.length === 0"
      :title="$t('dashboard.requests.empty')"
      :description="$t('dashboard.requests.emptyHint')"
    />

    <ul
      v-else
      class="space-y-1 p-1.5"
    >
      <li
        v-for="conversation in queue"
        :key="conversation.id"
      >
        <button
          type="button"
          class="relative flex w-full items-center gap-3 rounded-md px-3 py-3 text-start transition-colors hover:bg-ink-50 focus-visible:outline-2 focus-visible:outline-primary"
          :class="isWide && selectedId === conversation.id && 'bg-petrol-50 hover:bg-petrol-50'"
          :aria-current="isWide && selectedId === conversation.id ? 'true' : undefined"
          @click="open(conversation)"
        >
          <span
            v-if="isWide && selectedId === conversation.id"
            class="absolute inset-y-1.5 start-0 w-1 rounded-full bg-petrol-500"
            aria-hidden="true"
          />
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-full bg-ink-100 text-xs font-semibold text-ink-700"
            aria-hidden="true"
          >{{ getInitials(conversation.customerName) }}</span>
          <span class="min-w-0 flex-1">
            <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span
                class="truncate text-sm text-highlighted"
                :class="conversation.unreadCount > 0 ? 'font-semibold' : 'font-medium'"
              >{{ conversation.customerName }}</span>
              <span
                v-if="conversation.unreadCount > 0"
                class="sr-only"
              >{{ $t('nav.unread', { n: conversation.unreadCount }) }}</span>
              <StatusBadge
                v-if="conversation.activeDraftStatus"
                :status="conversation.activeDraftStatus"
              />
            </span>
            <span
              class="mt-0.5 block truncate text-xs text-muted"
              dir="auto"
            >{{ getDetail(conversation) }}</span>
          </span>
          <span class="shrink-0 text-xs text-muted">{{ formatShortRelativeTime(conversation.lastMessageAt) }}</span>
          <UIcon
            name="i-lucide-arrow-right"
            class="size-4 shrink-0 text-muted"
            aria-hidden="true"
          />
        </button>
      </li>
    </ul>
  </SectionPanel>
</template>
