<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  description?: string
  icon?: string
}>(), {
  description: undefined,
  icon: undefined,
})
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-1 px-6 py-10 text-center">
    <UIcon
      v-if="icon"
      :name="icon"
      class="mb-1 size-5 text-dimmed"
    />
    <p class="text-sm font-medium text-highlighted">
      {{ title }}
    </p>
    <p
      v-if="description"
      class="max-w-xs text-xs text-muted"
    >
      {{ description }}
    </p>
    <div
      v-if="$slots.actions"
      class="mt-3"
    >
      <slot name="actions" />
    </div>
  </div>
</template>
