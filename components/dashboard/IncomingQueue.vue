<script setup lang="ts">
import { ORDER_STATUSES } from '~/constants/orderStatus'
import type { Conversation } from '~/types/inbox'
import type { OrderStatus } from '~/types/order'

const props = defineProps<{
  conversations: Conversation[] | null
  isLoading: boolean
  errorMessage: string | null
}>()

defineEmits<{
  retry: []
}>()

/** Lower number = shown first. Only pre-confirmation drafts belong in the queue. */
const QUEUE_PRIORITY: Partial<Record<OrderStatus, number>> = {
  [ORDER_STATUSES.NeedsClarification]: 0,
  [ORDER_STATUSES.Draft]: 1,
  [ORDER_STATUSES.Ready]: 2,
}

const SKELETON_ROW_COUNT = 3

function getPriority(conversation: Conversation): number | undefined {
  if (!conversation.activeDraftStatus) return undefined
  return QUEUE_PRIORITY[conversation.activeDraftStatus]
}

function needsClarification(conversation: Conversation): boolean {
  return conversation.activeDraftStatus === ORDER_STATUSES.NeedsClarification
}

function getConversationLink(conversation: Conversation) {
  return { path: '/inbox', query: { conversation: conversation.id } }
}

function formatOrderTotal(total: number | null): string {
  return total === null ? 'Pending' : `PKR ${formatNumber(total)}`
}

const queue = computed(() =>
  (props.conversations ?? [])
    .filter(conversation => getPriority(conversation) !== undefined)
    .sort((first, second) =>
      (getPriority(first)! - getPriority(second)!)
      || second.lastMessageAt.localeCompare(first.lastMessageAt),
    ),
)

const meta = computed(() => (props.conversations ? `${queue.value.length} open` : undefined))
</script>

<template>
  <SectionPanel
    title="Incoming requests"
    :meta="meta"
    is-flush
  >
    <template #actions>
      <UButton
        to="/inbox"
        size="xs"
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-arrow-right"
        label="Open inbox"
      />
    </template>

    <ErrorState
      v-if="errorMessage"
      :message="errorMessage"
      :is-retrying="isLoading"
      @retry="$emit('retry')"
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
        <USkeleton class="size-8" />
        <div class="flex-1 space-y-2">
          <USkeleton class="h-3.5 w-48" />
          <USkeleton class="h-3 w-2/3" />
        </div>
      </li>
    </ul>

    <EmptyState
      v-else-if="queue.length === 0"
      title="No open requests"
      description="New retailer messages and order drafts will appear here."
    />

    <ul
      v-else
      class="divide-y divide-(--ui-border-muted)"
    >
      <li
        v-for="conversation in queue"
        :key="conversation.id"
        class="relative flex items-center gap-3 px-4 py-3.5"
      >
        <span
          v-if="needsClarification(conversation)"
          class="absolute inset-y-0 left-0 w-0.5 bg-ochre-500"
          aria-hidden="true"
        />
        <span
          class="flex size-8 shrink-0 items-center justify-center self-start rounded-md bg-ink-100 text-xs font-semibold text-ink-700"
          aria-hidden="true"
        >
          {{ getInitials(conversation.customerName) }}
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <NuxtLink
              :to="getConversationLink(conversation)"
              class="truncate text-sm text-highlighted hover:underline focus-visible:underline focus-visible:outline-none"
              :class="conversation.unreadCount > 0 ? 'font-semibold' : 'font-medium'"
            >
              {{ conversation.customerName }}
            </NuxtLink>
            <span
              v-if="conversation.unreadCount > 0"
              class="size-1.5 shrink-0 rounded-full bg-primary"
              aria-hidden="true"
            />
            <span
              v-if="conversation.unreadCount > 0"
              class="sr-only"
            >{{ conversation.unreadCount }} unread</span>
            <time
              :datetime="conversation.lastMessageAt"
              :title="formatDateTime(conversation.lastMessageAt)"
              class="figure text-xs text-muted"
            >
              {{ formatShortRelativeTime(conversation.lastMessageAt) }}
            </time>
            <StatusBadge
              v-if="conversation.activeDraftStatus"
              :status="conversation.activeDraftStatus"
            />
          </div>

          <div
            v-if="needsClarification(conversation)"
            class="mt-2 space-y-2"
          >
            <VoiceNotePlayer
              v-if="conversation.latestVoiceNote"
              :audio-url="conversation.latestVoiceNote.audioUrl"
              :duration-seconds="conversation.latestVoiceNote.durationSeconds"
            />
            <p
              v-if="conversation.pendingQuestion"
              class="text-sm"
            >
              <span class="text-muted">Asked: </span>
              <span class="font-medium text-highlighted">{{ conversation.pendingQuestion }}</span>
            </p>
          </div>

          <p
            v-else-if="conversation.activeOrder"
            class="figure mt-1 truncate text-sm text-muted"
          >
            <span class="font-mono text-[13px] text-default">{{ conversation.activeOrder.orderNumber }}</span>
            · {{ conversation.activeOrder.itemCount }} items
            · {{ formatOrderTotal(conversation.activeOrder.total) }}
          </p>

          <p
            v-else
            class="mt-1 truncate text-sm text-muted"
          >
            {{ conversation.lastMessagePreview }}
          </p>
        </div>

        <UButton
          v-if="needsClarification(conversation)"
          :to="getConversationLink(conversation)"
          size="sm"
          label="Review"
          :aria-label="`Review request from ${conversation.customerName}`"
          class="shrink-0"
        />
        <UButton
          v-else
          :to="getConversationLink(conversation)"
          size="sm"
          color="neutral"
          variant="ghost"
          icon="i-lucide-arrow-right"
          :aria-label="`Open conversation with ${conversation.customerName}`"
          class="shrink-0"
        />
      </li>
    </ul>
  </SectionPanel>
</template>
