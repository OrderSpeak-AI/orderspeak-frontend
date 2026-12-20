<script setup lang="ts">
const props = defineProps<{
  /** Sends the reply; should throw on failure so the text is kept. */
  sendReply: (text: string) => Promise<void>
  isSending: boolean
  canReply: boolean
  suggestions: string[]
}>()

const MAX_LENGTH = 1000

const replyText = ref('')
const trimmedText = computed(() => replyText.value.trim())
const canSend = computed(() => props.canReply && !props.isSending && trimmedText.value.length > 0)

function applySuggestion(suggestion: string) {
  replyText.value = suggestion
}

async function submit() {
  if (!canSend.value) return
  try {
    await props.sendReply(trimmedText.value)
    replyText.value = ''
  }
  catch {
    // Parent shows the error; keep the text so the user can retry.
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return
  event.preventDefault()
  void submit()
}
</script>

<template>
  <form
    class="shrink-0 border-t border-default bg-default p-3"
    @submit.prevent="submit"
  >
    <div
      v-if="canReply && suggestions.length > 0"
      class="mb-2 flex flex-wrap items-center gap-1.5"
    >
      <span class="text-xs text-muted">{{ $t('inbox.suggested') }}</span>
      <button
        v-for="suggestion in suggestions"
        :key="suggestion"
        type="button"
        class="max-w-full truncate rounded-md border border-ochre-200 bg-ochre-50 px-2 py-1 text-start text-xs text-ochre-800 transition-colors hover:border-ochre-300 hover:bg-ochre-100 focus-visible:outline-2 focus-visible:outline-primary"
        :title="suggestion"
        dir="auto"
        @click="applySuggestion(suggestion)"
      >
        {{ suggestion }}
      </button>
    </div>

    <div class="flex items-end gap-2">
      <UTextarea
        v-model="replyText"
        :rows="1"
        :maxrows="5"
        autoresize
        :maxlength="MAX_LENGTH"
        :disabled="!canReply"
        :placeholder="canReply ? $t('inbox.replyPlaceholder') : $t('inbox.noReplyPermission')"
        :aria-label="$t('inbox.replyLabel')"
        dir="auto"
        class="min-w-0 flex-1"
        @keydown="handleKeydown"
      />
      <UButton
        type="submit"
        icon="i-lucide-send-horizontal"
        :label="$t('inbox.send')"
        :loading="isSending"
        :disabled="!canSend"
      />
    </div>
    <p class="mt-1.5 text-[11px] text-muted">
      {{ $t('inbox.replyHint') }}
    </p>
  </form>
</template>
