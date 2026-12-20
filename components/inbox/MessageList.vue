<script setup lang="ts">
import type { Message } from '~/types/inbox'

const props = defineProps<{
  messages: Message[]
}>()

/** Distance from the bottom (px) within which new messages auto-scroll into view. */
const STICK_TO_BOTTOM_THRESHOLD = 120

const scrollContainer = ref<HTMLElement | null>(null)
const isNearBottom = ref(true)
const hasUnseenMessages = ref(false)

interface MessageGroup {
  dayKey: string
  label: string
  messages: Message[]
}

const groupedMessages = computed<MessageGroup[]>(() => {
  const groups: MessageGroup[] = []
  for (const message of props.messages) {
    const dayKey = getDayKey(message.createdAt)
    const currentGroup = groups.at(-1)
    if (currentGroup?.dayKey === dayKey) {
      currentGroup.messages.push(message)
      continue
    }
    groups.push({ dayKey, label: formatDayLabel(message.createdAt), messages: [message] })
  }
  return groups
})

function updateScrollPosition() {
  const container = scrollContainer.value
  if (!container) return
  isNearBottom.value = container.scrollHeight - container.scrollTop - container.clientHeight < STICK_TO_BOTTOM_THRESHOLD
  if (isNearBottom.value) hasUnseenMessages.value = false
}

function scrollToBottom(behavior: ScrollBehavior = 'auto') {
  const container = scrollContainer.value
  if (!container) return
  container.scrollTo({ top: container.scrollHeight, behavior })
  hasUnseenMessages.value = false
}

// Follow new messages only when the user is already reading the latest ones.
watch(() => props.messages.length, async (newLength, oldLength) => {
  const isInitialLoad = !oldLength
  const shouldFollow = isInitialLoad || isNearBottom.value
  await nextTick()
  if (shouldFollow) {
    scrollToBottom(isInitialLoad ? 'auto' : 'smooth')
    return
  }
  if (newLength > (oldLength ?? 0)) hasUnseenMessages.value = true
}, { immediate: true })
</script>

<template>
  <div class="relative min-h-0 flex-1">
    <div
      ref="scrollContainer"
      class="h-full overflow-y-auto bg-ink-50 px-4 py-4"
      role="log"
      aria-live="polite"
      :aria-label="$t('inbox.messagesLabel')"
      @scroll.passive="updateScrollPosition"
    >
      <section
        v-for="group in groupedMessages"
        :key="group.dayKey"
        class="space-y-4 [&+&]:mt-6"
      >
        <h3 class="flex justify-center py-1">
          <span class="rounded-sm bg-ink-100 px-2 py-0.5 text-[11px] font-medium text-ink-600">{{ group.label }}</span>
        </h3>
        <MessageBubble
          v-for="message in group.messages"
          :key="message.id"
          :message="message"
        />
      </section>
    </div>

    <UButton
      v-if="hasUnseenMessages"
      class="absolute inset-x-0 bottom-3 mx-auto w-fit shadow-md"
      size="xs"
      icon="i-lucide-arrow-down"
      :label="$t('inbox.newMessages')"
      @click="scrollToBottom('smooth')"
    />
  </div>
</template>
