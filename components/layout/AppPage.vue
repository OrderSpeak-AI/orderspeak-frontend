<script setup lang="ts">
withDefaults(defineProps<{
  title: string
  /** Removes body padding/scroll for pages that manage their own panes (e.g. Inbox). */
  isFullHeight?: boolean
  /** Parent route for detail pages; shows a back button before the title. */
  backTo?: string
  backLabel?: string
  /** One short line under the title, e.g. what this page is for */
  subtitle?: string
}>(), {
  isFullHeight: false,
  backTo: undefined,
  backLabel: undefined,
  subtitle: undefined,
})

const { isMockMode } = useApi()
</script>

<template>
  <main
    class="min-h-0 flex-1"
    :class="isFullHeight ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'"
  >
    <div
      class="mx-auto flex w-full max-w-content flex-col px-4 lg:px-6"
      :class="isFullHeight ? 'min-h-0 flex-1' : 'pb-6'"
    >
      <div class="flex min-h-14 shrink-0 items-center gap-3 py-3">
        <UButton
          v-if="backTo"
          :to="backTo"
          icon="i-lucide-arrow-left"
          color="neutral"
          variant="ghost"
          size="sm"
          class="-ms-2 -me-1"
          :aria-label="backLabel ?? $t('common.back')"
        />
        <div class="min-w-0 flex-1">
          <h1 class="truncate text-lg font-semibold tracking-tight text-highlighted">
            {{ title }}
          </h1>
          <p
            v-if="subtitle"
            class="text-sm text-muted"
          >
            {{ subtitle }}
          </p>
        </div>
        <span
          v-if="isMockMode"
          class="hidden items-center gap-1.5 rounded-sm bg-ink-100 px-1.5 py-0.5 text-xs text-ink-600 sm:inline-flex"
          :title="$t('common.demoDataHint')"
        >
          {{ $t('common.demoData') }}
        </span>
        <div
          v-if="$slots.actions"
          class="flex shrink-0 items-center gap-2"
        >
          <slot name="actions" />
        </div>
      </div>

      <slot />
    </div>
  </main>
</template>
