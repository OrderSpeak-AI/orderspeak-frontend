<script setup lang="ts">
import { DRAFT_ITEM_ISSUES } from '~/constants/inbox'
import { PERMISSIONS } from '~/constants/roles'
import type { Conversation, Message, OrderDraftItem } from '~/types/inbox'
import { toApiError } from '~/utils/apiError'

/**
 * Order desk side panel for one request: the retailer's latest message, the AI order
 * draft with anything that needs a decision, and a reply box. Staff can clarify here
 * but never confirm; the retailer approves the order. Full history stays in the Inbox.
 */
const { t } = useI18n()
const props = defineProps<{
  conversation: Conversation
}>()

const emit = defineEmits<{
  replied: []
}>()

const toast = useToast()
const { can } = usePermissions()

const conversationId = computed(() => props.conversation.id)
const { messages, draft, isLoading, errorMessage, isSending, sendReply, reload } = useConversationThread(conversationId)

const latestRetailerMessage = computed<Message | null>(() =>
  [...messages.value].reverse().find(message => message.sender === 'retailer') ?? null,
)
const isProcessing = computed(() => {
  const status = latestRetailerMessage.value?.processingStatus
  return status === 'transcribing' || status === 'extracting'
})
const messageText = computed(() => {
  const message = latestRetailerMessage.value
  if (!message) return null
  return message.type === 'voice' ? message.transcript : message.text
})

const orderNumber = computed(() => draft.value?.orderNumber ?? props.conversation.activeOrder?.orderNumber ?? null)
const inboxLink = computed(() => ({ path: '/inbox', query: { conversation: props.conversation.id } }))
const questions = computed(() => draft.value?.clarificationQuestions ?? [])

function getQuantityLabel(item: OrderDraftItem): string {
  if (item.quantity === null) return t('draft.qtyUnknown')
  if (item.unit === 'carton') return translatePlural('units.carton', item.quantity)
  if (item.unit === 'unit') return translatePlural('units.unit', item.quantity)
  return formatNumber(item.quantity)
}

async function handleSendReply(text: string) {
  try {
    await sendReply(text)
    toast.add({ title: t('inbox.replySentTo', { name: props.conversation.customerName }), color: 'success', icon: 'i-lucide-send' })
    emit('replied')
  }
  catch (error) {
    toast.add({ title: t('inbox.replyNotSent'), description: toApiError(error).message, color: 'error' })
    throw error
  }
}
</script>

<template>
  <section
    class="flex min-w-0 flex-col rounded-lg border border-default bg-default"
    :aria-label="$t('dashboard.requests.from', { name: conversation.customerName })"
  >
    <header class="flex items-start gap-3 border-b border-default px-4 py-3">
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-base font-semibold text-highlighted">
          {{ conversation.customerName }}
        </h2>
        <p
          v-if="orderNumber"
          class="font-mono text-xs text-muted"
        >
          {{ orderNumber }}
        </p>
      </div>
      <UButton
        :to="inboxLink"
        icon="i-lucide-external-link"
        color="neutral"
        variant="ghost"
        size="sm"
        :aria-label="$t('dashboard.requests.openInInbox', { name: conversation.customerName })"
      />
    </header>

    <ErrorState
      v-if="errorMessage"
      :message="errorMessage"
      :is-retrying="isLoading"
      @retry="reload()"
    />

    <div
      v-else-if="isLoading && messages.length === 0"
      class="space-y-3 p-4"
      aria-busy="true"
    >
      <USkeleton class="h-12 w-full" />
      <USkeleton class="h-4 w-3/4" />
      <USkeleton class="h-24 w-full" />
    </div>

    <template v-else>
      <!-- Latest retailer message -->
      <div
        v-if="latestRetailerMessage"
        class="space-y-2 border-b border-default px-4 py-3"
      >
        <div
          v-if="latestRetailerMessage.type === 'voice'"
          class="rounded-md bg-petrol-50 px-3 py-2"
        >
          <VoiceNotePlayer
            :audio-url="latestRetailerMessage.audioUrl"
            :duration-seconds="latestRetailerMessage.audioDurationSeconds"
          />
        </div>
        <p
          v-if="messageText"
          class="text-sm text-highlighted"
        >
          {{ messageText }}
        </p>
        <p
          v-else-if="isProcessing"
          class="text-sm text-muted italic"
        >
          {{ $t('inbox.processing.transcribing') }}
        </p>
      </div>

      <!-- Order draft -->
      <div class="px-4 py-3">
        <div class="flex items-center gap-2">
          <h3 class="text-sm font-semibold text-highlighted">
            {{ $t('draft.title') }}
          </h3>
          <StatusBadge
            v-if="draft"
            :status="draft.status"
          />
        </div>

        <p
          v-if="!draft"
          class="mt-2 text-sm text-muted"
        >
          {{ $t('draft.noneYet') }}
        </p>

        <template v-else>
          <ul class="mt-2 divide-y divide-(--ui-border-muted)">
            <li
              v-for="(item, index) in draft.items"
              :key="`${item.requestedText}-${index}`"
              class="py-2"
            >
              <div class="flex items-baseline justify-between gap-3 text-sm">
                <span class="min-w-0 truncate font-medium text-highlighted">
                  {{ item.productName ?? item.requestedText }}
                  <span
                    v-if="item.packSize"
                    class="font-normal text-muted"
                  >{{ item.packSize }}</span>
                </span>
                <span class="figure shrink-0 font-medium text-highlighted">{{ getQuantityLabel(item) }}</span>
              </div>
              <div
                v-if="DRAFT_ITEM_ISSUES[item.matchStatus]"
                class="mt-1 flex flex-wrap items-center gap-2"
              >
                <ToneChip
                  :label="DRAFT_ITEM_ISSUES[item.matchStatus]!.label"
                  :tone="DRAFT_ITEM_ISSUES[item.matchStatus]!.tone"
                />
                <span
                  v-if="item.note"
                  class="text-xs text-muted"
                >{{ item.note }}</span>
              </div>
            </li>
          </ul>

          <div
            v-for="question in questions"
            :key="question"
            class="mt-2 flex items-start gap-2 rounded-md bg-ochre-50 px-3 py-2 text-sm text-ochre-800"
          >
            <UIcon
              name="i-lucide-circle-help"
              class="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span><span class="font-semibold">{{ $t('draft.askRetailer') }}</span> <bdi>{{ question }}</bdi></span>
          </div>

          <p
            v-if="draft.total !== null"
            class="mt-2 flex justify-between border-t border-default pt-2 text-sm font-semibold text-highlighted"
          >
            <span>{{ $t('common.total') }}</span>
            <span class="figure">{{ formatCurrency(draft.total) }}</span>
          </p>
        </template>
      </div>

      <ReplyComposer
        :key="conversation.id"
        :send-reply="handleSendReply"
        :is-sending="isSending"
        :can-reply="can(PERMISSIONS.InboxReply)"
        :suggestions="questions"
        class="rounded-b-lg"
      />
    </template>
  </section>
</template>
