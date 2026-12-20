<script setup lang="ts">
import { PROCESSING_STATUS_LABELS, SENDER_LABELS } from '~/constants/inbox'
import type { Message } from '~/types/inbox'

const props = defineProps<{
  message: Message
}>()

const isFromRetailer = computed(() => props.message.sender === 'retailer')
const isVoice = computed(() => props.message.type === 'voice')
const isProcessing = computed(() => !['completed', 'failed'].includes(props.message.processingStatus))
const hasFailed = computed(() => props.message.processingStatus === 'failed')

const processingLabel = computed(() => {
  const status = props.message.processingStatus
  return status === 'completed' ? null : PROCESSING_STATUS_LABELS[status]
})

const bubbleClass = computed(() => {
  if (props.message.sender === 'staff') return 'bg-petrol-500 text-white rounded-se-sm'
  if (props.message.sender === 'assistant') return 'bg-petrol-50 text-ink-900 border border-petrol-100 rounded-se-sm'
  return 'bg-default text-ink-900 border border-default rounded-ss-sm'
})
</script>

<template>
  <div
    class="flex flex-col"
    :class="isFromRetailer ? 'items-start' : 'items-end'"
  >
    <span
      v-if="!isFromRetailer"
      class="mb-1 text-[11px] font-medium text-ink-600"
    >{{ SENDER_LABELS[message.sender] }}</span>

    <div
      class="max-w-[min(34rem,88%)] rounded-lg px-3 py-2 text-sm leading-relaxed"
      :class="bubbleClass"
    >
      <template v-if="isVoice">
        <VoiceNotePlayer
          :audio-url="message.audioUrl"
          :duration-seconds="message.audioDurationSeconds"
        />
        <div
          v-if="message.transcript"
          class="mt-2 border-t border-default pt-2"
        >
          <p class="eyebrow mb-0.5 text-ink-600">
            {{ $t('inbox.transcript') }}
          </p>
          <p
            class="whitespace-pre-line"
            dir="auto"
          >
            {{ message.transcript }}
          </p>
        </div>
        <div
          v-else-if="isProcessing"
          class="mt-2 space-y-1.5 border-t border-default pt-2"
          aria-hidden="true"
        >
          <USkeleton class="h-3 w-56 max-w-full" />
          <USkeleton class="h-3 w-40 max-w-full" />
        </div>
      </template>

      <p
        v-else
        class="whitespace-pre-line"
        dir="auto"
      >
        {{ message.text }}
      </p>
    </div>

    <div class="mt-1 flex items-center gap-2 text-[11px] text-ink-600">
      <time
        :datetime="message.createdAt"
        class="figure"
      >{{ formatTime(message.createdAt) }}</time>
      <span
        v-if="processingLabel"
        class="flex items-center gap-1"
        :class="hasFailed ? 'text-brick-700' : 'text-petrol-600'"
        role="status"
      >
        <UIcon
          :name="hasFailed ? 'i-lucide-circle-alert' : 'i-lucide-loader-circle'"
          class="size-3"
          :class="!hasFailed && 'animate-spin'"
        />
        {{ processingLabel }}
      </span>
    </div>
  </div>
</template>
