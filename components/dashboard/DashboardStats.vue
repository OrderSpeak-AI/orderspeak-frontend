<script setup lang="ts">
import type { DashboardSummary } from '~/types/dashboard'

const props = defineProps<{
  summary: DashboardSummary | null
  isLoading: boolean
}>()

interface StatCell {
  label: string
  value: string
  unit?: string
  needsAttention?: boolean
}

const cells = computed<StatCell[]>(() => {
  const summary = props.summary
  if (!summary) return []
  return [
    { label: 'Total orders', value: formatNumber(summary.totalOrders) },
    { label: 'Confirmed value', unit: 'PKR', value: formatNumber(summary.confirmedOrderValue) },
    { label: 'Open requests', value: formatNumber(summary.pendingRequests) },
    {
      label: 'Needs clarification',
      value: formatNumber(summary.needsClarificationCount),
      needsAttention: summary.needsClarificationCount > 0,
    },
  ]
})

const SKELETON_CELL_COUNT = 4
</script>

<template>
  <section
    aria-label="Order statistics"
    class="grid grid-cols-2 overflow-hidden rounded-lg border border-default bg-default lg:grid-cols-4"
  >
    <template v-if="isLoading && cells.length === 0">
      <div
        v-for="index in SKELETON_CELL_COUNT"
        :key="index"
        class="space-y-2.5 border-default px-4 py-3.5 [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0 [&:not(:first-child)]:lg:border-l [&:nth-child(even)]:border-l"
      >
        <USkeleton class="h-3 w-24" />
        <USkeleton class="h-8 w-24" />
      </div>
    </template>

    <div
      v-for="cell in cells"
      :key="cell.label"
      class="min-w-0 border-default px-4 py-3.5 [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0 [&:not(:first-child)]:lg:border-l [&:nth-child(even)]:border-l"
    >
      <p class="flex items-center gap-1.5 text-xs font-medium text-muted">
        <span
          v-if="cell.needsAttention"
          class="size-1.5 rounded-full bg-ochre-500"
          aria-hidden="true"
        />
        {{ cell.label }}
      </p>
      <p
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
