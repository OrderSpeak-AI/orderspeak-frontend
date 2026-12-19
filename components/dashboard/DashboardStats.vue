<script setup lang="ts">
import type { DashboardStatCell } from '~/types/dashboard'

defineProps<{
  cells: DashboardStatCell[]
  label: string
}>()
</script>

<template>
  <section
    :aria-label="label"
    class="grid grid-cols-2 overflow-hidden rounded-lg border border-default bg-default lg:grid-cols-4"
  >
    <div
      v-for="cell in cells"
      :key="cell.label"
      class="group relative min-w-0 border-default px-4 py-3.5 transition-colors [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0 [&:not(:first-child)]:lg:border-l [&:nth-child(even)]:border-l"
      :class="cell.to && 'hover:bg-ink-50'"
    >
      <p class="flex items-center gap-1.5 text-xs font-medium text-muted">
        <span
          v-if="cell.needsAttention"
          class="size-1.5 rounded-full bg-ochre-500"
          aria-hidden="true"
        />
        <NuxtLink
          v-if="cell.to"
          :to="cell.to"
          class="after:absolute after:inset-0 focus-visible:outline-none group-focus-within:underline"
        >
          {{ cell.label }}
        </NuxtLink>
        <template v-else>
          {{ cell.label }}
        </template>
        <UIcon
          v-if="cell.to"
          name="i-lucide-arrow-up-right"
          class="ms-auto size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        />
      </p>
      <USkeleton
        v-if="cell.value === null"
        class="mt-2 h-7 w-20"
      />
      <p
        v-else
        class="figure mt-1 flex items-baseline gap-1.5 truncate text-[1.375rem] leading-8 font-semibold tracking-tight sm:text-[1.75rem] sm:leading-9"
        :class="cell.needsAttention ? 'text-ochre-700' : 'text-highlighted'"
      >
        <span
          v-if="cell.unit"
          class="text-sm font-medium text-muted sm:text-base"
        >{{ cell.unit }}</span>
        {{ cell.value }}
      </p>
    </div>
  </section>
</template>
