<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  isDestructive?: boolean
}>(), {
  confirmLabel: undefined,
  cancelLabel: undefined,
  isDestructive: false,
})

const emit = defineEmits<{
  close: [isConfirmed: boolean]
}>()
</script>

<template>
  <UModal
    :title="title"
    :description="description"
    :close="false"
    :dismissible="true"
    @update:open="(isOpen: boolean) => !isOpen && emit('close', false)"
  >
    <template #footer>
      <div class="flex w-full justify-end gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          :label="cancelLabel ?? $t('common.cancel')"
          @click="emit('close', false)"
        />
        <UButton
          :color="isDestructive ? 'error' : 'primary'"
          :label="confirmLabel ?? $t('common.confirm')"
          @click="emit('close', true)"
        />
      </div>
    </template>
  </UModal>
</template>
