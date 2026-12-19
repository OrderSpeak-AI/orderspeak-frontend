<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  /** Short supporting figure shown next to the title, e.g. "4 open" */
  meta?: string
  /** Removes body padding for tables and edge-to-edge lists */
  isFlush?: boolean
  headingLevel?: 'h2' | 'h3'
}>(), {
  meta: undefined,
  isFlush: false,
  headingLevel: 'h2',
})
</script>

<template>
  <section class="relative flex min-w-0 flex-col rounded-lg border border-default bg-default">
    <header class="flex h-11 shrink-0 items-center gap-3 border-b border-default px-4">
      <component
        :is="headingLevel"
        class="shrink-0 text-sm font-semibold whitespace-nowrap text-highlighted"
      >
        {{ title }}
      </component>
      <span
        v-if="meta"
        class="figure min-w-0 truncate text-xs text-muted"
      >{{ meta }}</span>
      <div
        v-if="$slots.actions"
        class="ms-auto flex shrink-0 items-center gap-1"
      >
        <slot name="actions" />
      </div>
    </header>
    <div
      class="min-h-0 flex-1"
      :class="!isFlush && 'p-4'"
    >
      <slot />
    </div>
  </section>
</template>
