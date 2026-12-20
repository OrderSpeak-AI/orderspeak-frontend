<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
  message: string
  isRetrying?: boolean
}>(), {
  title: undefined,
  isRetrying: false,
})

defineEmits<{
  retry: []
}>()
</script>

<template>
  <div
    role="alert"
    class="flex flex-col items-center justify-center gap-1 px-6 py-10 text-center"
  >
    <UIcon
      name="i-lucide-triangle-alert"
      class="mb-1 size-5 text-error"
    />
    <p class="text-sm font-medium text-highlighted">
      {{ title ?? $t('common.couldNotLoad') }}
    </p>
    <p class="max-w-xs text-xs text-muted">
      {{ message }}
    </p>
    <UButton
      class="mt-3"
      size="xs"
      color="neutral"
      variant="outline"
      icon="i-lucide-refresh-cw"
      :label="$t('common.tryAgain')"
      :loading="isRetrying"
      @click="$emit('retry')"
    />
  </div>
</template>
